// import { useState, useEffect } from "react";
// import { useAuth } from "@/contexts/AuthContext";
// import { supabase } from "@/integrations/supabase/client";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Badge } from "@/components/ui/badge";
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { Trophy, TrendingUp, Target, Clock } from "lucide-react";
// import { formatDistanceToNow } from "date-fns";
// import { fr } from "date-fns/locale";
// import { useToast } from "@/hooks/use-toast";
// import Header from "@/components/Header";
// import { WalletProvider } from "@/contexts/WalletContext";

// interface Bet {
//   id: string;
//   prediction: string;
//   amount: number;
//   odds: number;
//   result: string;
//   created_at: string;
//   match: {
//     id: string;
//     home_team: string;
//     away_team: string;
//     status: string;
//     home_score?: number;
//     away_score?: number;
//   };
// }

// export default function Bets() {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const [bets, setBets] = useState<Bet[]>([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     if (user) {
//       fetchBets();
//     }
//   }, [user]);

//   const fetchBets = async () => {
//     if (!user) return;

//     setLoading(true);
//     try {
//       const { data, error } = await supabase
//         .from('bets')
//         .select(`
//           *,
//           matches:match_id (
//             id,
//             home_team,
//             away_team,
//             status,
//             home_score,
//             away_score
//           )
//         `)
//         .eq('user_id', user.id)
//         .order('created_at', { ascending: false });

//       if (error) throw error;
      
//       // Transform data to match our interface
//       const transformedBets = (data || []).map(bet => ({
//         ...bet,
//         match: bet.matches
//       }));
      
//       setBets(transformedBets);
//     } catch (error) {
//       console.error('Error fetching bets:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger vos paris",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const pendingBets = bets.filter(bet => bet.result === 'pending');
//   const settledBets = bets.filter(bet => bet.result !== 'pending');

//   const totalPotentialWinnings = pendingBets.reduce((sum, bet) => sum + (bet.amount * bet.odds), 0);
//   const totalStaked = pendingBets.reduce((sum, bet) => sum + bet.amount, 0);

//   const wonBets = settledBets.filter(bet => bet.result === 'won');
//   const lostBets = settledBets.filter(bet => bet.result === 'lost');
//   const totalWinnings = wonBets.reduce((sum, bet) => sum + (bet.amount * bet.odds), 0);
//   const totalLost = lostBets.reduce((sum, bet) => sum + bet.amount, 0);

//   const getPredictionLabel = (prediction: string) => {
//     switch (prediction) {
//       case 'home':
//         return 'Victoire domicile';
//       case 'away':
//         return 'Victoire extérieur';
//       case 'draw':
//         return 'Match nul';
//       default:
//         return prediction;
//     }
//   };

//   const getResultBadge = (result: string) => {
//     switch (result) {
//       case 'won':
//         return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">✅ Gagné</Badge>;
//       case 'lost':
//         return <Badge variant="destructive">❌ Perdu</Badge>;
//       case 'pending':
//         return <Badge variant="secondary">⏳ En attente</Badge>;
//       default:
//         return <Badge variant="outline">{result}</Badge>;
//     }
//   };

//   const getMatchScore = (match: Bet['match']) => {
//     if (match.status === 'upcoming') {
//       return 'À venir';
//     }
//     if (match.home_score !== null && match.away_score !== null) {
//       return `${match.home_score} - ${match.away_score}`;
//     }
//     return match.status;
//   };

//   if (!user) {
//     return (
//       <div className="min-h-screen flex items-center justify-center">
//         <Card>
//           <CardContent className="p-6">
//             <p className="text-muted-foreground">Vous devez être connecté pour voir vos paris.</p>
//           </CardContent>
//         </Card>
//       </div>
//     );
//   }

//   return (
//     <WalletProvider>
//       <div className="min-h-screen bg-background">
//         <Header />
//         <div className="container mx-auto p-4 space-y-6">
//         <h1 className="text-2xl font-bold flex items-center gap-2">
//           <Trophy className="h-6 w-6" />
//           Mes Paris
//         </h1>

//         {/* Statistics Cards */}
//         <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//           <Card>
//             <CardHeader className="pb-2">
//               <CardTitle className="text-sm font-medium flex items-center gap-2">
//                 <TrendingUp className="h-4 w-4" />
//                 Gains potentiels
//               </CardTitle>
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold text-green-600">
//                 {totalPotentialWinnings.toLocaleString()} FCFA
//               </div>
//               <p className="text-xs text-muted-foreground">
//                 {pendingBets.length} paris en cours
//               </p>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="pb-2">
//               <CardTitle className="text-sm font-medium flex items-center gap-2">
//                 <Target className="h-4 w-4" />
//                 Misé en cours
//               </CardTitle>
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold text-orange-600">
//                 {totalStaked.toLocaleString()} FCFA
//               </div>
//               <p className="text-xs text-muted-foreground">
//                 Total des mises actives
//               </p>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="pb-2">
//               <CardTitle className="text-sm font-medium flex items-center gap-2">
//                 <Trophy className="h-4 w-4" />
//                 Bilan total
//               </CardTitle>
//             </CardHeader>
//             <CardContent>
//               <div className={`text-2xl font-bold ${totalWinnings - totalLost >= 0 ? 'text-green-600' : 'text-red-600'}`}>
//                 {(totalWinnings - totalLost >= 0 ? '+' : '')}{(totalWinnings - totalLost).toLocaleString()} FCFA
//               </div>
//               <p className="text-xs text-muted-foreground">
//                 {wonBets.length}G / {lostBets.length}P
//               </p>
//             </CardContent>
//           </Card>
//         </div>

//         {/* Bets Tabs */}
//         <Tabs defaultValue="pending" className="w-full">
//           <TabsList className="grid w-full grid-cols-2">
//             <TabsTrigger value="pending">
//               <Clock className="h-4 w-4 mr-2" />
//               En cours ({pendingBets.length})
//             </TabsTrigger>
//             <TabsTrigger value="history">
//               <Trophy className="h-4 w-4 mr-2" />
//               Historique ({settledBets.length})
//             </TabsTrigger>
//           </TabsList>

//           <TabsContent value="pending" className="space-y-4">
//             {loading ? (
//               <div className="space-y-3">
//                 {[...Array(3)].map((_, i) => (
//                   <div key={i} className="h-24 bg-muted animate-pulse rounded" />
//                 ))}
//               </div>
//             ) : pendingBets.length === 0 ? (
//               <Card>
//                 <CardContent className="p-8 text-center">
//                   <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
//                   <p className="text-muted-foreground">Aucun pari en cours</p>
//                   <p className="text-sm text-muted-foreground mt-2">
//                     Placez votre premier pari sur un match !
//                   </p>
//                 </CardContent>
//               </Card>
//             ) : (
//               pendingBets.map((bet) => (
//                 <Card key={bet.id} className="hover:shadow-md transition-shadow">
//                   <CardContent className="p-4">
//                     <div className="flex items-start justify-between">
//                       <div className="space-y-2">
//                         <div className="flex items-center gap-2">
//                           <h3 className="font-semibold">
//                             {bet.match.home_team} vs {bet.match.away_team}
//                           </h3>
//                           <Badge variant="outline" className="text-xs">
//                             🏆
//                           </Badge>
//                         </div>
//                         <div className="flex items-center gap-4 text-sm text-muted-foreground">
//                           <span>Prédiction: {getPredictionLabel(bet.prediction)}</span>
//                           <span>Cote: {bet.odds}</span>
//                           <span>Score: {getMatchScore(bet.match)}</span>
//                         </div>
//                         <p className="text-xs text-muted-foreground">
//                           Placé {formatDistanceToNow(new Date(bet.created_at), {
//                             addSuffix: true,
//                             locale: fr
//                           })}
//                         </p>
//                       </div>
//                       <div className="text-right">
//                         {getResultBadge(bet.result)}
//                         <div className="mt-2">
//                           <div className="text-sm text-muted-foreground">Mise</div>
//                           <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
//                         </div>
//                         <div className="mt-1">
//                           <div className="text-sm text-muted-foreground">Gain potentiel</div>
//                           <div className="font-semibold text-green-600">
//                             {(bet.amount * bet.odds).toLocaleString()} FCFA
//                           </div>
//                         </div>
//                       </div>
//                     </div>
//                   </CardContent>
//                 </Card>
//               ))
//             )}
//           </TabsContent>

//           <TabsContent value="history" className="space-y-4">
//             {loading ? (
//               <div className="space-y-3">
//                 {[...Array(3)].map((_, i) => (
//                   <div key={i} className="h-24 bg-muted animate-pulse rounded" />
//                 ))}
//               </div>
//             ) : settledBets.length === 0 ? (
//               <Card>
//                 <CardContent className="p-8 text-center">
//                   <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
//                   <p className="text-muted-foreground">Aucun pari terminé</p>
//                 </CardContent>
//               </Card>
//             ) : (
//               settledBets.map((bet) => (
//                 <Card key={bet.id} className="hover:shadow-md transition-shadow">
//                   <CardContent className="p-4">
//                     <div className="flex items-start justify-between">
//                       <div className="space-y-2">
//                         <div className="flex items-center gap-2">
//                           <h3 className="font-semibold">
//                             {bet.match.home_team} vs {bet.match.away_team}
//                           </h3>
//                           <Badge variant="outline" className="text-xs">
//                             🏆
//                           </Badge>
//                         </div>
//                         <div className="flex items-center gap-4 text-sm text-muted-foreground">
//                           <span>Prédiction: {getPredictionLabel(bet.prediction)}</span>
//                           <span>Cote: {bet.odds}</span>
//                           <span>Score: {getMatchScore(bet.match)}</span>
//                         </div>
//                         <p className="text-xs text-muted-foreground">
//                           Placé {formatDistanceToNow(new Date(bet.created_at), {
//                             addSuffix: true,
//                             locale: fr
//                           })}
//                         </p>
//                       </div>
//                       <div className="text-right">
//                         {getResultBadge(bet.result)}
//                         <div className="mt-2">
//                           <div className="text-sm text-muted-foreground">Mise</div>
//                           <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
//                         </div>
//                         {bet.result === 'won' && (
//                           <div className="mt-1">
//                             <div className="text-sm text-muted-foreground">Gain</div>
//                             <div className="font-semibold text-green-600">
//                               +{(bet.amount * bet.odds).toLocaleString()} FCFA
//                             </div>
//                           </div>
//                         )}
//                       </div>
//                     </div>
//                   </CardContent>
//                 </Card>
//               ))
//             )}
//           </TabsContent>
//         </Tabs>
//         </div>
//       </div>
//     </WalletProvider>
//   );
// }



import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, TrendingUp, Target, Clock, Layers } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { WalletProvider } from "@/contexts/WalletContext";

interface ComboBet {
  id: string;
  amount: number;
  total_odds: number;
  potential_win: number;
  status: string;
  created_at: string;
  combo_bet_lines: Array<{
    id: string;
    prediction: string;
    odds: number;
    matches: {
      id: string;
      home_team: string;
      away_team: string;
      status: string;
      home_score?: number;
      away_score?: number;
    };
  }>;
}

export default function Bets() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [comboBets, setComboBets] = useState<ComboBet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchComboBets();
    }
  }, [user]);

  const fetchComboBets = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('combo_bets')
        .select(`
          *,
          combo_bet_lines (
            id,
            prediction,
            odds,
            matches:match_id (
              id,
              home_team,
              away_team,
              status,
              home_score,
              away_score
            )
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setComboBets(data || []);
    } catch (error) {
      console.error('Error fetching combo bets:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger vos paris combinés",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const pendingBets = comboBets.filter(bet => bet.status === 'pending');
  const wonBets = comboBets.filter(bet => bet.status === 'won');
  const lostBets = comboBets.filter(bet => bet.status === 'lost');
  const settledBets = comboBets.filter(bet => bet.status !== 'pending');

  // Calculs économiques
  const totalPotentialWinnings = pendingBets.reduce((sum, bet) => sum + (bet.potential_win || bet.amount * bet.total_odds), 0);
  const totalStaked = pendingBets.reduce((sum, bet) => sum + bet.amount, 0);
  const totalWinnings = wonBets.reduce((sum, bet) => sum + (bet.potential_win || bet.amount * bet.total_odds), 0);
  const totalLost = lostBets.reduce((sum, bet) => sum + bet.amount, 0);
  const netProfit = totalWinnings - totalLost;

  // Statistiques globales
  const totalBetsAmount = comboBets.reduce((sum, bet) => sum + bet.amount, 0);
  const winRate = comboBets.length > 0 ? ((wonBets.length / (wonBets.length + lostBets.length)) * 100) || 0 : 0;

  const getPredictionLabel = (prediction: string) => {
    switch (prediction) {
      case '1':
        return 'Victoire domicile';
      case '2':
        return 'Victoire extérieur';
      case 'X':
        return 'Match nul';
      default:
        return prediction;
    }
  };

  const getResultBadge = (result: string) => {
    switch (result) {
      case 'won':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">✅ Gagné</Badge>;
      case 'lost':
        return <Badge variant="destructive">❌ Perdu</Badge>;
      case 'pending':
        return <Badge variant="secondary">⏳ En attente</Badge>;
      default:
        return <Badge variant="outline">{result}</Badge>;
    }
  };

  const getMatchScore = (match: ComboBet['combo_bet_lines'][0]['matches']) => {
    if (match.status === 'upcoming') {
      return 'À venir';
    }
    if (match.home_score !== null && match.away_score !== null) {
      return `${match.home_score} - ${match.away_score}`;
    }
    return match.status;
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Vous devez être connecté pour voir vos paris.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <WalletProvider>
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto p-4 space-y-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Layers className="h-6 w-6" />
            Mes Paris Combinés
          </h1>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Gains potentiels
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {totalPotentialWinnings.toLocaleString()} FCFA
                </div>
                <p className="text-xs text-muted-foreground">
                  {pendingBets.length} paris en cours
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Misé en cours
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {totalStaked.toLocaleString()} FCFA
                </div>
                <p className="text-xs text-muted-foreground">
                  Total des mises actives
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Trophy className="h-4 w-4" />
                  Bénéfice Net
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {(netProfit >= 0 ? '+' : '')}{netProfit.toLocaleString()} FCFA
                </div>
                <p className="text-xs text-muted-foreground">
                  {wonBets.length}G / {lostBets.length}P
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Layers className="h-4 w-4" />
                  Statistiques
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {winRate.toFixed(1)}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Taux de réussite • {comboBets.length} paris
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Summary Card */}
          <Card className="bg-gradient-to-r from-blue-50 to-purple-50">
            <CardContent className="p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-sm text-muted-foreground">Total Misé</div>
                  <div className="text-lg font-bold">{totalBetsAmount.toLocaleString()} FCFA</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Total Gagné</div>
                  <div className="text-lg font-bold text-green-600">{totalWinnings.toLocaleString()} FCFA</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Total Perdu</div>
                  <div className="text-lg font-bold text-red-600">{totalLost.toLocaleString()} FCFA</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">ROI</div>
                  <div className={`text-lg font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {totalBetsAmount > 0 ? ((netProfit / totalBetsAmount) * 100).toFixed(1) : '0.0'}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bets Tabs */}
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending">
                <Clock className="h-4 w-4 mr-2" />
                En cours ({pendingBets.length})
              </TabsTrigger>
              <TabsTrigger value="won">
                <Trophy className="h-4 w-4 mr-2" />
                Gagnés ({wonBets.length})
              </TabsTrigger>
              <TabsTrigger value="lost">
                <Target className="h-4 w-4 mr-2" />
                Perdus ({lostBets.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pending" className="space-y-4">
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-32 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : pendingBets.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">Aucun pari combiné en cours</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      Placez votre premier pari combiné !
                    </p>
                  </CardContent>
                </Card>
              ) : (
                pendingBets.map((bet) => (
                  <Card key={bet.id} className="hover:shadow-md transition-shadow border-l-4 border-l-orange-400">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Layers className="h-5 w-5 text-orange-600" />
                          <span className="font-semibold">Pari Combiné #{bet.id.slice(-6)}</span>
                          {getResultBadge(bet.status)}
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Mise</div>
                          <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
                          <div className="text-sm text-muted-foreground mt-1">Cote totale: {bet.total_odds.toFixed(2)}</div>
                          <div className="font-semibold text-green-600">
                            Gain: {(bet.potential_win || bet.amount * bet.total_odds).toLocaleString()} FCFA
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        {bet.combo_bet_lines.map((line, index) => (
                          <div key={line.id} className="bg-gray-50 p-3 rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium text-sm">
                                  {line.matches.home_team} vs {line.matches.away_team}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {getPredictionLabel(line.prediction)} • Cote: {line.odds} • {getMatchScore(line.matches)}
                                </div>
                              </div>
                              <Badge variant="outline" className="text-xs">
                                Match {index + 1}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <p className="text-xs text-muted-foreground mt-3">
                        Placé {formatDistanceToNow(new Date(bet.created_at), {
                          addSuffix: true,
                          locale: fr
                        })}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="won" className="space-y-4">
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-32 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : wonBets.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">Aucun pari combiné gagné</p>
                  </CardContent>
                </Card>
              ) : (
                wonBets.map((bet) => (
                  <Card key={bet.id} className="hover:shadow-md transition-shadow border-l-4 border-l-green-400">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Layers className="h-5 w-5 text-green-600" />
                          <span className="font-semibold">Pari Combiné #{bet.id.slice(-6)}</span>
                          {getResultBadge(bet.status)}
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Mise</div>
                          <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
                          <div className="text-sm text-muted-foreground mt-1">Cote totale: {bet.total_odds.toFixed(2)}</div>
                          <div className="font-semibold text-green-600">
                            +{(bet.potential_win || bet.amount * bet.total_odds).toLocaleString()} FCFA
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        {bet.combo_bet_lines.map((line, index) => (
                          <div key={line.id} className="bg-green-50 p-3 rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium text-sm">
                                  {line.matches.home_team} vs {line.matches.away_team}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {getPredictionLabel(line.prediction)} • Cote: {line.odds} • {getMatchScore(line.matches)}
                                </div>
                              </div>
                              <Badge variant="outline" className="text-xs bg-green-100">
                                ✅ Match {index + 1}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <p className="text-xs text-muted-foreground mt-3">
                        Placé {formatDistanceToNow(new Date(bet.created_at), {
                          addSuffix: true,
                          locale: fr
                        })}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="lost" className="space-y-4">
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-32 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : lostBets.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <p className="text-muted-foreground">Aucun pari combiné perdu</p>
                  </CardContent>
                </Card>
              ) : (
                lostBets.map((bet) => (
                  <Card key={bet.id} className="hover:shadow-md transition-shadow border-l-4 border-l-red-400">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Layers className="h-5 w-5 text-red-600" />
                          <span className="font-semibold">Pari Combiné #{bet.id.slice(-6)}</span>
                          {getResultBadge(bet.status)}
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-muted-foreground">Mise</div>
                          <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
                          <div className="text-sm text-muted-foreground mt-1">Cote totale: {bet.total_odds.toFixed(2)}</div>
                          <div className="font-semibold text-red-600">
                            -{bet.amount.toLocaleString()} FCFA
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        {bet.combo_bet_lines.map((line, index) => (
                          <div key={line.id} className="bg-red-50 p-3 rounded-lg">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium text-sm">
                                  {line.matches.home_team} vs {line.matches.away_team}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  {getPredictionLabel(line.prediction)} • Cote: {line.odds} • {getMatchScore(line.matches)}
                                </div>
                              </div>
                              <Badge variant="outline" className="text-xs bg-red-100">
                                ❌ Match {index + 1}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <p className="text-xs text-muted-foreground mt-3">
                        Placé {formatDistanceToNow(new Date(bet.created_at), {
                          addSuffix: true,
                          locale: fr
                        })}
                      </p>
                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </WalletProvider>
  );
}