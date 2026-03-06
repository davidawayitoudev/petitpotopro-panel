import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { toTogoTime } from '@/lib/dateUtils';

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
  matchStatus?: string;
  homeScore?: number;
  awayScore?: number;
  startTime?: string;
}

export interface ComboBet {
  id: string;
  selections: Array<{
    matchId: string;
    homeTeam: string;
    awayTeam: string;
    betType: '1' | 'X' | '2';
    odds: number;
    matchStatus?: string;
    homeScore?: number;
    awayScore?: number;
    startTime?: string;
  }>;
  amount: number;
  totalOdds: number;
  potentialWin: number;
  status: 'pending' | 'won' | 'lost';
  placedAt: Date;
  settledAt?: Date;
}

interface WalletContextType {
  balance: number;
  bets: Bet[];
  combo_bets: ComboBet[];
  loading: boolean;
  placeBet: (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number) => Promise<boolean>;
  addToWallet: (amount: number) => Promise<void>;
  settleBet: (betId: string, won: boolean) => void;
  refreshWallet: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [balance, setBalance] = useState(0);
  const [bets, setBets] = useState<Bet[]>([]);
  const [combo_bets, setComboBets] = useState<ComboBet[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  const refreshWallet = async () => {
    if (!user) {
      setBalance(0);
      setBets([]);
      setComboBets([]);
      setLoading(false);
      return;
    }

    if (user.id === 'dev') {
      console.log('DEV token détecté, on saute l\'appel API');
      setBalance(25000);
      setBets([]);
      setComboBets([]);
      setLoading(false);
      return;
    }
    
    try {
      // 1. Récupérer le solde utilisateur
      const userRes = await api.get(`/users/${user.id}`);
      if (userRes.data) {
        console.log("Données Utilisateur récupérées :", userRes.data); 
        setBalance(Number(userRes.data.solde) || 0); // On force en Number pour la sécurité
      }
      
      // 2. Récupérer les paris simples
      const betsRes = await api.get(`/paris/user/${user.id}`);
      const betsData = betsRes.data || [];

      const formattedBets: Bet[] = betsData.map((bet: any) => ({
        id: bet.id,
        matchId: bet.match?.id || bet.match,
        homeTeam: bet.match?.home?.name || 'Équipe 1',
        awayTeam: bet.match?.away?.name || 'Équipe 2',
        betType: bet.type,
        amount: bet.amount,
        odds: Number(bet.odd),
        potentialWin: bet.potentialGain,
        status: bet.state === 'Pending' ? 'pending' : (bet.isWon ? 'won' : 'lost'),
        placedAt: new Date(bet.created_at),
        matchStatus: bet.match?.etat,
        homeScore: bet.match?.scores?.home,
        awayScore: bet.match?.scores?.away,
        startTime: bet.match?.date,
      }));

      setBets(formattedBets);

      // 3. Récupérer les paris combinés
      const comboRes = await api.get(`/tournoi-coupons/user/${user.id}`);
      const comboData = comboRes.data || [];

      const formattedComboBets: ComboBet[] = comboData.map((combo: any) => ({
        id: combo.id,
        selections: (combo.tournoiCouponBets || []).map((sel: any) => ({
          matchId: sel.match?.id || sel.match,
          homeTeam: sel.match?.home?.name || 'Équipe 1',
          awayTeam: sel.match?.away?.name || 'Équipe 2',
          betType: sel.type,
          odds: Number(sel.odd),
          matchStatus: sel.match?.etat,
          homeScore: sel.match?.scores?.home,
          awayScore: sel.match?.scores?.away,
          startTime: sel.match?.date,
        })),
        amount: combo.amount,
        totalOdds: Number(combo.totalOdds),
        potentialWin: combo.gains,
        status: combo.etat === 'Pending' ? 'pending' : (combo.etat === 'GAGNER' ? 'won' : 'lost'),
        placedAt: new Date(combo.created_at),
      }));

      setComboBets(formattedComboBets);

    } catch (error) {
      console.error('Error refreshing wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  const placeBet = async (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number): Promise<boolean> => {
    if (!user) {
      toast({ title: "Mode Test", description: "Pari simulé (non connecté)" });
      return true;
    }

    try {
      await api.post('/paris', {
        match: matchId,
        odd: odds,
        type: betType === '1' ? 'V1' : betType === '2' ? 'V2' : 'X',
        amount: amount,
        user: user.id,
        state: 'Pending',
        potentialGain: Math.round(amount * odds),
        isWon: false,
        isPaid: false
      });

      const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
      
      toast({
        title: "Pari placé avec succès!",
        description: `${amount} FCFA sur ${betTypeText} - Gain potentiel: ${Math.round(amount * odds)} FCFA`,
      });

      await refreshWallet();
      return true;
    } catch (error: any) {
      console.error('Error placing bet:', error.response?.data || error.message);
      toast({ title: "Erreur", description: error.response?.data?.message || "Impossible de placer le pari", variant: "destructive" });
      return false;
    }
  };

  const addToWallet = async (amount: number) => {
    toast({ title: "Info", description: "Veuillez contacter l'administrateur pour recharger." });
  };

  const settleBet = (betId: string, won: boolean) => {
    setBets(prev => prev.map(bet => {
      if (bet.id === betId) {
        const updatedBet: Bet = {
          ...bet,
          status: won ? 'won' : 'lost',
          settledAt: toTogoTime(new Date()),
        };

        if (won) {
          toast({ title: "Félicitations!", description: `Vous avez gagné ${Math.round(bet.potentialWin)} FCFA!` });
        }
        return updatedBet;
      }
      return bet;
    }));
  };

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
    <WalletContext.Provider value={{ balance, bets, combo_bets, loading, placeBet, addToWallet, settleBet, refreshWallet }}>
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