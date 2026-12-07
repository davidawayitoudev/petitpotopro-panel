import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { toTogoTime } from '@/lib/dateUtils';
import { SESSION_CLEARED_EVENT } from '@/session/session';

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
      setBalance(25000);
      setBets([]);
      setComboBets([]);
      setLoading(false);
      return;
    }
    
    // 1. Récupérer le solde utilisateur (On sécurise cet appel)
    try {
      const userRes = await api.get(`/users/${user.id}`);
      if (userRes.data) {
        setBalance(Number(userRes.data.solde) || 0); 
      }
    } catch (error) {
      
    }
      
    try {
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
        placedAt: new Date(bet.Created_At || bet.createdAt || bet.created_at || new Date()),
        matchStatus: bet.match?.etat,
        homeScore: bet.match?.scores?.home,
        awayScore: bet.match?.scores?.away,
        startTime: bet.match?.date,
      }));
      setBets(formattedBets);
    } catch (error) {
      setBets([]);
    }

    // 3. Récupérer les paris combinés (Ancienne route - Échec silencieux)
    try {
      const comboRes = await api.get(`/tournoi-coupons/search`, { params: { user: user.id } })
        .catch(() => api.get('/tournoi-coupons'));
      
      let comboData = comboRes.data?.data || comboRes.data || [];
      comboData = comboData.filter((c: any) => {
        const uId = c.user?.id || c.user || c.userId || c['user id'];
        return uId === user.id;
      });

      const formattedComboBets: ComboBet[] = comboData.map((combo: any) => ({
        id: combo.id,
        selections: (combo.tournoiCouponBets || []).map((sel: any) => {
          const optKey = sel.selectedOptions ? Object.keys(sel.selectedOptions)[0] : '';
          const optOdd = sel.selectedOptions ? Object.values(sel.selectedOptions)[0] : 1;
          const cat = sel.bet?.category || '';
          return {
            matchId: sel.bet?.id || sel.bet || Math.random().toString(),
            homeTeam: cat === 'COMPETITION_WINNER' ? '🏆 Vainqueur' : '⚽ Buteur',
            awayTeam: optKey || 'Tournoi',
            betType: 'V1',
            odds: Number(optOdd),
            matchStatus: 'A_VENIR'
          };
        }),
        amount: combo.amount,
        totalOdds: Number(combo.totalOdds),
        potentialWin: combo.gains,
        status: combo.etat === 'Pending' ? 'pending' : (combo.etat === 'GAGNER' ? 'won' : 'lost'),
        placedAt: new Date(combo.Created_At || combo.createdAt || combo.created_at || new Date()),
      }));
      setComboBets(formattedComboBets);
    } catch (error) {
      setComboBets([]);
    }

    setLoading(false);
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

  useEffect(() => {
    const resetWallet = () => {
      setBalance(0);
      setBets([]);
      setComboBets([]);
      setLoading(false);
    };
    window.addEventListener(SESSION_CLEARED_EVENT, resetWallet);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, resetWallet);
  }, []);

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