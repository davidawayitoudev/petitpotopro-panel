import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { api } from '@/lib/api';
import { useWallet } from './WalletContext';
import { useToast } from '@/hooks/use-toast';

export interface ComboBetSelection {
  id: string; 
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  prediction: string;
  odds: number;
  startTime: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  homeScore?: number;
  awayScore?: number;
  status?: string;
  leagueName?: string;
}

interface ComboBetContextType {
  selections: ComboBetSelection[];
  addSelection: (selection: ComboBetSelection) => void;
  removeSelection: (matchId: string) => void;
  removeSelectionById: (selectionId: string) => void;
  clearSelections: () => void;
  loadSelections: (newSelections: ComboBetSelection[]) => void;
  isSelected: (matchId: string) => boolean;
  getSelectedPrediction: (matchId: string) => string | null;
  getTotalOdds: () => number;
  getPotentialWin: (amount: number) => number;
  placeComboBet: (amount: number) => Promise<boolean>;
  maxSelections: number;
}

const ComboBetContext = createContext<ComboBetContextType | undefined>(undefined);

const STORAGE_KEY = 'combo_bet_selections';

export function ComboBetProvider({ children }: { children: React.ReactNode }) {
  const [selections, setSelections] = useState<ComboBetSelection[]>([]);
  const [maxSelections, setMaxSelections] = useState(0);
  const { user } = useAuth();
  
  // On récupère refreshWallet ET balance pour vérifier si le solde est suffisant
  const { refreshWallet, balance } = useWallet(); 
  const { toast } = useToast();

  // Charger les sélections depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setSelections(JSON.parse(saved));
      } catch (error) {
        console.error('Error loading combo bet selections:', error);
      }
    }
  }, []);

  // Sauvegarder les sélections dans localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selections));
  }, [selections]);

  
  useEffect(() => {
    const fetchMaxSelections = async () => {
      try {
        const response = await api.get('/matchs', { params: { status: 'upcoming' } });
        const upcomingMatches = response.data.filter((match: any) => match.status === 'upcoming');
        setMaxSelections(upcomingMatches.length);
      } catch (error) {
        console.error("Could not fetch upcoming matches count", error);
      }
    };
    fetchMaxSelections();
  }, []);

  const addSelection = (selection: ComboBetSelection) => {
    setSelections(prev => {
      const existingIndex = prev.findIndex(s => s.id === selection.id);
      
      if (existingIndex >= 0) {
        const newSelections = [...prev];
        newSelections[existingIndex] = selection;
        return newSelections;
      }
      return [...prev, selection];
    });
  };

  const removeSelection = (matchId: string) => {
    setSelections(prev => prev.filter(s => s.matchId !== matchId));
  };

  const removeSelectionById = (selectionId: string) => {
    setSelections(prev => prev.filter(s => s.id !== selectionId));
  };

  const clearSelections = () => {
    setSelections([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const loadSelections = (newSelections: ComboBetSelection[]) => {
    setSelections(newSelections);
  };

  const isSelected = (matchId: string) => {
    return selections.some(s => s.matchId === matchId);
  };

  const getSelectedPrediction = (matchId: string): string | null => {
    const selection = selections.find(s => s.matchId === matchId);
    return selection ? selection.prediction : null;
  };

  const getTotalOdds = () => {
    return selections.reduce((total, selection) => total * selection.odds, 1);
  };

  const getPotentialWin = (amount: number) => {
    if (selections.length === 0) return 0;
    return Math.round(amount * getTotalOdds());
  };

  const placeComboBet = async (amount: number): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Erreur",
        description: "Vous devez être connecté pour parier",
        variant: "destructive",
      });
      return false;
    }

    if (selections.length < 1) {
      toast({
        title: "Erreur",
        description: "Votre coupon est vide",
        variant: "destructive",
      });
      return false;
    }

    if (amount < 90 || amount > 4890000) {
      toast({
        title: "Erreur",
        description: "Le montant doit être entre 90 et 4 890 000 FCFA",
        variant: "destructive",
      });
      return false;
    }

    // --- SÉCURITÉ : VÉRIFICATION DU SOLDE AVANT D'APPELER L'API ---
    if (balance < amount) {
      toast({
        title: "Solde insuffisant",
        description: `Votre solde est de ${balance} FCFA. Il vous manque ${(amount - balance).toLocaleString()} FCFA.`,
        variant: "destructive"
      });
      return false;
    }

    if (user.id === 'dev') {
      toast({
        title: "Mode Test",
        description: "Pari simulé avec succès (API ignorée)",
      });
      clearSelections();
      return true;
    }

    try {
      const mapPredictionToType = (p: string): string => {
        if (p === '1') return 'V1';
        if (p === 'X') return 'X';
        if (p === '2') return 'V2';
        return p;
      };

      if (selections.length === 1) {
        // --- PARI SIMPLE ---
        const selection = selections[0];
        const predictionType = mapPredictionToType(selection.prediction);

        if (!['V1', 'X', 'V2'].includes(predictionType)) {
          toast({
            title: "Pari simple non supporté",
            description: "Les paris simples sur ce marché ne sont pas encore disponibles.",
            variant: "destructive",
          });
          return false;
        }

        const potentialGain = Math.round(amount * selection.odds);

        await api.post('/paris', {
          match: selection.matchId,
          odd: Number(selection.odds),
          type: predictionType,
          amount: amount,
          user: user.id,
          state: 'PENDING', 
          potentialGain: potentialGain,
          isWon: false,
          isPaid: false
        });

        toast({
          title: "Pari placé !",
          description: `Pari simple de ${amount.toLocaleString('fr-FR')} FCFA placé avec succès.`,
        });

      } else {
        // --- PARI COMBINÉ (COUPON) ---
        const totalOdds = Number(getTotalOdds().toFixed(2));
        const potentialWin = getPotentialWin(amount);

        const tournoiCouponBets = selections.map(s => {
          const predictionType = mapPredictionToType(s.prediction);
          
          return {
            bet: s.matchId, 
            selectedOptions: {
              [predictionType]: Number(s.odds) // Crée { "V1": 1.85 }
            },
            etat: 'PENDING' 
          };
        });

        const payload = {
          user: user.id,
          tournoiCouponBets: tournoiCouponBets,
          totalOdds: totalOdds,
          amount: amount,
          gains: potentialWin,
          etat: 'PENDING', 
          isDeleted: false,
          isPaid: false
        };

        console.log("Payload combiné envoyé :", JSON.stringify(payload, null, 2));

        await api.post('/tournoi-coupons', payload);

        toast({
          title: "Pari combiné placé !",
          description: `Gain potentiel : ${Math.round(potentialWin).toLocaleString('fr-FR')} FCFA`,
        });
      }

      // Actions communes après le succès du pari
      clearSelections();
      await refreshWallet();
      return true;

    } catch (error: any) {
      console.error('Error placing bet:', error.response?.data || error.message);
      
      const errorMessage = error.response?.data?.message || "Une erreur est survenue lors du placement du pari.";

      toast({
        title: "Erreur de pari",
        description: Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage,
        variant: "destructive",
      });
      return false;
    }
  };

  return (
    <ComboBetContext.Provider value={{
      selections,
      addSelection,
      removeSelection,
      removeSelectionById,
      clearSelections,
      loadSelections,
      isSelected,
      getSelectedPrediction,
      getTotalOdds,
      getPotentialWin,
      placeComboBet,
      maxSelections
    }}>
      {children}
    </ComboBetContext.Provider>
  );
}

export function useComboBet() {
  const context = useContext(ComboBetContext);
  if (context === undefined) {
    throw new Error('useComboBet must be used within a ComboBetProvider');
  }
  return context;
}