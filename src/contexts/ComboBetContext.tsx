import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useWallet } from './WalletContext';
import { useToast } from '@/hooks/use-toast';
// import { addAdminLog } from '@/components/admin/AdminLogs';

export interface ComboBetSelection {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  prediction: '1' | 'X' | '2';
  odds: number;
  startTime: string;
}

interface ComboBetContextType {
  selections: ComboBetSelection[];
  addSelection: (selection: ComboBetSelection) => void;
  removeSelection: (matchId: string) => void;
  clearSelections: () => void;
  isSelected: (matchId: string) => boolean;
  getSelectedPrediction: (matchId: string) => '1' | 'X' | '2' | null;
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
  const { refreshWallet } = useWallet();
  const { toast } = useToast();

  // Charger les sélections depuis localStorage
  useEffect(() => {
    const saved = localStorage.getItem(SELECTIONS_STORAGE_KEY);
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
    localStorage.setItem(SELECTIONS_STORAGE_KEY, JSON.stringify(selections));
  }, [selections]);

  // Charger l'historique des paris pour l'utilisateur connecté
  useEffect(() => {
    if (user) {
      loadUserBets();
    }
  }, [user]);

  // Calculer le nombre maximum de sélections (nombre de matchs à venir)
  useEffect(() => {
    const getUpcomingMatchesCount = () => {
      try {
        const stored = localStorage.getItem(MATCHES_STORAGE_KEY);
        if (stored) {
          const matches = JSON.parse(stored);
          const upcomingCount = matches.filter((m: any) => m.status === 'upcoming').length;
          setMaxSelections(upcomingCount);
        } else {
          setMaxSelections(DEFAULT_MATCHES.length);
        }
      } catch (error) {
        console.error('Error counting upcoming matches:', error);
        setMaxSelections(DEFAULT_MATCHES.length);
      }
    };

    getUpcomingMatchesCount();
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
      const existing = prev.find(s => s.matchId === selection.matchId);
      if (existing) {
        // Remplacer la sélection existante
        return prev.map(s => s.matchId === selection.matchId ? selection : s);
      }
      return [...prev, selection];
    });
  };

  const removeSelection = (matchId: string) => {
    setSelections(prev => prev.filter(s => s.matchId !== matchId));
  };

  const clearSelections = () => {
    setSelections([]);
    localStorage.removeItem(SELECTIONS_STORAGE_KEY);
  };

  const isSelected = (matchId: string) => {
    return selections.some(s => s.matchId === matchId);
  };

  const getSelectedPrediction = (matchId: string): '1' | 'X' | '2' | null => {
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

  const checkMatchesAvailability = (matchIds: string[]): { available: boolean; unavailableMatches: string[] } => {
    try {
      const stored = localStorage.getItem(MATCHES_STORAGE_KEY);
      let matches = stored ? JSON.parse(stored) : DEFAULT_MATCHES;
      
      const unavailableMatches = matchIds.filter(id => {
        const match = matches.find((m: any) => m.id === id);
        return !match || match.status !== 'upcoming';
      });

      return {
        available: unavailableMatches.length === 0,
        unavailableMatches
      };
    } catch (error) {
      console.error('Error checking matches availability:', error);
      return { available: false, unavailableMatches: matchIds };
    }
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

    if (selections.length < 2) {
      toast({
        title: "Erreur",
        description: "Vous devez sélectionner au moins 2 matchs pour un pari combiné",
        variant: "destructive",
      });
      return false;
    }

    if (amount < 100 || amount > 50000) {
      toast({
        title: "Erreur",
        description: "Le montant doit être entre 100 et 50 000 FCFA",
        variant: "destructive",
      });
      return false;
    }

    try {
      // Simuler un délai de traitement
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Vérifier que tous les matchs sont disponibles
      const matchIds = selections.map(s => s.matchId);
      const { available, unavailableMatches } = checkMatchesAvailability(matchIds);

      if (!available) {
        toast({
          title: "Erreur",
          description: `Certains matchs ne sont plus disponibles : ${unavailableMatches.join(', ')}`,
          variant: "destructive",
        });
        return false;
      }

      // Vérifier le solde du portefeuille
      const wallets = JSON.parse(localStorage.getItem('admin_wallets') || '[]');
      const userWallet = wallets.find((w: any) => w.id === user.id);

      if (!userWallet || userWallet.balance < amount) {
        toast({
          title: "Solde insuffisant",
          description: "Votre solde est insuffisant pour placer ce pari combiné",
          variant: "destructive"
        });
        return false;
      }

      // Mettre à jour le solde du portefeuille
      const updatedWallets = wallets.map((w: any) => 
        w.id === user.id 
          ? { ...w, balance: w.balance - amount, updated_at: new Date().toISOString() }
          : w
      );
      localStorage.setItem('admin_wallets', JSON.stringify(updatedWallets));

      // Calculer le gain potentiel
      const totalOdds = getTotalOdds();
      const potentialWin = Math.round(amount * totalOdds);

      // Créer le pari combiné
      const newBet: ComboBetHistory = {
        id: `bet_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        amount,
        total_odds: totalOdds,
        potential_win: potentialWin,
        status: 'pending',
        selections: [...selections],
        created_at: new Date().toISOString()
      };

      // Sauvegarder dans l'historique
      const existingBets = JSON.parse(localStorage.getItem(BETS_HISTORY_STORAGE_KEY) || '[]');
      const updatedBets = [newBet, ...existingBets];
      localStorage.setItem(BETS_HISTORY_STORAGE_KEY, JSON.stringify(updatedBets));

      // Créer une transaction
      const transactions = JSON.parse(localStorage.getItem('admin_transactions') || '[]');
      const newTransaction = {
        id: `trans_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        amount: -amount,
        type: 'bet',
        description: `Pari combiné (${selections.length} sélections) - ${selections.map(s => `${s.homeTeam} vs ${s.awayTeam}`).join(', ')}`,
        created_at: new Date().toISOString()
      };
      transactions.unshift(newTransaction);
      localStorage.setItem('admin_transactions', JSON.stringify(transactions));

      // Ajouter un log admin
      // addAdminLog({
      //   admin_user_id: 'system',
      //   action: 'Pari combiné placé',
      //   details: {
      //     user_id: user.id,
      //     amount,
      //     selections_count: selections.length,
      //     total_odds: totalOdds,
      //     potential_win: potentialWin
      //   }
      // });

      toast({
        title: "Pari combiné placé !",
        description: `Votre pari combiné de ${amount.toLocaleString('fr-FR')} FCFA a été placé avec succès. Gain potentiel : ${potentialWin.toLocaleString('fr-FR')} FCFA`,
      });

      // Rafraîchir le portefeuille
      await refreshWallet();
      
      // Vider les sélections
      clearSelections();
      
      // Mettre à jour l'historique local
      loadUserBets();

      return true;

    } catch (error: any) {
      console.error('Error placing combo bet:', error);
      
      toast({
        title: "Erreur",
        description: error?.message || "Une erreur est survenue lors du placement du pari",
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
      selections,
      addSelection,
      removeSelection,
      clearSelections,
      isSelected,
      getSelectedPrediction,
      getTotalOdds,
      getPotentialWin,
      placeComboBet,
      maxSelections,
      userBets,
      getUserBets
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