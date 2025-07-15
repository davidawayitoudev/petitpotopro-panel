import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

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

interface WalletContextType {
  balance: number;
  bets: Bet[];
  placeBet: (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number) => boolean;
  addToWallet: (amount: number) => void;
  settleBet: (betId: string, won: boolean) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [balance, setBalance] = useState(5000); // Starting balance of 5000 FCFA
  const [bets, setBets] = useState<Bet[]>([]);
  const { toast } = useToast();

  const placeBet = (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number): boolean => {
    if (amount > balance) {
      toast({
        title: "Solde insuffisant",
        description: "Vous n'avez pas assez de crédit pour ce pari",
        variant: "destructive",
      });
      return false;
    }

    if (amount < 100) {
      toast({
        title: "Montant trop faible",
        description: "Le montant minimum est de 100 FCFA",
        variant: "destructive",
      });
      return false;
    }

    if (amount > 10000) {
      toast({
        title: "Montant trop élevé",
        description: "Le montant maximum est de 10 000 FCFA",
        variant: "destructive",
      });
      return false;
    }

    const newBet: Bet = {
      id: Date.now().toString(),
      matchId,
      homeTeam,
      awayTeam,
      betType,
      amount,
      odds,
      potentialWin: amount * odds,
      status: 'pending',
      placedAt: new Date(),
    };

    setBalance(prev => prev - amount);
    setBets(prev => [newBet, ...prev]);

    const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
    
    toast({
      title: "Pari placé avec succès!",
      description: `${amount} FCFA sur ${betTypeText} - Gain potentiel: ${Math.round(amount * odds)} FCFA`,
    });

    return true;
  };

  const addToWallet = (amount: number) => {
    setBalance(prev => prev + amount);
    toast({
      title: "Rechargement réussi",
      description: `${amount} FCFA ajoutés à votre portefeuille`,
    });
  };

  const settleBet = (betId: string, won: boolean) => {
    setBets(prev => prev.map(bet => {
      if (bet.id === betId) {
        const updatedBet: Bet = {
          ...bet,
          status: won ? 'won' : 'lost',
          settledAt: new Date(),
        };

        if (won) {
          setBalance(prevBalance => prevBalance + bet.potentialWin);
          toast({
            title: "Félicitations!",
            description: `Vous avez gagné ${Math.round(bet.potentialWin)} FCFA!`,
          });
        }

        return updatedBet;
      }
      return bet;
    }));
  };

  return (
    <WalletContext.Provider value={{
      balance,
      bets,
      placeBet,
      addToWallet,
      settleBet,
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