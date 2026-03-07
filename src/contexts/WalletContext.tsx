import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { toTogoTime } from '@/lib/dateUtils';

// Types
interface Bet {
  id: string;
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  betType: '1' | 'X' | '2';
  amount: number;
  odds: number;
  potentialWin: number;
  status: 'pending' | 'won' | 'lost';
  placedAt: Date;
  settledAt?: Date;
}

interface ComboBetSelection {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  betType: '1' | 'X' | '2';
  odds: number;
}

interface ComboBet {
  id: string;
  selections: ComboBetSelection[];
  amount: number;
  totalOdds: number;
  potentialWin: number;
  status: 'pending' | 'won' | 'lost';
  placedAt: Date;
  settledAt?: Date;
}

interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  created_at: string;
  updated_at: string;
}

interface WalletContextType {
  balance: number;
  bets: Bet[];
  combo_bets: ComboBet[];
  loading: boolean;
  placeBet: (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number) => Promise<boolean>;
  placeComboBet: (selections: ComboBetSelection[], amount: number) => Promise<boolean>;
  addToWallet: (amount: number) => Promise<void>;
  settleBet: (betId: string, won: boolean) => void;
  refreshWallet: () => Promise<void>;
}

// Données mockées
interface MockMatch {
  id: string;
  home_team: string;
  away_team: string;
  odds_1: number;
  odds_X: number;
  odds_2: number;
  status: 'pending' | 'ongoing' | 'finished';
  result?: '1' | 'X' | '2';
}

interface MockUser {
  id: string;
  email?: string;
  phone?: string;
}

const MOCK_MATCHES: MockMatch[] = [
  {
    id: 'match-1',
    home_team: 'Étoile Filante',
    away_team: 'ASKO',
    odds_1: 2.10,
    odds_X: 3.20,
    odds_2: 3.50,
    status: 'pending'
  },
  {
    id: 'match-2',
    home_team: 'ASC Kara',
    away_team: 'Dynamic Togolais',
    odds_1: 1.95,
    odds_X: 3.10,
    odds_2: 3.80,
    status: 'ongoing'
  },
  {
    id: 'match-3',
    home_team: 'Gomido',
    away_team: 'Unisport',
    odds_1: 2.30,
    odds_X: 3.00,
    odds_2: 2.90,
    status: 'finished',
    result: '1'
  }
];

// Stockage des portefeuilles (simulé)
const mockWallets: Map<string, Wallet> = new Map();

// Stockage des paris (simulé)
const mockBets: Map<string, Bet[]> = new Map();
const mockComboBets: Map<string, ComboBet[]> = new Map();

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [balance, setBalance] = useState(0);
  const [bets, setBets] = useState<Bet[]>([]);
  const [combo_bets, setComboBets] = useState<ComboBet[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fonction pour récupérer ou créer un portefeuille
  const getOrCreateWallet = (userId: string): Wallet => {
    if (!mockWallets.has(userId)) {
      mockWallets.set(userId, {
        id: `wallet-${userId}`,
        user_id: userId,
        balance: 10000, // Solde initial pour les tests
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }
    return mockWallets.get(userId)!;
  };

  // Fonction pour mettre à jour le solde
  const updateBalance = (userId: string, newBalance: number) => {
    const wallet = mockWallets.get(userId);
    if (wallet) {
      wallet.balance = newBalance;
      wallet.updated_at = new Date().toISOString();
      mockWallets.set(userId, wallet);
      setBalance(newBalance);
    }
  };

  const refreshWallet = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // Simuler un délai réseau
      await new Promise(resolve => setTimeout(resolve, 800));

      // Récupérer ou créer le portefeuille
      const wallet = getOrCreateWallet(user.id);
      setBalance(wallet.balance);

      // Récupérer les paris de l'utilisateur
      const userBets = mockBets.get(user.id) || [];
      const userComboBets = mockComboBets.get(user.id) || [];

      // Trier par date (plus récent d'abord)
      const sortedBets = [...userBets].sort((a, b) => 
        new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
      );
      
      const sortedComboBets = [...userComboBets].sort((a, b) => 
        new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
      );

      setBets(sortedBets);
      setComboBets(sortedComboBets);

    } catch (error) {
      console.error('Error refreshing wallet:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données du portefeuille",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const placeBet = async (
    matchId: string, 
    homeTeam: string, 
    awayTeam: string, 
    betType: '1' | 'X' | '2', 
    amount: number, 
    odds: number
  ): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour placer un pari",
        variant: "destructive",
      });
      return false;
    }

    // Validation du montant
    if (amount < 100) {
      toast({
        title: "Montant minimum",
        description: "Le montant minimum pour un pari est de 100 FCFA",
        variant: "destructive",
      });
      return false;
    }

    try {
      setLoading(true);
      
      // Simuler un délai réseau
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Vérifier le solde
      const wallet = getOrCreateWallet(user.id);
      
      if (wallet.balance < amount) {
        toast({
          title: "Solde insuffisant",
          description: `Votre solde est de ${wallet.balance} FCFA`,
          variant: "destructive",
        });
        return false;
      }

      // Créer le pari
      const newBet: Bet = {
        id: `bet-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        matchId,
        homeTeam,
        awayTeam,
        betType,
        amount,
        odds,
        potentialWin: Math.round(amount * odds),
        status: 'pending',
        placedAt: toTogoTime(new Date()),
      };

      // Déduire le montant du solde
      updateBalance(user.id, wallet.balance - amount);

      // Sauvegarder le pari
      const userBets = mockBets.get(user.id) || [];
      mockBets.set(user.id, [...userBets, newBet]);

      // Mettre à jour l'état local
      setBets(prev => [newBet, ...prev]);

      const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;

      toast({
        title: "Pari placé avec succès!",
        description: `${amount} FCFA sur ${betTypeText} - Gain potentiel: ${newBet.potentialWin} FCFA`,
      });

      return true;

    } catch (error) {
      console.error('Error placing bet:', error);
      toast({
        title: "Erreur",
        description: "Impossible de placer le pari",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const placeComboBet = async (selections: ComboBetSelection[], amount: number): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour placer un pari combiné",
        variant: "destructive",
      });
      return false;
    }

    if (selections.length < 2) {
      toast({
        title: "Pari combiné invalide",
        description: "Un pari combiné doit contenir au moins 2 sélections",
        variant: "destructive",
      });
      return false;
    }

    try {
      setLoading(true);
      
      await new Promise(resolve => setTimeout(resolve, 1200));

      const wallet = getOrCreateWallet(user.id);
      
      if (wallet.balance < amount) {
        toast({
          title: "Solde insuffisant",
          description: `Votre solde est de ${wallet.balance} FCFA`,
          variant: "destructive",
        });
        return false;
      }

      // Calculer la cote totale
      const totalOdds = selections.reduce((acc, sel) => acc * sel.odds, 1);

      const newComboBet: ComboBet = {
        id: `combo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        selections,
        amount,
        totalOdds: Math.round(totalOdds * 100) / 100,
        potentialWin: Math.round(amount * totalOdds),
        status: 'pending',
        placedAt: toTogoTime(new Date()),
      };

      // Déduire le montant
      updateBalance(user.id, wallet.balance - amount);

      // Sauvegarder
      const userComboBets = mockComboBets.get(user.id) || [];
      mockComboBets.set(user.id, [...userComboBets, newComboBet]);

      setComboBets(prev => [newComboBet, ...prev]);

      toast({
        title: "Pari combiné placé!",
        description: `${amount} FCFA - Cote totale: ${newComboBet.totalOdds} - Gain potentiel: ${newComboBet.potentialWin} FCFA`,
      });

      return true;

    } catch (error) {
      console.error('Error placing combo bet:', error);
      toast({
        title: "Erreur",
        description: "Impossible de placer le pari combiné",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  const addToWallet = async (amount: number) => {
    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour recharger votre portefeuille",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      
      // Simuler un délai de traitement
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Simuler 10% de chance d'erreur
      if (Math.random() < 0.1) {
        throw new Error('Erreur de paiement simulée');
      }

      const wallet = getOrCreateWallet(user.id);
      const newBalance = wallet.balance + amount;
      updateBalance(user.id, newBalance);

      // Simuler la création d'une notification
      console.log('Notification de rechargement:', {
        user_id: user.id,
        type: 'wallet_topup',
        message: `Recharge de ${amount} FCFA effectuée avec succès`
      });

      toast({
        title: "Rechargement réussi",
        description: `${amount} FCFA ajoutés à votre portefeuille`,
      });

    } catch (error) {
      console.error('Error adding funds:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter les fonds",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const settleBet = (betId: string, won: boolean) => {
    if (!user) return;

    setBets(prev => prev.map(bet => {
      if (bet.id === betId && bet.status === 'pending') {
        const updatedBet: Bet = {
          ...bet,
          status: won ? 'won' : 'lost',
          settledAt: toTogoTime(new Date()),
        };

        if (won) {
          // Créditer les gains
          const wallet = getOrCreateWallet(user.id);
          const winnings = bet.potentialWin;
          updateBalance(user.id, wallet.balance + winnings);

          toast({
            title: "Félicitations!",
            description: `Vous avez gagné ${winnings} FCFA!`,
          });

          // Simuler notification de gain
          console.log('Notification de gain:', {
            user_id: user.id,
            type: 'bet_won',
            message: `Pari gagné: ${winnings} FCFA`,
            match_id: bet.matchId
          });
        }

        return updatedBet;
      }
      return bet;
    }));

    // Mettre à jour dans le stockage
    const userBets = mockBets.get(user.id) || [];
    const updatedBets = userBets.map(bet => 
      bet.id === betId ? { ...bet, status: won ? 'won' : 'lost', settledAt: new Date() } : bet
    );
    // mockBets.set(user.id, updatedBets);
  };

  // Charger les données quand l'utilisateur change
  useEffect(() => {
    if (user) {
      refreshWallet();
    } else {
      setBalance(0);
      setBets([]);
      setComboBets([]);
      setLoading(false);
    }
  }, [user]);

  return (
    <WalletContext.Provider value={{
      balance,
      bets,
      combo_bets,
      loading,
      placeBet,
      placeComboBet,
      addToWallet,
      settleBet,
      refreshWallet,
    }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}