import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { api } from '@/lib/api';
import { useWallet } from './WalletContext';
import { useToast } from '@/hooks/use-toast';

export interface ComboBetSelection {
  id: string; 
  matchId: string;
  betId?: string; 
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
  
  const { refreshWallet, balance } = useWallet(); 
  const { toast } = useToast();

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

  const removeSelection = (matchId: string) => setSelections(prev => prev.filter(s => s.matchId !== matchId));
  const removeSelectionById = (selectionId: string) => setSelections(prev => prev.filter(s => s.id !== selectionId));
  const clearSelections = () => { setSelections([]); localStorage.removeItem(STORAGE_KEY); };
  const loadSelections = (newSelections: ComboBetSelection[]) => setSelections(newSelections);
  const isSelected = (matchId: string) => selections.some(s => s.matchId === matchId);
  const getSelectedPrediction = (matchId: string) => selections.find(s => s.matchId === matchId)?.prediction || null;
  const getTotalOdds = () => selections.reduce((total, selection) => total * selection.odds, 1);
  const getPotentialWin = (amount: number) => selections.length === 0 ? 0 : Math.round(amount * getTotalOdds());

  const placeComboBet = async (amount: number): Promise<boolean> => {
    if (!user) {
      toast({ title: "Erreur", description: "Vous devez être connecté pour parier", variant: "destructive" });
      return false;
    }
    if (selections.length < 1) {
      toast({ title: "Erreur", description: "Votre coupon est vide", variant: "destructive" });
      return false;
    }
    if (amount < 90 || amount > 4890000) {
      toast({ title: "Erreur", description: "Le montant doit être entre 90 et 4 890 000 FCFA", variant: "destructive" });
      return false;
    }
    if (balance < amount) {
      toast({ title: "Solde insuffisant", description: `Votre solde est de ${balance.toLocaleString()} F.`, variant: "destructive" });
      return false;
    }

    try {
      const mapPredictionToType = (p: string): string => {
        const rawVal = p.includes(':') ? p.split(':')[1].trim() : p;
        if (rawVal === '1' || rawVal === 'V1') return 'V1';
        if (rawVal === 'X' || rawVal === 'Nul' || rawVal === 'Match Nul') return 'X';
        if (rawVal === '2' || rawVal === 'V2') return 'V2';
        return rawVal;
      };

      if (selections.length === 1) {
        // --- PARI SIMPLE ---
        const selection = selections[0];
        const predictionType = mapPredictionToType(selection.prediction);

        const simplePayload = {
          match: selection.matchId, 
          odd: Number(selection.odds),
          type: predictionType,
          state: "Pending",
          amount: amount,
          potentialGain: Math.round(amount * selection.odds),
          isWon: false,
          isPaid: false,
          user: user.id
        };

        await api.post('/paris', simplePayload);
        toast({ title: "Pari placé !", description: `Pari simple validé avec succès.`, className: "bg-white border-green-500" });

      } else {
        // --- PARI COMBINÉ ---
        const totalOdds = Number(getTotalOdds().toFixed(2));
        const potentialWin = getPotentialWin(amount);

        const tournoiCouponBets = selections.map(s => {
          const predictionType = mapPredictionToType(s.prediction);
          return {
            // 👈 Si on a le betId on l'envoie, sinon on fallback sur le matchId pour ne pas crasher le front
            bet: s.betId || s.matchId, 
            selectedOptions: {
              [predictionType]: Number(s.odds)
            },
            etat: "PENDING"
          };
        });

        const comboPayload = {
          user: user.id,
          tournoiCouponBets: tournoiCouponBets,
          totalOdds: totalOdds,
          amount: amount,
          gains: potentialWin,
          etat: "PENDING",
          isDeleted: false,
          isPaid: false
        };

        await api.post('/tournoi-coupons', comboPayload);
        toast({ title: "Pari combiné placé !", description: `Ticket validé avec succès.`, className: "bg-white border-green-500" });
      }

      // Action commune en cas de succès
      clearSelections();
      await refreshWallet();
      return true;

    } catch (error: any) {
      console.error('Erreur API Pari:', error.response?.data || error);
      const errorMessage = error.response?.data?.message || "Erreur interne du serveur.";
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
      selections, addSelection, removeSelection, removeSelectionById, clearSelections,
      loadSelections, isSelected, getSelectedPrediction, getTotalOdds, getPotentialWin,
      placeComboBet, maxSelections
    }}>
      {children}
    </ComboBetContext.Provider>
  );
}

export function useComboBet() {
  const context = useContext(ComboBetContext);
  if (context === undefined) throw new Error('useComboBet must be used within a ComboBetProvider');
  return context;
}