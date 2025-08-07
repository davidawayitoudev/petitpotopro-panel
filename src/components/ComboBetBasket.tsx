import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { X, ShoppingCart, TrendingUp, Calendar } from 'lucide-react';
import { useComboBet } from '@/contexts/ComboBetContext';
import { formatCurrency } from '@/lib/currency';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ComboBetBasketProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ComboBetBasket({ isOpen, onClose }: ComboBetBasketProps) {
  const {
    selections,
    removeSelection,
    clearSelections,
    getTotalOdds,
    getPotentialWin,
    placeComboBet
  } = useComboBet();
  
  const [amount, setAmount] = useState('');
  const [isPlacing, setIsPlacing] = useState(false);

  if (!isOpen || selections.length === 0) return null;

  const numericAmount = parseInt(amount.replace(/[^\d]/g, '')) || 0;
  const totalOdds = getTotalOdds();
  const potentialWin = getPotentialWin(numericAmount);

  const handleAmountChange = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    if (numericValue) {
      const number = parseInt(numericValue);
      if (number <= 50000) {
        setAmount(formatCurrency(number));
      }
    } else {
      setAmount('');
    }
  };

  const handlePlaceBet = async () => {
    if (numericAmount < 100) return;
    
    setIsPlacing(true);
    const success = await placeComboBet(numericAmount);
    if (success) {
      setAmount('');
      onClose();
    }
    setIsPlacing(false);
  };

  const getPredictionLabel = (prediction: string) => {
    switch (prediction) {
      case '1': return 'Victoire domicile';
      case 'X': return 'Match nul';
      case '2': return 'Victoire extérieur';
      default: return prediction;
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md max-h-[80vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Pari Combiné
            <Badge variant="secondary">{selections.length}</Badge>
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Liste des sélections */}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {selections.map((selection) => (
              <div
                key={selection.matchId}
                className="flex items-center justify-between p-3 bg-muted rounded-lg"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {selection.homeTeam} vs {selection.awayTeam}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(selection.startTime), 'dd/MM HH:mm', { locale: fr })}
                  </div>
                  <div className="text-xs">
                    {getPredictionLabel(selection.prediction)} - {selection.odds}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeSelection(selection.matchId)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>

          {/* Cote totale */}
          <div className="bg-primary/10 p-3 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Cote combinée :</span>
              <span className="text-lg font-bold text-primary">
                {totalOdds.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Montant à parier */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Montant à parier</label>
            {/* <Input
              type="text"
              placeholder="Minimum 100 FCFA"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
            /> */}
            <Input
              type="text"
              placeholder="Minimum 100 FCFA"
              value={amount}
              onChange={(e) => {
                // Autoriser seulement chiffres
                const numericValue = e.target.value.replace(/[^\d]/g, '');
                if (numericValue === '') setAmount('');
                else {
                  const number = parseInt(numericValue);
                  if (number <= 50000) setAmount(numericValue); // garde sans format
                }
              }}
              onBlur={() => {
                // au blur, on peut formater
                if (amount) setAmount(formatCurrency(parseInt(amount)));
              }}
            />
            <p className="text-xs text-muted-foreground">
              Minimum: 100 FCFA - Maximum: 50 000 FCFA
            </p>
          </div>

          {/* Gain potentiel */}
          {numericAmount >= 100 && (
            <div className="bg-secondary p-3 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium flex items-center gap-1">
                  <TrendingUp className="h-4 w-4" />
                  Gain potentiel :
                </span>
                <span className="text-lg font-bold text-secondary-foreground">
                  {formatCurrency(potentialWin)}
                </span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2">
            <Button
              onClick={handlePlaceBet}
              disabled={numericAmount < 100 || isPlacing}
              className="w-full"
              size="lg"
            >
              {isPlacing ? 'Placement en cours...' : 'Placer le pari combiné'}
            </Button>
            
            <Button
              variant="outline"
              onClick={clearSelections}
              className="w-full"
            >
              Vider le panier
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}





// import React, { useState } from 'react';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Input } from '@/components/ui/input';
// import { X, ShoppingCart, TrendingUp, Calendar } from 'lucide-react';
// import { useComboBet } from '@/contexts/ComboBetContext';
// import { formatCurrency } from '@/lib/currency';
// import { format } from 'date-fns';
// import { fr } from 'date-fns/locale';

// interface ComboBetBasketProps {
//   isOpen: boolean;
//   onClose: () => void;
// }

// export function ComboBetBasket({ isOpen, onClose }: ComboBetBasketProps) {
//   const {
//     selections,
//     removeSelection,
//     clearSelections,
//     getTotalOdds,
//     getPotentialWin,
//     placeComboBet
//   } = useComboBet();
  
//   const [amount, setAmount] = useState('');
//   const [isPlacing, setIsPlacing] = useState(false);

//   if (!isOpen || selections.length === 0) return null;

//   const numericAmount = parseInt(amount.replace(/[^\d]/g, '')) || 0;
//   const totalOdds = getTotalOdds();
//   const potentialWin = getPotentialWin(numericAmount);

//   const handleAmountChange = (value: string) => {
//     const numericValue = value.replace(/[^\d]/g, '');
//     if (numericValue) {
//       const number = parseInt(numericValue);
//       if (number <= 50000) {
//         setAmount(formatCurrency(number));
//       }
//     } else {
//       setAmount('');
//     }
//   };

//   const handlePlaceBet = async () => {
//     if (numericAmount < 100) return;
    
//     setIsPlacing(true);
//     const success = await placeComboBet(numericAmount);
//     if (success) {
//       setAmount('');
//       onClose();
//     }
//     setIsPlacing(false);
//   };

//   const getPredictionLabel = (prediction: string) => {
//     switch (prediction) {
//       case '1': return 'Victoire domicile';
//       case 'X': return 'Match nul';
//       case '2': return 'Victoire extérieur';
//       default: return prediction;
//     }
//   };

//   return (
//     <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
//       <Card className="w-full max-w-md flex flex-col max-h-[95vh] min-h-[60vh]">
//         {/* Header fixe */}
//         <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 flex-shrink-0 border-b">
//           <CardTitle className="text-lg flex items-center gap-2">
//             <ShoppingCart className="h-5 w-5" />
//             Panier
//             <Badge variant="secondary">{selections.length}</Badge>
//           </CardTitle>
//           <Button variant="ghost" size="sm" onClick={onClose}>
//             <X className="h-4 w-4" />
//           </Button>
//         </CardHeader>
        
//         {/* Contenu scrollable */}
//         <CardContent className="flex-1 overflow-hidden p-0 flex flex-col">
//           <div className="flex-1 overflow-y-auto p-4">
//             <div className="space-y-4">
//               {/* Liste des sélections avec scroll séparé */}
//               <div className="space-y-2">
//                 <h3 className="text-sm font-medium text-muted-foreground">
//                   Vos sélections ({selections.length})
//                 </h3>
//                 <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2 bg-muted/20">
//                   {selections.map((selection) => (
//                     <div
//                       key={selection.matchId}
//                       className="flex items-center justify-between p-3 bg-background rounded-lg border"
//                     >
//                       <div className="flex-1 min-w-0">
//                         <div className="text-sm font-medium truncate">
//                           {selection.homeTeam} vs {selection.awayTeam}
//                         </div>
//                         <div className="text-xs text-muted-foreground flex items-center gap-1">
//                           <Calendar className="h-3 w-3" />
//                           {format(new Date(selection.startTime), 'dd/MM HH:mm', { locale: fr })}
//                         </div>
//                         <div className="text-xs">
//                           {getPredictionLabel(selection.prediction)} - {selection.odds}
//                         </div>
//                       </div>
//                       <Button
//                         variant="ghost"
//                         size="sm"
//                         onClick={() => removeSelection(selection.matchId)}
//                         className="text-destructive hover:text-destructive"
//                       >
//                         <X className="h-3 w-3" />
//                       </Button>
//                     </div>
//                   ))}
//                 </div>
//               </div>

//               {/* Cote totale */}
//               <div className="bg-primary/10 p-4 rounded-lg border">
//                 <div className="flex items-center justify-between">
//                   <span className="text-sm font-medium">Cote combinée :</span>
//                   <span className="text-xl font-bold text-primary">
//                     {totalOdds.toFixed(2)}
//                   </span>
//                 </div>
//               </div>

//               {/* Montant à parier */}
//               <div className="space-y-3">
//                 <label className="text-sm font-medium">Montant à parier</label>
//                 <Input
//                   type="text"
//                   placeholder="Minimum 100 FCFA"
//                   value={amount}
//                   onChange={(e) => handleAmountChange(e.target.value)}
//                   className="text-lg text-center font-semibold"
//                 />
//                 <p className="text-xs text-muted-foreground text-center">
//                   Minimum: 100 FCFA - Maximum: 50 000 FCFA
//                 </p>
//               </div>

//               {/* Gain potentiel */}
//               {numericAmount >= 100 && (
//                 <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
//                   <div className="flex items-center justify-between">
//                     <span className="text-sm font-medium flex items-center gap-2 text-green-700">
//                       <TrendingUp className="h-4 w-4" />
//                       Gain potentiel :
//                     </span>
//                     <span className="text-xl font-bold text-green-800">
//                       {formatCurrency(potentialWin)}
//                     </span>
//                   </div>
//                 </div>
//               )}
//             </div>
//           </div>

//           {/* Zone d'actions fixe en bas */}
//           <div className="flex-shrink-0 p-4 border-t bg-background">
//             <div className="space-y-3">
//               <Button
//                 onClick={handlePlaceBet}
//                 disabled={numericAmount < 100 || isPlacing}
//                 className="w-full h-12 text-lg font-semibold"
//                 size="lg"
//               >
//                 {isPlacing ? (
//                   <div className="flex items-center gap-2">
//                     <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
//                     Placement en cours...
//                   </div>
//                 ) : (
//                   `Placer le pari - ${formatCurrency(numericAmount)}`
//                 )}
//               </Button>
              
//               <Button
//                 variant="outline"
//                 onClick={clearSelections}
//                 className="w-full"
//               >
//                 Vider le panier
//               </Button>
//             </div>
//           </div>
//         </CardContent>
//       </Card>
//     </div>
//   );
// }




// import React, { useState } from 'react';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Input } from '@/components/ui/input';
// import { X, ShoppingCart, TrendingUp, Calendar } from 'lucide-react';
// import { useComboBet } from '@/contexts/ComboBetContext';
// import { formatCurrency } from '@/lib/currency';
// import { format } from 'date-fns';
// import { fr } from 'date-fns/locale';

// interface ComboBetBasketProps {
//   isOpen: boolean;
//   onClose: () => void;
// }

// export function ComboBetBasket({ isOpen, onClose }: ComboBetBasketProps) {
//   const {
//     selections,
//     removeSelection,
//     clearSelections,
//     getTotalOdds,
//     getPotentialWin,
//     placeComboBet
//   } = useComboBet();
  
//   const [amount, setAmount] = useState('');
//   const [isPlacing, setIsPlacing] = useState(false);

//   if (!isOpen || selections.length === 0) return null;

//   const numericAmount = parseInt(amount.replace(/[^\d]/g, '')) || 0;
//   const totalOdds = getTotalOdds();
//   const potentialWin = getPotentialWin(numericAmount);

//   const handleAmountChange = (value: string) => {
//     // Si l'utilisateur efface tout
//     if (value === '') {
//       setAmount('');
//       return;
//     }
    
//     // Extraire seulement les chiffres
//     const numericValue = value.replace(/[^\d]/g, '');
    
//     // Si pas de chiffres, vider le champ
//     if (!numericValue) {
//       setAmount('');
//       return;
//     }
    
//     const number = parseInt(numericValue);
    
//     // Vérifier la limite maximale
//     if (number <= 50000) {
//       setAmount(formatCurrency(number));
//     }
//     // Si on dépasse la limite, on garde la valeur précédente
//   };

//   const handlePlaceBet = async () => {
//     if (numericAmount < 100) return;
    
//     setIsPlacing(true);
//     const success = await placeComboBet(numericAmount);
//     if (success) {
//       setAmount('');
//       onClose();
//     }
//     setIsPlacing(false);
//   };

//   const getPredictionLabel = (prediction: string) => {
//     switch (prediction) {
//       case '1': return 'Victoire domicile';
//       case 'X': return 'Match nul';
//       case '2': return 'Victoire extérieur';
//       default: return prediction;
//     }
//   };

//   return (
//     <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
//       <Card className="w-full max-w-md flex flex-col max-h-[95vh] min-h-[60vh]">
//         {/* Header fixe */}
//         <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 flex-shrink-0 border-b">
//           <CardTitle className="text-lg flex items-center gap-2">
//             <ShoppingCart className="h-5 w-5" />
//             Panier
//             <Badge variant="secondary">{selections.length}</Badge>
//           </CardTitle>
//           <Button variant="ghost" size="sm" onClick={onClose}>
//             <X className="h-4 w-4" />
//           </Button>
//         </CardHeader>
        
//         {/* Contenu scrollable */}
//         <CardContent className="flex-1 overflow-hidden p-0 flex flex-col">
//           <div className="flex-1 overflow-y-auto p-4">
//             <div className="space-y-4">
//               {/* Liste des sélections avec scroll séparé */}
//               <div className="space-y-2">
//                 <h3 className="text-sm font-medium text-muted-foreground">
//                   Vos sélections ({selections.length})
//                 </h3>
//                 <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2 bg-muted/20">
//                   {selections.map((selection) => (
//                     <div
//                       key={selection.matchId}
//                       className="flex items-center justify-between p-3 bg-background rounded-lg border"
//                     >
//                       <div className="flex-1 min-w-0">
//                         <div className="text-sm font-medium truncate">
//                           {selection.homeTeam} vs {selection.awayTeam}
//                         </div>
//                         <div className="text-xs text-muted-foreground flex items-center gap-1">
//                           <Calendar className="h-3 w-3" />
//                           {format(new Date(selection.startTime), 'dd/MM HH:mm', { locale: fr })}
//                         </div>
//                         <div className="text-xs">
//                           {getPredictionLabel(selection.prediction)} - {selection.odds}
//                         </div>
//                       </div>
//                       <Button
//                         variant="ghost"
//                         size="sm"
//                         onClick={() => removeSelection(selection.matchId)}
//                         className="text-destructive hover:text-destructive"
//                       >
//                         <X className="h-3 w-3" />
//                       </Button>
//                     </div>
//                   ))}
//                 </div>
//               </div>

//               {/* Cote totale */}
//               <div className="bg-primary/10 p-4 rounded-lg border">
//                 <div className="flex items-center justify-between">
//                   <span className="text-sm font-medium">Cote combinée :</span>
//                   <span className="text-xl font-bold text-primary">
//                     {totalOdds.toFixed(2)}
//                   </span>
//                 </div>
//               </div>

//               {/* Montant à parier */}
//               <div className="space-y-3">
//                 <label className="text-sm font-medium">Montant à parier</label>
//                 <div className="relative">
//                   <Input
//                     type="text"
//                     placeholder="Minimum 100 FCFA"
//                     value={amount}
//                     onChange={(e) => handleAmountChange(e.target.value)}
//                     className="text-lg text-center font-semibold pr-12"
//                   />
//                   {amount && (
//                     <Button
//                       type="button"
//                       variant="ghost"
//                       size="sm"
//                       className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-muted"
//                       onClick={() => setAmount('')}
//                     >
//                       <X className="h-4 w-4" />
//                     </Button>
//                   )}
//                 </div>
//                 <div className="flex flex-wrap gap-2 justify-center">
//                   {[100, 500, 1000, 2000, 5000, 10000].map((presetAmount) => (
//                     <Button
//                       key={presetAmount}
//                       type="button"
//                       variant="outline"
//                       size="sm"
//                       className="text-xs px-3 py-1"
//                       onClick={() => setAmount(formatCurrency(presetAmount))}
//                     >
//                       {formatCurrency(presetAmount)}
//                     </Button>
//                   ))}
//                 </div>
//                 <p className="text-xs text-muted-foreground text-center">
//                   Minimum: 100 FCFA - Maximum: 50 000 FCFA
//                 </p>
//               </div>

//               {/* Gain potentiel */}
//               {numericAmount >= 100 && (
//                 <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
//                   <div className="flex items-center justify-between">
//                     <span className="text-sm font-medium flex items-center gap-2 text-green-700">
//                       <TrendingUp className="h-4 w-4" />
//                       Gain potentiel :
//                     </span>
//                     <span className="text-xl font-bold text-green-800">
//                       {formatCurrency(potentialWin)}
//                     </span>
//                   </div>
//                 </div>
//               )}
//             </div>
//           </div>

//           {/* Zone d'actions fixe en bas */}
//           <div className="flex-shrink-0 p-4 border-t bg-background">
//             <div className="space-y-3">
//               <Button
//                 onClick={handlePlaceBet}
//                 disabled={numericAmount < 100 || isPlacing}
//                 className="w-full h-12 text-lg font-semibold"
//                 size="lg"
//               >
//                 {isPlacing ? (
//                   <div className="flex items-center gap-2">
//                     <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
//                     Placement en cours...
//                   </div>
//                 ) : (
//                   `Placer le pari - ${formatCurrency(numericAmount)}`
//                 )}
//               </Button>
              
//               <Button
//                 variant="outline"
//                 onClick={clearSelections}
//                 className="w-full"
//               >
//                 Vider le panier
//               </Button>
//             </div>
//           </div>
//         </CardContent>
//       </Card>
//     </div>
//   );
// }