import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { api } from '@/lib/api';
import { useWallet } from './WalletContext';
import { useToast } from '@/hooks/use-toast';
import { SESSION_CLEARED_EVENT } from '@/session/session';
// import { addAdminLog } from '@/components/admin/AdminLogs';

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
  userBets: ComboBetHistory[];
  getUserBets: () => ComboBetHistory[];
}

export interface ComboBetHistory {
  id: string;
  user_id: string;
  amount: number;
  total_odds: number;
  potential_win: number;
  status: 'pending' | 'won' | 'lost';
  selections: ComboBetSelection[];
  created_at: string;
}

const ComboBetContext = createContext<ComboBetContextType | undefined>(undefined);

// Clés pour le stockage local
const SELECTIONS_STORAGE_KEY = 'combo_bet_selections';
const BETS_HISTORY_STORAGE_KEY = 'combo_bets_history';
const MATCHES_STORAGE_KEY = 'admin_matches';

const isComboBetSelection = (value: unknown): value is ComboBetSelection => {
  if (!value || typeof value !== 'object') return false;
  const selection = value as Record<string, unknown>;
  return typeof selection.id === 'string'
    && typeof selection.matchId === 'string'
    && typeof selection.homeTeam === 'string'
    && typeof selection.awayTeam === 'string'
    && typeof selection.prediction === 'string'
    && typeof selection.odds === 'number'
    && typeof selection.startTime === 'string';
};

// Données par défaut pour les matchs
const DEFAULT_MATCHES = [
  { id: 'match1', status: 'upcoming' },
  { id: 'match2', status: 'upcoming' },
  { id: 'match3', status: 'upcoming' },
  { id: 'match4', status: 'upcoming' },
  { id: 'match5', status: 'upcoming' }
];

export function ComboBetProvider({ children }: { children: React.ReactNode }) {
  const [selections, setSelections] = useState<ComboBetSelection[]>([]);
  const [maxSelections, setMaxSelections] = useState(0);
  const [userBets, setUserBets] = useState<ComboBetHistory[]>([]);
  const { user } = useAuth();
  const userId = user?.id;
  
  const { refreshWallet, balance } = useWallet(); 
  const { toast } = useToast();

  useEffect(() => {
    if (!userId) {
      setSelections([]);
      localStorage.removeItem(SELECTIONS_STORAGE_KEY);
      return;
    }

    const saved = localStorage.getItem(SELECTIONS_STORAGE_KEY);
    if (!saved) {
      setSelections([]);
      return;
    }

    try {
      const parsed: unknown = JSON.parse(saved);
      if (
        parsed
        && typeof parsed === 'object'
        && 'userId' in parsed
        && parsed.userId === userId
        && 'selections' in parsed
        && Array.isArray(parsed.selections)
        && parsed.selections.every(isComboBetSelection)
      ) {
        setSelections(parsed.selections);
      } else {
        setSelections([]);
      }
    } catch (error) {
      console.error('Error loading combo bets selections:', error);
      setSelections([]);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      localStorage.setItem(SELECTIONS_STORAGE_KEY, JSON.stringify({ userId, selections }));
    } else {
      localStorage.removeItem(SELECTIONS_STORAGE_KEY);
    }
  }, [selections, userId]);

  useEffect(() => {
    const resetSessionData = () => {
      setSelections([]);
      setUserBets([]);
    };
    window.addEventListener(SESSION_CLEARED_EVENT, resetSessionData);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, resetSessionData);
  }, []);

  useEffect(() => {
    const fetchMaxSelections = async () => {
      try {
        const response = await api.get('/matchs', { params: { status: 'upcoming' } });
        const upcomingMatches = response.data.filter((match: any) => match.status === 'upcoming');
        setMaxSelections(upcomingMatches.length);
      } catch (error) {
      }
    };
    fetchMaxSelections();
  }, []);

  const loadUserBets = () => {
    try {
      const stored = localStorage.getItem(BETS_HISTORY_STORAGE_KEY);
      if (stored && user) {
        const allBets = JSON.parse(stored);
        const userBetsFiltered = allBets.filter((bet: ComboBetHistory) => bet.user_id === user.id);
        setUserBets(userBetsFiltered);
      }
    } catch (error) {
      console.error('Error loading user bets:', error);
    }
  };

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
  const clearSelections = () => { setSelections([]); localStorage.removeItem(SELECTIONS_STORAGE_KEY); };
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

      // 1. Calculs globaux du Coupon (la facture)
      const totalOdds = Number(getTotalOdds().toFixed(2));
      const potentialWin = getPotentialWin(amount);

      // 2. Création de la liste des CouponBets (les articles de la facture)
      const couponBets = selections.map(s => {
        const predictionType = mapPredictionToType(s.prediction);
        return {
          bet: s.betId || s.matchId,
          selectedOptions: {
            [predictionType]: Number(s.odds)
          }
        };
      });

      // 3. Assemblage du payload final exactement comme le JSON de David
      const couponPayload = {
        user: user.id, 
        amount: amount,
        couponBets: couponBets, 
        totalOdds: totalOdds,
        gains: potentialWin,
        etat: "PENDING"
      };

      // 4. Envoi à l'API unique !
      await api.post('/coupons', couponPayload);
      
      const isSimple = selections.length === 1;
      toast({ 
        title: isSimple ? "Pari placé !" : "Pari combiné placé !", 
        description: `Votre ticket a été validé avec succès.`, 
        className: "bg-white border-green-500" 
      });

      // 5. Action commune en cas de succès
      clearSelections();
      await refreshWallet();
      
      // Vider les sélections
      clearSelections();
      
      // Mettre à jour l'historique local
      loadUserBets();

      return true;

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Erreur interne du serveur.";
      toast({
        title: "Erreur de pari",
        description: Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage,
        variant: "destructive",
      });
      return false;
    }
  };

  const getUserBets = (): ComboBetHistory[] => {
    return userBets;
  };

  return (
    <ComboBetContext.Provider value={{
      selections, addSelection, removeSelection, removeSelectionById, clearSelections,
      loadSelections, isSelected, getSelectedPrediction, getTotalOdds, getPotentialWin,
      placeComboBet, maxSelections, userBets, getUserBets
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