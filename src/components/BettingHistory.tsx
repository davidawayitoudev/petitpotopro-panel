// import React from 'react';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { useWallet } from '@/contexts/WalletContext';
// import { History, TrendingUp, TrendingDown, Clock } from 'lucide-react';

// export function BettingHistory() {
//   const { bets } = useWallet();

//   const getStatusBadge = (status: string) => {
//     switch (status) {
//       case 'won':
//         return <Badge className="bg-green-500/20 text-green-600 border-green-500/30">Gagné</Badge>;
//       case 'lost':
//         return <Badge variant="destructive">Perdu</Badge>;
//       default:
//         return <Badge variant="secondary">En attente</Badge>;
//     }
//   };

//   const getStatusIcon = (status: string) => {
//     switch (status) {
//       case 'won':
//         return <TrendingUp className="h-4 w-4 text-green-600" />;
//       case 'lost':
//         return <TrendingDown className="h-4 w-4 text-destructive" />;
//       default:
//         return <Clock className="h-4 w-4 text-muted-foreground" />;
//     }
//   };

//   const getBetTypeText = (bet: any) => {
//     switch (bet.betType) {
//       case '1':
//         return bet.homeTeam;
//       case 'X':
//         return 'Match nul';
//       case '2':
//         return bet.awayTeam;
//       default:
//         return 'Inconnu';
//     }
//   };

//   if (bets.length === 0) {
//     return (
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center gap-2">
//             <History className="h-5 w-5" />
//             Historique des paris
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <div className="text-center py-8">
//             <p className="text-muted-foreground">Aucun pari placé pour le moment</p>
//           </div>
//         </CardContent>
//       </Card>
//     );
//   }

//   return (
//     <Card>
//       <CardHeader>
//         <CardTitle className="flex items-center gap-2">
//           <History className="h-5 w-5" />
//           Historique des paris
//         </CardTitle>
//       </CardHeader>
//       <CardContent className="space-y-3">
//         {bets.map((bet) => (
//           <div
//             key={bet.id}
//             className="border rounded-lg p-3 bg-secondary/10"
//           >
//             <div className="flex items-start justify-between mb-2">
//               <div className="flex-1">
//                 <p className="font-medium text-sm">{bet.homeTeam} vs {bet.awayTeam}</p>
//                 <p className="text-xs text-muted-foreground">
//                   Choix: {getBetTypeText(bet)} (Cote: {bet.odds})
//                 </p>
//               </div>
//               <div className="flex items-center gap-2">
//                 {getStatusIcon(bet.status)}
//                 {getStatusBadge(bet.status)}
//               </div>
//             </div>
            
//             <div className="flex justify-between items-center text-sm">
//               <div className="flex gap-4">
//                 <span className="text-muted-foreground">
//                   Mise: {bet.amount.toLocaleString()} FCFA
//                 </span>
//                 <span className="text-muted-foreground">
//                   Gain potentiel: {Math.round(bet.potentialWin).toLocaleString()} FCFA
//                 </span>
//               </div>
//               <span className="text-xs text-muted-foreground">
//                 {bet.placedAt.toLocaleDateString('fr-FR')}
//               </span>
//             </div>
//           </div>
//         ))}
//       </CardContent>
//     </Card>
//   );
// }

// import React, { useState, useEffect } from 'react';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Button } from '@/components/ui/button';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { useAuth } from '@/contexts/AuthContext';
// import { History, TrendingUp, TrendingDown, Clock, Layers, Target, Calendar, Trophy } from 'lucide-react';
// import { formatTogoLocalDate } from '@/lib/dateUtils';

// interface CouponData {
//   id: string;
//   type: 'simple' | 'combined';
//   amount: number;
//   total_odds: number;
//   status: 'pending' | 'won' | 'lost' | 'cancelled';
//   created_at: string;
//   settled_at: string | null;
//   bet_selections: Array<{
//     id: string;
//     match_id: string;
//     prediction: string;
//     odds: number;
//     status: 'pending' | 'won' | 'lost';
//     matches?: {
//       home_team: string;
//       away_team: string;
//       home_score?: number;
//       away_score?: number;
//       status: string;
//     };
//   }>;
// }

// export function BettingHistory() {
//   const { toast } = useToast();
//   const { user } = useAuth();
//   const [coupons, setCoupons] = useState<CouponData[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [activeTab, setActiveTab] = useState('all');

//   useEffect(() => {
//     if (user) {
//       loadBetsHistory();
//     }
//   }, [user]);

//   const loadBetsHistory = async () => {
//     if (!user) return;

//     try {
//       setLoading(true);

//       const { data, error } = await supabase
//         .from('coupon')
//         .select(`
//           id,
//           type,
//           amount,
//           total_odds,
//           status,
//           created_at,
//           settled_at,
//           bet_selections (
//             id,
//             match_id,
//             prediction,
//             odds,
//             status,
//             matches (
//               home_team,
//               away_team,
//               home_score,
//               away_score,
//               status
//             )
//           )
//         `)
//         .eq('user_id', user.id)
//         .order('created_at', { ascending: false });

//       if (error) throw error;

//       setCoupons(data || []);
//     } catch (error) {
//       console.error('Error loading bets history:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger l'historique des paris",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const getStatusBadge = (status: string) => {
//     switch (status) {
//       case 'won':
//         return <Badge className="bg-green-500/20 text-green-600 border-green-500/30">Gagné</Badge>;
//       case 'lost':
//         return <Badge variant="destructive">Perdu</Badge>;
//       case 'cancelled':
//         return <Badge variant="secondary">Annulé</Badge>;
//       default:
//         return <Badge variant="outline">En attente</Badge>;
//     }
//   };

//   const getStatusIcon = (status: string) => {
//     switch (status) {
//       case 'won':
//         return <TrendingUp className="h-4 w-4 text-green-600" />;
//       case 'lost':
//         return <TrendingDown className="h-4 w-4 text-destructive" />;
//       default:
//         return <Clock className="h-4 w-4 text-muted-foreground" />;
//     }
//   };

//   const getPredictionText = (prediction: string, homeTeam: string, awayTeam: string) => {
//     switch (prediction) {
//       case 'home':
//         return homeTeam;
//       case 'draw':
//         return 'Match nul';
//       case 'away':
//         return awayTeam;
//       default:
//         return prediction;
//     }
//   };

//   const getFilteredCoupons = () => {
//     switch (activeTab) {
//       case 'simple':
//         return coupons.filter(c => c.type === 'simple');
//       case 'combined':
//         return coupons.filter(c => c.type === 'combined');
//       default:
//         return coupons;
//     }
//   };

//   const renderCouponCard = (coupon: CouponData) => {
//     const isSimple = coupon.type === 'simple';
//     const potentialWin = coupon.amount * coupon.total_odds;

//     return (
//       <div
//         key={coupon.id}
//         className={`border rounded-lg p-4 ${
//           isSimple ? 'bg-blue-50/30' : 'bg-gradient-to-r from-purple-50/50 to-blue-50/50'
//         }`}
//       >
//         {/* En-tête du coupon */}
//         <div className="flex items-start justify-between mb-3">
//           <div className="flex-1">
//             <div className="flex items-center gap-2 mb-2">
//               {isSimple ? (
//                 <Target className="h-4 w-4 text-blue-600" />
//               ) : (
//                 <Layers className="h-4 w-4 text-purple-600" />
//               )}
//               <span className="font-medium text-sm">
//                 {isSimple ? 'Pari Simple' : `Pari Combiné (${coupon.bet_selections.length} sélections)`}
//               </span>
//               <Badge variant="outline" className="text-xs">
//                 ID: {coupon.id.slice(0, 8)}
//               </Badge>
//             </div>
//             <div className="text-xs text-muted-foreground mb-2">
//               Cote totale: {coupon.total_odds} • Mise: {coupon.amount.toLocaleString()} FCFA
//             </div>
//           </div>
//           <div className="flex items-center gap-2">
//             {getStatusIcon(coupon.status)}
//             {getStatusBadge(coupon.status)}
//           </div>
//         </div>

//         {/* Sélections */}
//         <div className="space-y-2 mb-3">
//           {coupon.bet_selections.map((selection) => (
//             <div key={selection.id} className="bg-white/60 rounded p-2 text-sm">
//               <div className="flex justify-between items-start">
//                 <div className="flex-1">
//                   <p className="font-medium">
//                     {selection.matches?.home_team || 'Équipe 1'} vs {selection.matches?.away_team || 'Équipe 2'}
//                   </p>
//                   <p className="text-xs text-muted-foreground">
//                     Choix: {getPredictionText(
//                       selection.prediction,
//                       selection.matches?.home_team || '',
//                       selection.matches?.away_team || ''
//                     )} (Cote: {selection.odds})
//                   </p>
//                   {selection.matches?.status === 'finished' && 
//                    selection.matches.home_score !== null && 
//                    selection.matches.away_score !== null && (
//                     <p className="text-xs text-blue-600">
//                       Score: {selection.matches.home_score} - {selection.matches.away_score}
//                     </p>
//                   )}
//                 </div>
//                 <div className="flex flex-col items-end gap-1">
//                   <Badge 
//                     variant={selection.status === 'won' ? 'default' : 
//                             selection.status === 'lost' ? 'destructive' : 'outline'} 
//                     className="text-xs"
//                   >
//                     {selection.status === 'won' ? 'Gagné' : 
//                      selection.status === 'lost' ? 'Perdu' : 'En attente'}
//                   </Badge>
//                   <Badge variant="outline" className="text-xs">
//                     {selection.matches?.status === 'finished' ? 'Terminé' : 
//                      selection.matches?.status === 'live' ? 'En cours' : 'À venir'}
//                   </Badge>
//                 </div>
//               </div>
//             </div>
//           ))}
//         </div>

//         {/* Résumé financier */}
//         <div className="flex justify-between items-center text-sm pt-2 border-t">
//           <div className="flex gap-4">
//             <span className="text-muted-foreground">
//               Mise: {coupon.amount.toLocaleString()} FCFA
//             </span>
//             <span className={`${coupon.status === 'won' ? 'text-green-600 font-semibold' : 'text-muted-foreground'}`}>
//               Gain potentiel: {Math.round(potentialWin).toLocaleString()} FCFA
//             </span>
//             {coupon.status === 'won' && (
//               <div className="flex items-center gap-1">
//                 <Trophy className="h-3 w-3 text-green-600" />
//                 <span className="text-green-600 font-semibold">
//                   Gain: {Math.round(potentialWin).toLocaleString()} FCFA
//                 </span>
//               </div>
//             )}
//           </div>
//           <div className="flex items-center gap-1 text-xs text-muted-foreground">
//             <Calendar className="h-3 w-3" />
//             {formatTogoLocalDate(coupon.created_at)}
//           </div>
//         </div>

//         {coupon.settled_at && (
//           <div className="text-xs text-muted-foreground mt-1 text-right">
//             Réglé le: {formatTogoLocalDate(coupon.settled_at)}
//           </div>
//         )}
//       </div>
//     );
//   };

//   if (loading) {
//     return (
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center gap-2">
//             <History className="h-5 w-5" />
//             Historique des paris
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <div className="text-center py-8">
//             <p className="text-muted-foreground">Chargement de l'historique...</p>
//           </div>
//         </CardContent>
//       </Card>
//     );
//   }

//   const filteredCoupons = getFilteredCoupons();
//   const simpleCoupons = coupons.filter(c => c.type === 'simple');
//   const combinedCoupons = coupons.filter(c => c.type === 'combined');

//   return (
//     <Card>
//       <CardHeader>
//         <CardTitle className="flex items-center justify-between">
//           <div className="flex items-center gap-2">
//             <History className="h-5 w-5" />
//             Historique des paris
//           </div>
//           <Badge variant="outline" className="text-xs">
//             {coupons.length} coupon{coupons.length > 1 ? 's' : ''} au total
//           </Badge>
//         </CardTitle>
//       </CardHeader>
//       <CardContent>
//         {coupons.length === 0 ? (
//           <div className="text-center py-8">
//             <History className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
//             <p className="text-muted-foreground">Aucun pari placé pour le moment</p>
//           </div>
//         ) : (
//           <Tabs value={activeTab} onValueChange={setActiveTab}>
//             <TabsList className="grid w-full grid-cols-3">
//               <TabsTrigger value="all" className="flex items-center gap-2">
//                 <History className="h-4 w-4" />
//                 Tous ({coupons.length})
//               </TabsTrigger>
//               <TabsTrigger value="simple" className="flex items-center gap-2">
//                 <Target className="h-4 w-4" />
//                 Simples ({simpleCoupons.length})
//               </TabsTrigger>
//               <TabsTrigger value="combined" className="flex items-center gap-2">
//                 <Layers className="h-4 w-4" />
//                 Combinés ({combinedCoupons.length})
//               </TabsTrigger>
//             </TabsList>
            
//             <TabsContent value={activeTab} className="mt-4">
//               {filteredCoupons.length === 0 ? (
//                 <div className="text-center py-8">
//                   <p className="text-muted-foreground">
//                     Aucun pari {activeTab === 'simple' ? 'simple' : activeTab === 'combined' ? 'combiné' : ''} trouvé
//                   </p>
//                 </div>
//               ) : (
//                 <div className="space-y-4">
//                   {filteredCoupons.map(renderCouponCard)}
//                 </div>
//               )}
//             </TabsContent>
//           </Tabs>
//         )}
        
//         {coupons.length > 0 && (
//           <div className="mt-4 pt-4 border-t">
//             <Button 
//               variant="outline" 
//               size="sm" 
//               onClick={loadBetsHistory}
//               className="w-full"
//             >
//               Actualiser l'historique
//             </Button>
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// }



import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWallet } from '@/contexts/WalletContext';
import { History, TrendingUp, TrendingDown, Clock, Layers } from 'lucide-react';

export function BettingHistory() {
  const { bets, combo_bets } = useWallet();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'won':
        return <Badge className="bg-green-500/20 text-green-600 border-green-500/30">Gagné</Badge>;
      case 'lost':
        return <Badge variant="destructive">Perdu</Badge>;
      default:
        return <Badge variant="secondary">En attente</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'won':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'lost':
        return <TrendingDown className="h-4 w-4 text-destructive" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getBetTypeText = (bet: any) => {
    switch (bet.betType) {
      case '1':
        return bet.homeTeam || 'Équipe domicile';
      case 'X':
        return 'Match nul';
      case '2':
        return bet.awayTeam || 'Équipe extérieure';
      default:
        return 'Inconnu';
    }
  };

  // Combiner et trier tous les paris par date
  const allBets = [
    ...bets.map(bet => ({ ...bet, type: 'simple' })),
    ...(combo_bets || []).map(combo => ({ ...combo, type: 'combo' }))
  ].sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());

  if (allBets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Historique des paris
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Aucun pari placé pour le moment</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderSimpleBet = (bet: any) => (
    <div
      key={`simple-${bet.id}`}
      className="border rounded-lg p-3 bg-secondary/10"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <p className="font-medium text-sm">
            {bet.homeTeam || 'Équipe A'} vs {bet.awayTeam || 'Équipe B'}
          </p>
          <p className="text-xs text-muted-foreground">
            Choix: {getBetTypeText(bet)} (Cote: {bet.odds})
          </p>
        </div>
        <div className="flex items-center gap-2">
          {getStatusIcon(bet.status)}
          {getStatusBadge(bet.status)}
        </div>
      </div>
      
      <div className="flex justify-between items-center text-sm">
        <div className="flex gap-4">
          <span className="text-muted-foreground">
            Mise: {bet.amount?.toLocaleString() || 0} FCFA
          </span>
          <span className="text-muted-foreground">
            Gain potentiel: {Math.round(bet.potentialWin || 0).toLocaleString()} FCFA
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {bet.placedAt?.toLocaleDateString?.('fr-FR') || 'Date inconnue'}
        </span>
      </div>
    </div>
  );

  const renderComboBet = (combo: any) => (
    <div
      key={`combo-${combo.id}`}
      className="border rounded-lg p-3 bg-blue-50/50 dark:bg-blue-950/20"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Layers className="h-4 w-4 text-blue-600" />
            <p className="font-medium text-sm text-blue-700 dark:text-blue-300">
              Paris Combiné ({combo.selections?.length || 0} sélections)
            </p>
          </div>
          <div className="space-y-1">
            {combo.selections?.map((selection: any, index: number) => (
              <p key={index} className="text-xs text-muted-foreground ml-6">
                {selection.homeTeam || 'Équipe A'} vs {selection.awayTeam || 'Équipe B'} - {getBetTypeText(selection)} (Cote: {selection.odds})
              </p>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-1 ml-6">
            Cote totale: {combo.totalOdds?.toFixed(2)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {getStatusIcon(combo.status)}
          {getStatusBadge(combo.status)}
        </div>
      </div>
      
      <div className="flex justify-between items-center text-sm">
        <div className="flex gap-4">
          <span className="text-muted-foreground">
            Mise: {combo.amount?.toLocaleString() || 0} FCFA
          </span>
          <span className="text-muted-foreground">
            Gain potentiel: {Math.round(combo.potentialWin || 0).toLocaleString()} FCFA
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {combo.placedAt?.toLocaleDateString?.('fr-FR') || 'Date inconnue'}
        </span>
      </div>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Historique des paris
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {allBets.map((bet) => 
          bet.type === 'combo' ? renderComboBet(bet) : renderSimpleBet(bet)
        )}
      </CardContent>
    </Card>
  );
}