import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWallet } from '@/contexts/WalletContext';

interface BettingModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  betType: '1' | 'X' | '2';
  odds: number;
}

export function BettingModal({ isOpen, onClose, matchId, homeTeam, awayTeam, betType, odds }: BettingModalProps) {
  const [amount, setAmount] = useState('');
  const { balance, placeBet } = useWallet();

  const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
  const potentialWin = amount ? Math.round(parseFloat(amount) * odds) : 0;

  const handlePlaceBet = async () => {
    const betAmount = parseFloat(amount);
    if (isNaN(betAmount)) return;

    const success = await placeBet(matchId, homeTeam, awayTeam, betType, betAmount, odds);
    if (success) {
      setAmount('');
      onClose();
    }
  };

  const handleAmountChange = (value: string) => {
    // Only allow numbers
    if (value === '' || /^\d+$/.test(value)) {
      setAmount(value);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Placer un pari</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-secondary/50 p-4 rounded-lg">
            <h3 className="font-semibold text-secondary-foreground">{homeTeam} vs {awayTeam}</h3>
            <p className="text-sm text-muted-foreground">Votre choix: {betTypeText}</p>
            <p className="text-sm text-muted-foreground">Cote: {odds}</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Montant à parier (FCFA)</label>
            <Input
              type="text"
              placeholder="Minimum 100, Maximum 10 000"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="text-base"
            />
            <p className="text-xs text-muted-foreground">
              Votre solde: {balance.toLocaleString()} FCFA
            </p>
          </div>

          {amount && parseFloat(amount) >= 100 && (
            <div className="bg-primary/10 p-3 rounded-lg">
              <p className="text-sm text-foreground">
                Gain potentiel: <span className="font-bold text-primary">{potentialWin.toLocaleString()} FCFA</span>
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Annuler
            </Button>
            <Button 
              onClick={handlePlaceBet} 
              className="flex-1"
              disabled={!amount || parseFloat(amount) < 100 || parseFloat(amount) > 10000 || parseFloat(amount) > balance}
            >
              Parier
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}




// import React, { useState } from 'react';
// import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Card, CardContent } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { useToast } from '@/hooks/use-toast';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from '@/contexts/AuthContext';
// import { Loader2, TrendingUp, Calculator, Trophy } from 'lucide-react';

// interface BettingModalProps {
//   isOpen: boolean;
//   onClose: () => void;
//   matchId: string;
//   homeTeam: string;
//   awayTeam: string;
//   betType: '1' | 'X' | '2';
//   odds: number;
// }

// export function BettingModal({ 
//   isOpen, 
//   onClose, 
//   matchId, 
//   homeTeam, 
//   awayTeam, 
//   betType, 
//   odds 
// }: BettingModalProps) {
//   const [amount, setAmount] = useState('');
//   const [isPlacing, setIsPlacing] = useState(false);
//   const { user } = useAuth();
//   const { toast } = useToast();

//   const getBetTypeText = () => {
//     switch (betType) {
//       case '1': return homeTeam;
//       case 'X': return 'Match nul';
//       case '2': return awayTeam;
//       default: return 'Inconnu';
//     }
//   };

//   const getPredictionText = () => {
//     switch (betType) {
//       case '1': return 'home';
//       case 'X': return 'draw';
//       case '2': return 'away';
//       default: return betType;
//     }
//   };

//   const potentialWin = parseFloat(amount) * odds;

//   const placeBet = async () => {
//     if (!user || !amount || parseFloat(amount) <= 0) return;

//     setIsPlacing(true);
//     try {
//       // Vérifier le solde du portefeuille
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', user.id)
//         .single();

//       if (walletError) throw walletError;

//       const betAmount = parseFloat(amount);
//       if (wallet.balance < betAmount) {
//         toast({
//           title: "Solde insuffisant",
//           description: "Votre solde est insuffisant pour placer ce pari",
//           variant: "destructive"
//         });
//         return;
//       }

//       // Débiter le portefeuille
//       const { error: debitError } = await supabase
//         .from('wallets')
//         .update({ balance: wallet.balance - betAmount })
//         .eq('id', user.id);

//       if (debitError) throw debitError;

//       // Créer le coupon (pari simple)
//       const { data: coupon, error: couponError } = await supabase
//         .from('coupon')
//         .insert([{
//           user_id: user.id,
//           type: 'simple',
//           amount: betAmount,
//           total_odds: odds,
//           status: 'pending'
//         }])
//         .select()
//         .single();

//       if (couponError) throw couponError;

//       // Créer la sélection du pari
//       const { error: selectionError } = await supabase
//         .from('bet_selections')
//         .insert({
//           coupon_id: coupon.id,
//           match_id: matchId,
//           prediction: getPredictionText(),
//           odds: odds,
//           status: 'pending'
//         });

//       if (selectionError) throw selectionError;

//       // Enregistrer la transaction
//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([{
//           user_id: user.id,
//           amount: -betAmount,
//           type: 'bet_place',
//           match_id: matchId,
//           description: `Pari simple - ${homeTeam} vs ${awayTeam}`
//         }]);

//       if (transactionError) throw transactionError;

//       toast({
//         title: "Pari placé avec succès!",
//         description: `Votre pari de ${betAmount} FCFA a été enregistré`,
//       });

//       setAmount('');
//       onClose();
//     } catch (error) {
//       console.error('Error placing bet:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de placer le pari. Veuillez réessayer.",
//         variant: "destructive"
//       });
//     } finally {
//       setIsPlacing(false);
//     }
//   };

//   const quickAmounts = [500, 1000, 2000, 5000];

//   return (
//     <Dialog open={isOpen} onOpenChange={onClose}>
//       <DialogContent className="max-w-md">
//         <DialogHeader>
//           <DialogTitle className="flex items-center gap-2">
//             <Trophy className="h-5 w-5" />
//             Placer un pari
//           </DialogTitle>
//         </DialogHeader>

//         <div className="space-y-4">
//           {/* Match Info */}
//           <Card>
//             <CardContent className="p-3">
//               <div className="text-center">
//                 <p className="font-semibold text-sm">{homeTeam} vs {awayTeam}</p>
//                 <div className="flex items-center justify-center gap-2 mt-2">
//                   <Badge variant="outline" className="text-xs">
//                     {getBetTypeText()}
//                   </Badge>
//                   <div className="flex items-center gap-1">
//                     <TrendingUp className="h-3 w-3" />
//                     <span className="font-bold text-primary">{odds}</span>
//                   </div>
//                 </div>
//               </div>
//             </CardContent>
//           </Card>

//           {/* Amount Input */}
//           <div className="space-y-2">
//             <label className="text-sm font-medium">Montant à parier (FCFA)</label>
//             <Input
//               type="number"
//               placeholder="0"
//               value={amount}
//               onChange={(e) => setAmount(e.target.value)}
//               className="text-center text-lg font-semibold"
//             />
//           </div>

//           {/* Quick Amount Buttons */}
//           <div className="grid grid-cols-4 gap-2">
//             {quickAmounts.map((quickAmount) => (
//               <Button
//                 key={quickAmount}
//                 variant="outline"
//                 size="sm"
//                 onClick={() => setAmount(quickAmount.toString())}
//                 className="text-xs"
//               >
//                 {quickAmount}
//               </Button>
//             ))}
//           </div>

//           {/* Potential Win */}
//           {amount && parseFloat(amount) > 0 && (
//             <Card className="bg-green-50 border-green-200">
//               <CardContent className="p-3">
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center gap-1">
//                     <Calculator className="h-4 w-4 text-green-600" />
//                     <span className="text-sm font-medium text-green-800">Gain potentiel:</span>
//                   </div>
//                   <span className="text-lg font-bold text-green-700">
//                     {potentialWin.toFixed(0)} FCFA
//                   </span>
//                 </div>
//               </CardContent>
//             </Card>
//           )}

//           {/* Action Buttons */}
//           <div className="flex gap-2">
//             <Button
//               variant="outline"
//               onClick={onClose}
//               className="flex-1"
//               disabled={isPlacing}
//             >
//               Annuler
//             </Button>
//             <Button
//               onClick={placeBet}
//               disabled={!amount || parseFloat(amount) <= 0 || isPlacing}
//               className="flex-1"
//             >
//               {isPlacing ? (
//                 <>
//                   <Loader2 className="h-4 w-4 mr-2 animate-spin" />
//                   Placement...
//                 </>
//               ) : (
//                 'Confirmer le pari'
//               )}
//             </Button>
//           </div>
//         </div>
//       </DialogContent>
//     </Dialog>
//   );
// }