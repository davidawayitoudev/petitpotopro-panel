// import React, { createContext, useContext, useState, useEffect } from 'react';
// import { useToast } from '@/hooks/use-toast';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from '@/contexts/AuthContext';
// import { toTogoTime } from '@/lib/dateUtils';

// interface Bet {
//   id: string;
//   matchId: string;
//   homeTeam: string;
//   awayTeam: string;
//   betType: '1' | 'X' | '2';
//   amount: number;
//   odds: number;
//   potentialWin: number;
//   status: 'pending' | 'won' | 'lost';
//   placedAt: Date;
//   settledAt?: Date;
// }

// interface WalletContextType {
//   balance: number;
//   bets: Bet[];
//   loading: boolean;
//   placeBet: (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number) => Promise<boolean>;
//   addToWallet: (amount: number) => Promise<void>;
//   settleBet: (betId: string, won: boolean) => void;
//   refreshWallet: () => Promise<void>;
// }

// const WalletContext = createContext<WalletContextType | undefined>(undefined);

// export function WalletProvider({ children }: { children: React.ReactNode }) {
//   const [balance, setBalance] = useState(0);
//   const [bets, setBets] = useState<Bet[]>([]);
//   const [loading, setLoading] = useState(true);
//   const { toast } = useToast();
//   const { user } = useAuth();

//   const refreshWallet = async () => {
//     if (!user) return;
    
//     try {
//       // Get wallet balance
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', user.id)
//         .single();

//       if (walletError) throw walletError;
      
//       setBalance(wallet?.balance || 0);

//       // Get user bets
//       const { data: betsData, error: betsError } = await supabase
//         .from('bets')
//         .select(`
//           id,
//           match_id,
//           amount,
//           odds,
//           prediction,
//           result,
//           created_at,
//           matches (
//             home_team,
//             away_team
//           )
//         `)
//         .eq('user_id', user.id)
//         .order('created_at', { ascending: false });

//       if (betsError) throw betsError;

//       // Convert database format back to UI format
//       const predictionToUIMap = {
//         'home': '1',
//         'draw': 'X', 
//         'away': '2'
//       };

//       const formattedBets: Bet[] = betsData?.map((bet: any) => ({
//         id: bet.id,
//         matchId: bet.match_id,
//         homeTeam: bet.matches?.home_team || '',
//         awayTeam: bet.matches?.away_team || '',
//         betType: predictionToUIMap[bet.prediction as keyof typeof predictionToUIMap] as '1' | 'X' | '2',
//         amount: bet.amount,
//         odds: Number(bet.odds),
//         potentialWin: bet.amount * Number(bet.odds),
//         status: bet.result || 'pending',
//         placedAt: toTogoTime(bet.created_at),
//       })) || [];

//       setBets(formattedBets);
//     } catch (error) {
//       console.error('Error refreshing wallet:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données du portefeuille",
//         variant: "destructive",
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const placeBet = async (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number): Promise<boolean> => {
//     if (!user) {
//       toast({
//         title: "Authentification requise",
//         description: "Vous devez être connecté pour placer un pari",
//         variant: "destructive",
//       });
//       return false;
//     }

//     try {
//       // Convert betType to database format
//       const predictionMap = {
//         '1': 'home',
//         'X': 'draw', 
//         '2': 'away'
//       };

//       const dbPrediction = predictionMap[betType];

//       const { data, error } = await supabase.rpc('place_bet' as any, {
//         p_match_id: matchId,
//         p_amount: amount,
//         p_odds: odds,
//         p_prediction: dbPrediction
//       });

//       if (error) {
//         toast({
//           title: "Erreur",
//           description: error.message,
//           variant: "destructive",
//         });
//         return false;
//       }

//       const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
      
//       // Create notification for bet placement
//       try {
//         await supabase.rpc('create_notification', {
//           p_user_id: user.id,
//           p_type: 'bet_placed',
//           p_message: `Pari de ${amount} FCFA placé sur ${betTypeText} (cote: ${odds})`,
//           p_match_id: matchId
//         });
//       } catch (notificationError) {
//         console.error('Error creating bet notification:', notificationError);
//       }

//       toast({
//         title: "Pari placé avec succès!",
//         description: `${amount} FCFA sur ${betTypeText} - Gain potentiel: ${Math.round(amount * odds)} FCFA`,
//       });

//       // Refresh wallet data
//       await refreshWallet();
      
//       return true;
//     } catch (error) {
//       console.error('Error placing bet:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de placer le pari",
//         variant: "destructive",
//       });
//       return false;
//     }
//   };

//   const addToWallet = async (amount: number) => {
//     if (!user) {
//       toast({
//         title: "Authentification requise",
//         description: "Vous devez être connecté pour recharger votre portefeuille",
//         variant: "destructive",
//       });
//       return;
//     }

//     try {
//       const { data, error } = await supabase.rpc('add_wallet_funds' as any, {
//         p_amount: amount,
//         p_type: 'topup'
//       });

//       if (error) {
//         toast({
//           title: "Erreur",
//           description: error.message,
//           variant: "destructive",
//         });
//         return;
//       }

//       // Create notification for wallet top-up
//       try {
//         await supabase.rpc('create_notification', {
//           p_user_id: user.id,
//           p_type: 'wallet_topup',
//           p_message: `Recharge de ${amount} FCFA effectuée avec succès`
//         });
//       } catch (notificationError) {
//         console.error('Error creating wallet notification:', notificationError);
//       }

//       toast({
//         title: "Rechargement réussi",
//         description: `${amount} FCFA ajoutés à votre portefeuille`,
//       });

//       // Refresh wallet data
//       await refreshWallet();
//     } catch (error) {
//       console.error('Error adding funds:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible d'ajouter les fonds",
//         variant: "destructive",
//       });
//     }
//   };

//   const settleBet = (betId: string, won: boolean) => {
//     // This is now handled by admin functions on the backend
//     setBets(prev => prev.map(bet => {
//       if (bet.id === betId) {
//         const updatedBet: Bet = {
//           ...bet,
//           status: won ? 'won' : 'lost',
//           settledAt: toTogoTime(new Date()),
//         };

//         if (won) {
//           toast({
//             title: "Félicitations!",
//             description: `Vous avez gagné ${Math.round(bet.potentialWin)} FCFA!`,
//           });
//         }

//         return updatedBet;
//       }
//       return bet;
//     }));
//   };

//   // Load wallet data when user changes
//   useEffect(() => {
//     if (user) {
//       refreshWallet();
//     } else {
//       setBalance(0);
//       setBets([]);
//       setLoading(false);
//     }
//   }, [user]);

//   return (
//     <WalletContext.Provider value={{
//       balance,
//       bets,
//       loading,
//       placeBet,
//       addToWallet,
//       settleBet,
//       refreshWallet,
//     }}>
//       {children}
//     </WalletContext.Provider>
//   );
// }

// export function useWallet() {
//   const context = useContext(WalletContext);
//   if (context === undefined) {
//     throw new Error('useWallet must be used within a WalletProvider');
//   }
//   return context;
// }


// import React, { createContext, useContext, useState, useEffect } from 'react';
// import { useToast } from '@/hooks/use-toast';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from '@/contexts/AuthContext';
// import { toTogoTime } from '@/lib/dateUtils';

// interface Bet {
//   id: string;
//   matchId: string;
//   homeTeam: string;
//   awayTeam: string;
//   betType: '1' | 'X' | '2';
//   amount: number;
//   odds: number;
//   potentialWin: number;
//   status: 'pending' | 'won' | 'lost';
//   placedAt: Date;
//   settledAt?: Date;
// }

// interface ComboBet {
//   id: string;
//   selections: Array<{
//     matchId: string;
//     homeTeam: string;
//     awayTeam: string;
//     betType: '1' | 'X' | '2';
//     odds: number;
//   }>;
//   amount: number;
//   totalOdds: number;
//   potentialWin: number;
//   status: 'pending' | 'won' | 'lost';
//   placedAt: Date;
//   settledAt?: Date;
// }

// interface WalletContextType {
//   balance: number;
//   bets: Bet[];
//   combo_bets: ComboBet[];
//   loading: boolean;
//   placeBet: (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number) => Promise<boolean>;
//   addToWallet: (amount: number) => Promise<void>;
//   settleBet: (betId: string, won: boolean) => void;
//   refreshWallet: () => Promise<void>;
// }

// const WalletContext = createContext<WalletContextType | undefined>(undefined);

// export function WalletProvider({ children }: { children: React.ReactNode }) {
//   const [balance, setBalance] = useState(0);
//   const [bets, setBets] = useState<Bet[]>([]);
//   const [combo_bets, setComboBets] = useState<ComboBet[]>([]);
//   const [loading, setLoading] = useState(true);
//   const { toast } = useToast();
//   const { user } = useAuth();

//   const refreshWallet = async () => {
//     if (!user) return;
    
//     try {
//       // Get wallet balance
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', user.id)
//         .single();

//       if (walletError) throw walletError;
      
//       setBalance(wallet?.balance || 0);

//       // Get user bets
//       const { data: betsData, error: betsError } = await supabase
//         .from('bets')
//         .select(`
//           id,
//           match_id,
//           amount,
//           odds,
//           prediction,
//           result,
//           created_at,
//           matches (
//             home_team,
//             away_team
//           )
//         `)
//         .eq('user_id', user.id)
//         .order('created_at', { ascending: false });

//       if (betsError) throw betsError;

//       // Convert database format back to UI format
//       const predictionToUIMap = {
//         'home': '1',
//         'draw': 'X', 
//         'away': '2'
//       };

//       const formattedBets: Bet[] = betsData?.map((bet: any) => ({
//         id: bet.id,
//         matchId: bet.match_id,
//         homeTeam: bet.matches?.home_team || '',
//         awayTeam: bet.matches?.away_team || '',
//         betType: predictionToUIMap[bet.prediction as keyof typeof predictionToUIMap] as '1' | 'X' | '2',
//         amount: bet.amount,
//         odds: Number(bet.odds),
//         potentialWin: bet.amount * Number(bet.odds),
//         status: bet.result || 'pending',
//         placedAt: toTogoTime(bet.created_at),
//       })) || [];

//       setBets(formattedBets);

//       // Get combo bets
//       const { data: comboBetsData, error: comboBetsError } = await supabase
//         .from('combo_bets')
//         .select(`
//           id,
//           amount,
//           total_odds,
//           status,
//           created_at,
//           combo_bet_selections (
//             match_id,
//             prediction,
//             odds,
//             matches (
//               home_team,
//               away_team
//             )
//           )
//         `)
//         .eq('user_id', user.id)
//         .order('created_at', { ascending: false });

//       if (comboBetsError) {
//         console.error('Error fetching combo bets:', comboBetsError);
//         setComboBets([]);
//       } else {
//         const formattedComboBets: ComboBet[] = comboBetsData?.map((combo: any) => ({
//           id: combo.id,
//           selections: combo.combo_bet_selections?.map((selection: any) => ({
//             matchId: selection.match_id,
//             homeTeam: selection.matches?.home_team || '',
//             awayTeam: selection.matches?.away_team || '',
//             betType: predictionToUIMap[selection.prediction as keyof typeof predictionToUIMap] as '1' | 'X' | '2',
//             odds: Number(selection.odds),
//           })) || [],
//           amount: combo.amount,
//           totalOdds: Number(combo.total_odds),
//           potentialWin: combo.amount * Number(combo.total_odds),
//           status: combo.status || 'pending',
//           placedAt: toTogoTime(combo.created_at),
//         })) || [];

//         setComboBets(formattedComboBets);
//       }

//     } catch (error) {
//       console.error('Error refreshing wallet:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données du portefeuille",
//         variant: "destructive",
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const placeBet = async (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number): Promise<boolean> => {
//     if (!user) {
//       toast({
//         title: "Authentification requise",
//         description: "Vous devez être connecté pour placer un pari",
//         variant: "destructive",
//       });
//       return false;
//     }

//     try {
//       // Convert betType to database format
//       const predictionMap = {
//         '1': 'home',
//         'X': 'draw', 
//         '2': 'away'
//       };

//       const dbPrediction = predictionMap[betType];

//       const { data, error } = await supabase.rpc('place_bet' as any, {
//         p_match_id: matchId,
//         p_amount: amount,
//         p_odds: odds,
//         p_prediction: dbPrediction
//       });

//       if (error) {
//         toast({
//           title: "Erreur",
//           description: error.message,
//           variant: "destructive",
//         });
//         return false;
//       }

//       const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
      
//       // Create notification for bet placement
//       try {
//         await supabase.rpc('create_notification', {
//           p_user_id: user.id,
//           p_type: 'bet_placed',
//           p_message: `Pari de ${amount} FCFA placé sur ${betTypeText} (cote: ${odds})`,
//           p_match_id: matchId
//         });
//       } catch (notificationError) {
//         console.error('Error creating bet notification:', notificationError);
//       }

//       toast({
//         title: "Pari placé avec succès!",
//         description: `${amount} FCFA sur ${betTypeText} - Gain potentiel: ${Math.round(amount * odds)} FCFA`,
//       });

//       // Refresh wallet data
//       await refreshWallet();
      
//       return true;
//     } catch (error) {
//       console.error('Error placing bet:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de placer le pari",
//         variant: "destructive",
//       });
//       return false;
//     }
//   };

//   const addToWallet = async (amount: number) => {
//     if (!user) {
//       toast({
//         title: "Authentification requise",
//         description: "Vous devez être connecté pour recharger votre portefeuille",
//         variant: "destructive",
//       });
//       return;
//     }

//     try {
//       const { data, error } = await supabase.rpc('add_wallet_funds' as any, {
//         p_amount: amount,
//         p_type: 'topup'
//       });

//       if (error) {
//         toast({
//           title: "Erreur",
//           description: error.message,
//           variant: "destructive",
//         });
//         return;
//       }

//       // Create notification for wallet top-up
//       try {
//         await supabase.rpc('create_notification', {
//           p_user_id: user.id,
//           p_type: 'wallet_topup',
//           p_message: `Recharge de ${amount} FCFA effectuée avec succès`
//         });
//       } catch (notificationError) {
//         console.error('Error creating wallet notification:', notificationError);
//       }

//       toast({
//         title: "Rechargement réussi",
//         description: `${amount} FCFA ajoutés à votre portefeuille`,
//       });

//       // Refresh wallet data
//       await refreshWallet();
//     } catch (error) {
//       console.error('Error adding funds:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible d'ajouter les fonds",
//         variant: "destructive",
//       });
//     }
//   };

//   const settleBet = (betId: string, won: boolean) => {
//     // This is now handled by admin functions on the backend
//     setBets(prev => prev.map(bet => {
//       if (bet.id === betId) {
//         const updatedBet: Bet = {
//           ...bet,
//           status: won ? 'won' : 'lost',
//           settledAt: toTogoTime(new Date()),
//         };

//         if (won) {
//           toast({
//             title: "Félicitations!",
//             description: `Vous avez gagné ${Math.round(bet.potentialWin)} FCFA!`,
//           });
//         }

//         return updatedBet;
//       }
//       return bet;
//     }));
//   };

//   // Load wallet data when user changes
//   useEffect(() => {
//     if (user) {
//       refreshWallet();
//     } else {
//       setBalance(0);
//       setBets([]);
//       setComboBets([]);
//       setLoading(false);
//     }
//   }, [user]);

//   return (
//     <WalletContext.Provider value={{
//       balance,
//       bets,
//       combo_bets,
//       loading,
//       placeBet,
//       addToWallet,
//       settleBet,
//       refreshWallet,
//     }}>
//       {children}
//     </WalletContext.Provider>
//   );
// }

// export function useWallet() {
//   const context = useContext(WalletContext);
//   if (context === undefined) {
//     throw new Error('useWallet must be used within a WalletProvider');
//   }
//   return context;
// }



import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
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
}

interface ComboBet {
  id: string;
  selections: Array<{
    matchId: string;
    homeTeam: string;
    awayTeam: string;
    betType: '1' | 'X' | '2';
    odds: number;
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
    if (!user) return;
    
    try {
      // Get wallet balance - use maybeSingle to handle cases where no wallet exists
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('balance')
        .eq('id', user.id)
        .maybeSingle();

      if (walletError) throw walletError;
      
      setBalance(wallet?.balance || 0);

      // Get user bets
      const { data: betsData, error: betsError } = await supabase
        .from('bets')
        .select(`
          id,
          match_id,
          amount,
          odds,
          prediction,
          result,
          created_at,
          matches (
            home_team,
            away_team
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (betsError) throw betsError;

      // Convert database format back to UI format
      const predictionToUIMap = {
        'home': '1',
        'draw': 'X', 
        'away': '2'
      };

      const formattedBets: Bet[] = betsData?.map((bet: any) => ({
        id: bet.id,
        matchId: bet.match_id,
        homeTeam: bet.matches?.home_team || '',
        awayTeam: bet.matches?.away_team || '',
        betType: predictionToUIMap[bet.prediction as keyof typeof predictionToUIMap] as '1' | 'X' | '2',
        amount: bet.amount,
        odds: Number(bet.odds),
        potentialWin: bet.amount * Number(bet.odds),
        status: bet.result || 'pending',
        placedAt: toTogoTime(bet.created_at),
      })) || [];

      setBets(formattedBets);

      // Get combo bets with correct table name
      console.log('Fetching combo bets for user:', user.id);
      
      const { data: comboBetsData, error: comboBetsError } = await supabase
        .from('combo_bets')
        .select(`
          *,
          combo_bet_lines(
            *,
            matches!inner(home_team, away_team)
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      console.log('Combo bets query result:', { comboBetsData, comboBetsError });

      if (comboBetsError) {
        console.error('Error fetching combo bets:', comboBetsError);
        setComboBets([]);
      } else {
        console.log('Raw combo bets data:', comboBetsData);
        
        const formattedComboBets: ComboBet[] = comboBetsData?.map((combo: any) => {
          console.log('Processing combo bet:', combo);
          return {
            id: combo.id,
            selections: combo.combo_bet_lines?.map((selection: any) => {
              console.log('Processing selection:', selection);
              return {
                matchId: selection.match_id,
                homeTeam: selection.matches?.home_team || 'Équipe A',
                awayTeam: selection.matches?.away_team || 'Équipe B',
                betType: selection.prediction as '1' | 'X' | '2', // Direct mapping since your DB uses '1', 'X', '2'
                odds: Number(selection.odds),
              };
            }) || [],
            amount: combo.amount,
            totalOdds: Number(combo.total_odds),
            potentialWin: combo.potential_win || (combo.amount * Number(combo.total_odds)),
            status: combo.status || 'pending',
            placedAt: toTogoTime(combo.created_at),
          };
        }) || [];

        console.log('Formatted combo bets:', formattedComboBets);
        setComboBets(formattedComboBets);
      }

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

  const placeBet = async (matchId: string, homeTeam: string, awayTeam: string, betType: '1' | 'X' | '2', amount: number, odds: number): Promise<boolean> => {
    if (!user) {
      toast({
        title: "Authentification requise",
        description: "Vous devez être connecté pour placer un pari",
        variant: "destructive",
      });
      return false;
    }

    try {
      // Convert betType to database format
      const predictionMap = {
        '1': 'home',
        'X': 'draw', 
        '2': 'away'
      };

      const dbPrediction = predictionMap[betType];

      const { data, error } = await supabase.rpc('place_bet' as any, {
        p_match_id: matchId,
        p_amount: amount,
        p_odds: odds,
        p_prediction: dbPrediction
      });

      if (error) {
        toast({
          title: "Erreur",
          description: error.message,
          variant: "destructive",
        });
        return false;
      }

      const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
      
      // Create notification for bet placement
      try {
        await supabase.rpc('create_notification', {
          p_user_id: user.id,
          p_type: 'bet_placed',
          p_message: `Pari de ${amount} FCFA placé sur ${betTypeText} (cote: ${odds})`,
          p_match_id: matchId
        });
      } catch (notificationError) {
        console.error('Error creating bet notification:', notificationError);
      }

      toast({
        title: "Pari placé avec succès!",
        description: `${amount} FCFA sur ${betTypeText} - Gain potentiel: ${Math.round(amount * odds)} FCFA`,
      });

      // Refresh wallet data
      await refreshWallet();
      
      return true;
    } catch (error) {
      console.error('Error placing bet:', error);
      toast({
        title: "Erreur",
        description: "Impossible de placer le pari",
        variant: "destructive",
      });
      return false;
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
      const { data, error } = await supabase.rpc('add_wallet_funds' as any, {
        p_amount: amount,
        p_type: 'topup'
      });

      if (error) {
        toast({
          title: "Erreur",
          description: error.message,
          variant: "destructive",
        });
        return;
      }

      // Create notification for wallet top-up
      try {
        await supabase.rpc('create_notification', {
          p_user_id: user.id,
          p_type: 'wallet_topup',
          p_message: `Recharge de ${amount} FCFA effectuée avec succès`
        });
      } catch (notificationError) {
        console.error('Error creating wallet notification:', notificationError);
      }

      toast({
        title: "Rechargement réussi",
        description: `${amount} FCFA ajoutés à votre portefeuille`,
      });

      // Refresh wallet data
      await refreshWallet();
    } catch (error) {
      console.error('Error adding funds:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter les fonds",
        variant: "destructive",
      });
    }
  };

  const settleBet = (betId: string, won: boolean) => {
    // This is now handled by admin functions on the backend
    setBets(prev => prev.map(bet => {
      if (bet.id === betId) {
        const updatedBet: Bet = {
          ...bet,
          status: won ? 'won' : 'lost',
          settledAt: toTogoTime(new Date()),
        };

        if (won) {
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

  // Load wallet data when user changes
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