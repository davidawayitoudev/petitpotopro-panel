// import React, { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Button } from '@/components/ui/button';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Badge } from '@/components/ui/badge';
// import { Input } from '@/components/ui/input';
// import { TrendingUp, Filter } from 'lucide-react';
// import { formatTogoLocalDate } from '@/lib/dateUtils';

// interface AdminBetsProps {
//   onStatsUpdate: () => void;
// }

// export const AdminBets: React.FC<AdminBetsProps> = ({ onStatsUpdate }) => {
//   const { toast } = useToast();
//   const [bets, setBets] = useState<any[]>([]);
//   const [matches, setMatches] = useState<any[]>([]);
//   const [users, setUsers] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [filter, setFilter] = useState({
//     result: 'all',
//     match_id: 'all',
//     user_id: 'all'
//   });

//   useEffect(() => {
//     loadData();
//   }, []);

//   const loadData = async () => {
//     try {
//       setLoading(true);
//       const [betsResult, matchesResult, usersResult] = await Promise.all([
//         supabase.from('bets').select('*, matches(home_team, away_team)').order('created_at', { ascending: false }),
//         supabase.from('matches').select('id, home_team, away_team').order('start_time', { ascending: false }),
//         supabase.from('user_profiles').select('user_id, phone')
//       ]);

//       if (betsResult.error) throw betsResult.error;
//       if (matchesResult.error) throw matchesResult.error;
//       if (usersResult.error) throw usersResult.error;

//       setBets(betsResult.data || []);
//       setMatches(matchesResult.data || []);
//       setUsers(usersResult.data || []);
//     } catch (error) {
//       console.error('Error loading bets data:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données des paris",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const updateBetResult = async (betId: string, result: string) => {
//     try {
//       const bet = bets.find(b => b.id === betId);
//       if (!bet) return;

//       const { error } = await supabase
//         .from('bets')
//         .update({ result })
//         .eq('id', betId);
      
//       if (error) throw error;

//       // If bet won, process payout
//       if (result === 'won') {
//         const payout = bet.amount * bet.odds;
        
//         // Get current wallet balance
//         const { data: wallet, error: walletError } = await supabase
//           .from('wallets')
//           .select('balance')
//           .eq('id', bet.user_id)
//           .single();

//         if (walletError) throw walletError;

//         // Update wallet balance
//         const { error: updateError } = await supabase
//           .from('wallets')
//           .update({ balance: wallet.balance + payout })
//           .eq('id', bet.user_id);

//         if (updateError) throw updateError;

//         // Record transaction
//         const { error: transactionError } = await supabase.from('transactions').insert([{
//           user_id: bet.user_id,
//           amount: payout,
//           type: 'bet_win',
//           match_id: bet.match_id
//         }]);

//         if (transactionError) throw transactionError;

//         toast({ 
//           title: "Succès", 
//           description: `Pari marqué comme gagné. Paiement de ${payout} FCFA effectué.` 
//         });
//       } else {
//         toast({ title: "Succès", description: "Résultat du pari mis à jour" });
//       }

//       await supabase.rpc('log_admin_action', {
//         action_text: 'Mis à jour le résultat d\'un pari',
//         details_json: { bet_id: betId, result }
//       });

//       await loadData();
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error updating bet result:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de mettre à jour le résultat du pari",
//         variant: "destructive"
//       });
//     }
//   };

//   const getUserPhone = (userId: string) => {
//     const user = users.find(u => u.user_id === userId);
//     return user?.phone || 'N/A';
//   };

//   const getMatchDisplay = (matchId: string) => {
//     const match = matches.find(m => m.id === matchId);
//     return match ? `${match.home_team} vs ${match.away_team}` : 'N/A';
//   };

//   const getBetResultBadgeVariant = (result: string) => {
//     switch (result) {
//       case 'won': return 'default';
//       case 'lost': return 'destructive';
//       case 'pending': return 'secondary';
//       default: return 'outline';
//     }
//   };

//   const getBetResultText = (result: string) => {
//     switch (result) {
//       case 'won': return 'Gagné';
//       case 'lost': return 'Perdu';
//       case 'pending': return 'En attente';
//       default: return result;
//     }
//   };

//   const filteredBets = bets.filter(bet => {
//     if (filter.result !== 'all' && bet.result !== filter.result) return false;
//     if (filter.match_id !== 'all' && bet.match_id !== filter.match_id) return false;
//     if (filter.user_id !== 'all' && bet.user_id !== filter.user_id) return false;
//     return true;
//   });

//   if (loading) {
//     return <div className="p-6 text-center">Chargement des paris...</div>;
//   }

//   return (
//     <div className="space-y-6">
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center justify-between">
//             <div className="flex items-center space-x-2">
//               <TrendingUp className="h-5 w-5" />
//               <span>Gestion des Paris</span>
//             </div>
//             <div className="flex items-center space-x-2">
//               <Filter className="h-4 w-4" />
//               <span className="text-sm">Filtres:</span>
//               <Select
//                 value={filter.result}
//                 onValueChange={(value) => setFilter(prev => ({ ...prev, result: value }))}
//               >
//                 <SelectTrigger className="w-32">
//                   <SelectValue />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="all">Tous</SelectItem>
//                   <SelectItem value="pending">En attente</SelectItem>
//                   <SelectItem value="won">Gagnés</SelectItem>
//                   <SelectItem value="lost">Perdus</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <Table>
//             <TableHeader>
//               <TableRow>
//                 <TableHead>Utilisateur</TableHead>
//                 <TableHead>Match</TableHead>
//                 <TableHead>Prédiction</TableHead>
//                 <TableHead>Mise</TableHead>
//                 <TableHead>Cote</TableHead>
//                 <TableHead>Gain Potentiel</TableHead>
//                 <TableHead>Résultat</TableHead>
//                 <TableHead>Date</TableHead>
//                 <TableHead>Actions</TableHead>
//               </TableRow>
//             </TableHeader>
//             <TableBody>
//               {filteredBets.map((bet) => (
//                 <TableRow key={bet.id}>
//                   <TableCell>
//                     <div className="flex flex-col">
//                       <span>{getUserPhone(bet.user_id)}</span>
//                       <span className="text-sm text-muted-foreground">
//                         {bet.user_id.slice(0, 8)}...
//                       </span>
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <span className="text-sm">
//                       {bet.matches ? `${bet.matches.home_team} vs ${bet.matches.away_team}` : getMatchDisplay(bet.match_id)}
//                     </span>
//                   </TableCell>
//                   <TableCell>
//                     <Badge variant="outline">
//                       {bet.prediction === 'home' ? 'Domicile' : 
//                        bet.prediction === 'away' ? 'Extérieur' : 
//                        bet.prediction === 'draw' ? 'Match Nul' : bet.prediction}
//                     </Badge>
//                   </TableCell>
//                   <TableCell>{bet.amount} FCFA</TableCell>
//                   <TableCell>{bet.odds}</TableCell>
//                   <TableCell>
//                     <span className="font-medium text-green-600">
//                       {(bet.amount * bet.odds).toFixed(0)} FCFA
//                     </span>
//                   </TableCell>
//                   <TableCell>
//                     <Badge variant={getBetResultBadgeVariant(bet.result)}>
//                       {getBetResultText(bet.result)}
//                     </Badge>
//                   </TableCell>
//                   <TableCell>
//                     {formatTogoLocalDate(bet.created_at)}
//                   </TableCell>
//                   <TableCell>
//                     {bet.result === 'pending' && (
//                       <div className="flex space-x-1">
//                         <Button
//                           size="sm"
//                           variant="default"
//                           onClick={() => updateBetResult(bet.id, 'won')}
//                         >
//                           Gagné
//                         </Button>
//                         <Button
//                           size="sm"
//                           variant="destructive"
//                           onClick={() => updateBetResult(bet.id, 'lost')}
//                         >
//                           Perdu
//                         </Button>
//                       </div>
//                     )}
//                   </TableCell>
//                 </TableRow>
//               ))}
//             </TableBody>
//           </Table>
          
//           {filteredBets.length === 0 && (
//             <div className="text-center py-8 text-muted-foreground">
//               Aucun pari trouvé avec les filtres actuels
//             </div>
//           )}
//         </CardContent>
//       </Card>
//     </div>
//   );
// };



// import React, { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { useRealtimeBetValidation } from '@/hooks/useRealtimeBetValidation';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Button } from '@/components/ui/button';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Badge } from '@/components/ui/badge';
// import { TrendingUp, Filter, CheckCircle, AlertCircle, Trophy, XCircle } from 'lucide-react';
// import { formatTogoLocalDate } from '@/lib/dateUtils';

// interface AdminBetsProps {
//   onStatsUpdate: () => void;
// }

// export const AdminBets: React.FC<AdminBetsProps> = ({ onStatsUpdate }) => {
//   const { toast } = useToast();
//   const [bets, setBets] = useState<any[]>([]);
//   const [comboBets, setComboBets] = useState<any[]>([]);
//   const [matches, setMatches] = useState<any[]>([]);
//   const [users, setUsers] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [filter, setFilter] = useState({
//     result: 'all',
//     match_id: 'all',
//     user_id: 'all',
//   });

//   // Hook de validation automatique
//   const { manualValidateMatch, isProcessing } = useRealtimeBetValidation(
//     (results) => {
//       console.log('Paris validés automatiquement:', results);
//       loadData();
//       onStatsUpdate();
//     }
//   );

//   useEffect(() => {
//     loadData();
//   }, []);

//   // Chargement des données avec paris simple + combiné
//   const loadData = async () => {
//     try {
//       setLoading(true);

//       const [betsResult, comboBetsResult, matchesResult, usersResult] = await Promise.all([
//         supabase
//           .from('bets')
//           .select('*, matches(home_team, away_team)')
//           .order('created_at', { ascending: false }),
//         supabase
//           .from('combo_bets')
//           .select(`
//             *,
//             combo_bet_lines(
//               *,
//               matches!inner(home_team, away_team)
//             )
//           `)
//           .order('created_at', { ascending: false }),
//         supabase
//           .from('matches')
//           .select('id, home_team, away_team, status, home_score, away_score')
//           .order('start_time', { ascending: false }),
//         supabase
//           .from('user_profiles')
//           .select('user_id, phone'),
//       ]);

//       if (betsResult.error) throw betsResult.error;
//       if (comboBetsResult.error) throw comboBetsResult.error;
//       if (matchesResult.error) throw matchesResult.error;
//       if (usersResult.error) throw usersResult.error;

//       setBets(betsResult.data || []);
//       setComboBets(comboBetsResult.data || []);
//       setMatches(matchesResult.data || []);
//       setUsers(usersResult.data || []);
//     } catch (error) {
//       console.error('Error loading bets data:', error);
//       toast({
//         title: 'Erreur',
//         description: 'Impossible de charger les données des paris',
//         variant: 'destructive',
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Validation manuelle d'un pari simple
//   const updateBetResult = async (betId: string, result: string) => {
//     try {
//       const bet = bets.find(b => b.id === betId);
//       if (!bet) return;

//       if (bet.result !== 'pending') {
//         toast({ title: 'Erreur', description: 'Ce pari a déjà été validé', variant: 'destructive' });
//         return;
//       }

//       let payout = 0;
//       if (result === 'won') {
//         payout = bet.amount * bet.odds;

//         // Met à jour le portefeuille et les transactions
//         const { data: wallet, error: walletError } = await supabase
//           .from('wallets')
//           .select('balance')
//           .eq('id', bet.user_id)
//           .single();
//         if (walletError) throw walletError;

//         const { error: updateError } = await supabase
//           .from('wallets')
//           .update({ balance: wallet.balance + payout })
//           .eq('id', bet.user_id);
//         if (updateError) throw updateError;

//         const { error: transactionError } = await supabase
//           .from('transactions')
//           .insert([
//             {
//               user_id: bet.user_id,
//               amount: payout,
//               type: 'bet_win',
//               match_id: bet.match_id,
//               description: 'Gain manuel - Pari gagné',
//             },
//           ]);
//         if (transactionError) throw transactionError;
//       }

//       const { error } = await supabase
//         .from('bets')
//         .update({
//           result,
//           validated_at: new Date().toISOString(),
//           auto_validated: false,
//         })
//         .eq('id', betId)
//         .eq('result', 'pending');
//       if (error) throw error;

//       await supabase.rpc('log_admin_action', {
//         action_text: "Validation manuelle d'un pari",
//         details_json: { bet_id: betId, result, payout: result === 'won' ? payout : 0, auto_validated: false },
//       });

//       toast({
//         title: 'Succès',
//         description: result === 'won' ? `Pari marqué comme gagné. Paiement de ${payout.toFixed(0)} FCFA effectué.` : 'Pari marqué comme perdu',
//       });

//       await loadData();
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error updating bet result:', error);
//       toast({
//         title: 'Erreur',
//         description: 'Impossible de mettre à jour le résultat du pari',
//         variant: 'destructive',
//       });
//     }
//   };

//   // Validation manuelle d'un pari combiné
//   const updateComboBetResult = async (comboBetId: string, result: string) => {
//     try {
//       const comboBet = comboBets.find(cb => cb.id === comboBetId);
//       if (!comboBet) return;

//       if (comboBet.result !== 'pending') {
//         toast({ title: 'Erreur', description: 'Ce pari combiné a déjà été validé', variant: 'destructive' });
//         return;
//       }

//       let payout = 0;
//       if (result === 'won') {
//         payout = comboBet.amount * comboBet.total_odds;

//         // Met à jour le portefeuille et les transactions
//         const { data: wallet, error: walletError } = await supabase
//           .from('wallets')
//           .select('balance')
//           .eq('id', comboBet.user_id)
//           .single();
//         if (walletError) throw walletError;

//         const { error: updateError } = await supabase
//           .from('wallets')
//           .update({ balance: wallet.balance + payout })
//           .eq('id', comboBet.user_id);
//         if (updateError) throw updateError;

//         const { error: transactionError } = await supabase
//           .from('transactions')
//           .insert([
//             {
//               user_id: comboBet.user_id,
//               amount: payout,
//               type: 'bet_win',
//               description: 'Gain manuel - Pari combiné gagné',
//             },
//           ]);
//         if (transactionError) throw transactionError;
//       }

//       // Attention : cast en any possible si types posent problème TS (cf. discussion précédente)
//       const { error } = await supabase.from("combo_bets").update({result,validated_at: new Date().toISOString(),
//           auto_validated: false, }).eq("id", comboBetId).eq("status", "pending");
//       // const { error } = await supabase
//       //   .from('combo_bets')
//       //   .update({
//       //     result,
//       //     validated_at: new Date().toISOString(),
//       //     auto_validated: false,
//       //   })
//       //   .eq('id', comboBetId)
//       //   .eq('result', 'pending');
//       if (error) throw error;

//       await supabase.rpc('log_admin_action', {
//         action_text: "Validation manuelle d'un pari combiné",
//         details_json: { combo_bet_id: comboBetId, result, payout, auto_validated: false },
//       });

//       toast({
//         title: 'Succès',
//         description: result === 'won'
//           ? `Pari combiné marqué comme gagné. Paiement de ${payout.toFixed(0)} FCFA effectué.`
//           : 'Pari combiné marqué comme perdu',
//       });

//       await loadData();
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error updating combo bet result:', error);
//       toast({
//         title: 'Erreur',
//         description: "Impossible de mettre à jour le résultat du pari combiné",
//         variant: 'destructive',
//       });
//     }
//   };

//   // Validation manuelle d'un match complet
//   const handleManualMatchValidation = async (matchId: string) => {
//     try {
//       await manualValidateMatch(matchId);
//       toast({
//         title: "Validation en cours",
//         description: "Validation manuelle des paris du match démarrée...",
//       });
//     } catch (error) {
//       console.error('Error in manual match validation:', error);
//     }
//   };

//   const getUserPhone = (userId: string) => {
//     const user = users.find(u => u.user_id === userId);
//     return user?.phone || 'N/A';
//   };

//   // Combiner tous les paris (simples et combinés) avec type
//   const getAllBets = () => {
//     const simpleBets = bets.map(bet => ({ ...bet, type: 'simple', status: bet.result }));
//     const combinedBets = comboBets.map(bet => ({ ...bet, type: 'combo', result: bet.status }));
    
//     return [...simpleBets, ...combinedBets]
//       .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
//   };

//   const getMatchesWithPendingBets = () => {
//     const matchesWithBets = new Map();
    
//     bets.filter(bet => bet.result === 'pending').forEach(bet => {
//       const matchId = bet.match_id;
//       if (!matchesWithBets.has(matchId)) {
//         const match = matches.find(m => m.id === matchId);
//         matchesWithBets.set(matchId, {
//           match,
//           bets: [],
//           isProcessing: isProcessing(matchId)
//         });
//       }
//       matchesWithBets.get(matchId).bets.push(bet);
//     });
    
//     return Array.from(matchesWithBets.entries());
//   };

//   const getMatchDisplay = (matchId: string) => {
//     const match = matches.find(m => m.id === matchId);
//     return match ? `${match.home_team} vs ${match.away_team}` : 'N/A';
//   };

//   const getBetResultBadgeVariant = (result: string) => {
//     switch (result) {
//       case 'won': return 'default';
//       case 'lost': return 'destructive';
//       case 'pending': return 'secondary';
//       default: return 'outline';
//     }
//   };

//   const getBetResultText = (result: string) => {
//     switch (result) {
//       case 'won': return 'Gagné';
//       case 'lost': return 'Perdu';
//       case 'pending': return 'En attente';
//       default: return result;
//     }
//   };

//   // Fusionner et filtrer les paris simples et combinés
//   const combinedBets = [
//     ...bets.map(bet => ({ ...bet, betType: 'simple' })),
//     ...comboBets.map(combo => ({ ...combo, betType: 'combo' })),
//   ];

//   const filteredBets = combinedBets.filter(bet => {
//     if (filter.result !== 'all' && bet.result !== filter.result) return false;
//     if (filter.user_id !== 'all' && bet.user_id !== filter.user_id) return false;

//     if (filter.match_id !== 'all') {
//       if (bet.betType === 'simple' && bet.match_id !== filter.match_id) return false;

//       if (bet.betType === 'combo') {
//         // Vérifie si au moins une sélection fait référence au match filtré
//         if (!bet.combo_bet_lines?.some((line: any) => line.match_id === filter.match_id)) return false;
//       }
//     }
//     return true;
//   });

//   if (loading) {
//     return <div className="p-6 text-center">Chargement des paris...</div>;
//   }

//   return (
//     <div className="space-y-6">
//       {/* Section validation automatique par match (à compléter si besoin) */}
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center space-x-2">
//             <CheckCircle className="h-5 w-5 text-green-600" />
//             <span>Validation Automatique par Match</span>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <CardContent>
//           <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
//             {getMatchesWithPendingBets().map(([matchId, data]) => (
//               <div key={matchId} className="border rounded-lg p-4 space-y-3">
//                 <div className="font-medium text-sm">
//                   {data.match ? `${data.match.home_team} vs ${data.match.away_team}` : 'Match inconnu'}
//                 </div>
//                 <div className="text-sm text-muted-foreground">
//                   {data.bets.length} pari(s) en attente
//                 </div>
//                 <div className="text-xs text-muted-foreground">
//                   Statut: {data.match?.status || 'Inconnu'}
//                   {data.match?.status === 'finished' && data.match.home_score !== null && data.match.away_score !== null && (
//                     <span className="ml-2 font-medium">
//                       ({data.match.home_score} - {data.match.away_score})
//                     </span>
//                   )}
//                 </div>
//                 <Button
//                   size="sm"
//                   onClick={() => handleManualMatchValidation(matchId)}
//                   disabled={data.isProcessing || data.match?.status !== 'finished'}
//                   className="w-full"
//                   variant={data.match?.status === 'finished' ? 'default' : 'secondary'}
//                 >
//                   {data.isProcessing ? (
//                     <>
//                       <AlertCircle className="h-4 w-4 mr-2 animate-spin" />
//                       Validation...
//                     </>
//                   ) : data.match?.status === 'finished' ? (
//                     <>
//                       <CheckCircle className="h-4 w-4 mr-2" />
//                       Valider automatiquement
//                     </>
//                   ) : (
//                     'Match non terminé'
//                   )}
//                 </Button>
//               </div>
//             ))}
//           </div>
//           {getMatchesWithPendingBets().length === 0 && (
//             <div className="text-center py-4 text-muted-foreground">
//               Aucun match avec des paris en attente
//             </div>
//           )}
//         </CardContent>
//         </CardContent>
//       </Card>

//       {/* Gestion des paris */}
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center justify-between">
//             <div className="flex items-center space-x-2">
//               <TrendingUp className="h-5 w-5" />
//               <span>Gestion des Paris</span>
//             </div>
//             <div className="flex items-center space-x-2">
//               <Filter className="h-4 w-4" />
//               <span className="text-sm">Filtres:</span>
//               <Select
//                 value={filter.result}
//                 onValueChange={value => setFilter(prev => ({ ...prev, result: value }))}
//               >
//                 <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="all">Tous</SelectItem>
//                   <SelectItem value="pending">En attente</SelectItem>
//                   <SelectItem value="won">Gagnés</SelectItem>
//                   <SelectItem value="lost">Perdus</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <Table>
//             <TableHeader>
//               <TableRow>
//                 <TableHead>Utilisateur</TableHead>
//                 <TableHead>Match</TableHead>
//                 <TableHead>Prédiction</TableHead>
//                 <TableHead>Mise</TableHead>
//                 <TableHead>Cote</TableHead>
//                 <TableHead>Gain Potentiel</TableHead>
//                 <TableHead>Résultat</TableHead>
//                 <TableHead>Date</TableHead>
//                 <TableHead>Type Validation</TableHead>
//                 <TableHead>Actions</TableHead>
//               </TableRow>
//             </TableHeader>
//             <TableBody>
//               {filteredBets.map(bet => {
//                 if (bet.betType === 'simple') {
//                   return (
//                     <TableRow key={`simple-${bet.id}`}>
//                       <TableCell>
//                         <div className="flex flex-col">
//                           <span>{getUserPhone(bet.user_id)}</span>
//                           <span className="text-sm text-muted-foreground">{bet.user_id.slice(0, 8)}...</span>
//                         </div>
//                       </TableCell>
//                       <TableCell>
//                         <span className="text-sm">
//                           {bet.matches ? `${bet.matches.home_team} vs ${bet.matches.away_team}` : getMatchDisplay(bet.match_id)}
//                         </span>
//                       </TableCell>
//                       <TableCell>
//                         <Badge variant="outline">
//                           {bet.prediction === 'home' ? 'Domicile' :
//                            bet.prediction === 'away' ? 'Extérieur' :
//                            bet.prediction === 'draw' ? 'Match Nul' :
//                            bet.prediction}
//                         </Badge>
//                       </TableCell>
//                       <TableCell>{bet.amount} FCFA</TableCell>
//                       <TableCell>{bet.odds}</TableCell>
//                       <TableCell>
//                         <span className="font-medium text-green-600">
//                           {(bet.amount * bet.odds).toFixed(0)} FCFA
//                         </span>
//                       </TableCell>
//                       <TableCell>
//                         <Badge variant={getBetResultBadgeVariant(bet.result)}>
//                           {getBetResultText(bet.result)}
//                         </Badge>
//                       </TableCell>
//                       <TableCell>{formatTogoLocalDate(bet.created_at)}</TableCell>
//                       <TableCell>
//                         {bet.result !== 'pending' && (
//                           <Badge variant={bet.auto_validated ? 'default' : 'secondary'} className="text-xs">
//                             {bet.auto_validated ? 'Auto' : 'Manuel'}
//                           </Badge>
//                         )}
//                       </TableCell>
//                       <TableCell>
//                         {bet.result === 'pending' && (
//                           <div className="flex space-x-1">
//                             <Button size="sm" variant="default" onClick={() => updateBetResult(bet.id, 'won')} className="flex items-center space-x-1">
//                               <Trophy className="h-3 w-3" /><span>Gagné</span>
//                             </Button>
//                             <Button size="sm" variant="destructive" onClick={() => updateBetResult(bet.id, 'lost')} className="flex items-center space-x-1">
//                               <XCircle className="h-3 w-3" /><span>Perdu</span>
//                             </Button>
//                           </div>
//                         )}
//                       </TableCell>
//                     </TableRow>
//                   );
//                 }
//                 if (bet.betType === 'combo') {
//                   return (
//                     <TableRow key={`combo-${bet.id}`}>
//                       <TableCell>
//                         <div className="flex flex-col">
//                           <span>{getUserPhone(bet.user_id)}</span>
//                           <span className="text-sm text-muted-foreground">{bet.user_id.slice(0, 8)}...</span>
//                         </div>
//                       </TableCell>
//                       <TableCell>
//                         <div className="space-y-1 max-h-32 overflow-y-auto">
//                           {bet.combo_bet_lines?.map((line: any, idx: number) => (
//                             <div key={idx} className="text-sm">
//                               {line.matches?.home_team} vs {line.matches?.away_team} -{' '}
//                               {line.prediction === '1'
//                                 ? 'Domicile'
//                                 : line.prediction === '2'
//                                 ? 'Extérieur'
//                                 : 'Match Nul'}
//                             </div>
//                           ))}
//                         </div>
//                       </TableCell>
//                       <TableCell>
//                         <Badge variant="outline">Pari Combiné</Badge>
//                       </TableCell>
//                       <TableCell>{bet.amount} FCFA</TableCell>
//                       <TableCell>{bet.total_odds?.toFixed(2)}</TableCell>
//                       <TableCell>
//                         <span className="font-medium text-green-600">
//                           {(bet.potential_win || (bet.amount * bet.total_odds)).toFixed(0)} FCFA
//                         </span>
//                       </TableCell>
//                       <TableCell>
//                         <Badge variant={getBetResultBadgeVariant(bet.result)}>
//                           {getBetResultText(bet.result)}
//                         </Badge>
//                       </TableCell>
//                       <TableCell>{formatTogoLocalDate(bet.created_at)}</TableCell>
//                       <TableCell>
//                         {bet.result !== 'pending' && (
//                           <Badge variant={bet.auto_validated ? 'default' : 'secondary'} className="text-xs">
//                             {bet.auto_validated ? 'Auto' : 'Manuel'}
//                           </Badge>
//                         )}
//                       </TableCell>
//                       <TableCell>
//                         {bet.result === 'pending' && (
//                           <div className="flex space-x-1">
//                             <Button size="sm" variant="default" onClick={() => updateComboBetResult(bet.id, 'won')} className="flex items-center space-x-1">
//                               <Trophy className="h-3 w-3" /><span>Gagné</span>
//                             </Button>
//                             <Button size="sm" variant="destructive" onClick={() => updateComboBetResult(bet.id, 'lost')} className="flex items-center space-x-1">
//                               <XCircle className="h-3 w-3" /><span>Perdu</span>
//                             </Button>
//                           </div>
//                         )}
//                       </TableCell>
//                     </TableRow>
//                   );
//                 }
//                 return null;
//               })}
//             </TableBody>
//           </Table>

//           {filteredBets.length === 0 && (
//             <div className="text-center py-8 text-muted-foreground">Aucun pari trouvé avec les filtres actuels</div>
//           )}
//         </CardContent>
//       </Card>
//     </div>
//   );
// };



// import React, { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Button } from '@/components/ui/button';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Badge } from '@/components/ui/badge';
// import { TrendingUp, Filter, Trophy, XCircle } from 'lucide-react';
// import { formatTogoLocalDate } from '@/lib/dateUtils';

// interface AdminBetsProps {
//   onStatsUpdate: () => void;
// }

// export const AdminBets: React.FC<AdminBetsProps> = ({ onStatsUpdate }) => {
//   const { toast } = useToast();
//   const [comboBets, setComboBets] = useState<any[]>([]);
//   const [users, setUsers] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [filter, setFilter] = useState({
//     status: 'all',
//     user_id: 'all',
//   });

//   useEffect(() => {
//     loadData();
//   }, []);

//   // Chargement des données - uniquement paris combinés
//   const loadData = async () => {
//     try {
//       setLoading(true);

//       const [comboBetsResult, usersResult] = await Promise.all([
//         supabase
//           .from('combo_bets')
//           .select(`
//             *,
//             combo_bet_lines(
//               *,
//               matches!inner(home_team, away_team)
//             )
//           `)
//           .order('created_at', { ascending: false }),
//         supabase
//           .from('user_profiles')
//           .select('user_id, phone'),
//       ]);

//       if (comboBetsResult.error) throw comboBetsResult.error;
//       if (usersResult.error) throw usersResult.error;

//       setComboBets(comboBetsResult.data || []);
//       setUsers(usersResult.data || []);
//     } catch (error) {
//       console.error('Error loading combo bets data:', error);
//       toast({
//         title: 'Erreur',
//         description: 'Impossible de charger les données des paris combinés',
//         variant: 'destructive',
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   // // Validation manuelle d'un pari combiné
//   // const updateComboBetResult = async (comboBetId: string, result: string) => {
//   //   try {
//   //     const comboBet = comboBets.find(cb => cb.id === comboBetId);
//   //     if (!comboBet) return;

//   //     if (comboBet.result !== 'pending') {
//   //       toast({ title: 'Erreur', description: 'Ce pari combiné a déjà été validé', variant: 'destructive' });
//   //       return;
//   //     }

//   //     let payout = 0;
//   //     if (result === 'won') {
//   //       payout = comboBet.amount * comboBet.total_odds;

//   //       // Met à jour le portefeuille et les transactions
//   //       const { data: wallet, error: walletError } = await supabase
//   //         .from('wallets')
//   //         .select('balance')
//   //         .eq('id', comboBet.user_id)
//   //         .single();
//   //       if (walletError) throw walletError;

//   //       const { error: updateError } = await supabase
//   //         .from('wallets')
//   //         .update({ balance: wallet.balance + payout })
//   //         .eq('id', comboBet.user_id);
//   //       if (updateError) throw updateError;

//   //       const { error: transactionError } = await supabase
//   //         .from('transactions')
//   //         .insert([
//   //           {
//   //             user_id: comboBet.user_id,
//   //             amount: payout,
//   //             type: 'bet_win',
//   //             description: 'Gain manuel - Pari combiné gagné',
//   //           },
//   //         ]);
//   //       if (transactionError) throw transactionError;
//   //     }

//   //     const { error } = await supabase
//   //       .from('combo_bets')
//   //       .update({
//   //         result,
//   //         validated_at: new Date().toISOString(),
//   //         auto_validated: false,
//   //       })
//   //       .eq('id', comboBetId)
//   //       .eq('status', 'pending');
//   //     if (error) throw error;

//   //     await supabase.rpc('log_admin_action', {
//   //       action_text: "Validation manuelle d'un pari combiné",
//   //       details_json: { combo_bet_id: comboBetId, result, payout, auto_validated: false },
//   //     });

//   //     toast({
//   //       title: 'Succès',
//   //       description: result === 'won'
//   //         ? `Pari combiné marqué comme gagné. Paiement de ${payout.toFixed(0)} FCFA effectué.`
//   //         : 'Pari combiné marqué comme perdu',
//   //     });

//   //     await loadData();
//   //     onStatsUpdate();
//   //   } catch (error) {
//   //     console.error('Error updating combo bet result:', error);
//   //     toast({
//   //       title: 'Erreur',
//   //       description: "Impossible de mettre à jour le résultat du pari combiné",
//   //       variant: 'destructive',
//   //     });
//   //   }
//   // };

//   // Validation manuelle d'un pari combiné - VERSION CORRIGÉE
//   const updateComboBetResult = async (comboBetId: string, result: string) => {
//     try {
//       const comboBet = comboBets.find(cb => cb.id === comboBetId);
//       if (!comboBet) return;

//       // Vérifier le statut correct (status au lieu de result)
//       if (comboBet.status !== 'pending') {
//         toast({ 
//           title: 'Erreur', 
//           description: 'Ce pari combiné a déjà été validé', 
//           variant: 'destructive' 
//         });
//         return;
//       }

//       let payout = 0;
//       if (result === 'won') {
//         payout = comboBet.amount * comboBet.total_odds;

//         // Met à jour le portefeuille et les transactions
//         const { data: wallet, error: walletError } = await supabase
//           .from('wallets')
//           .select('balance')
//           .eq('id', comboBet.user_id)
//           .single();
//         if (walletError) throw walletError;

//         const { error: updateError } = await supabase
//           .from('wallets')
//           .update({ balance: wallet.balance + payout })
//           .eq('id', comboBet.user_id);
//         if (updateError) throw updateError;

//         const { error: transactionError } = await supabase
//           .from('transactions')
//           .insert([
//             {
//               user_id: comboBet.user_id,
//               amount: payout,
//               type: 'bet_win',
//               description: 'Gain manuel - Pari combiné gagné',
//             },
//           ]);
//         if (transactionError) throw transactionError;
//       }

//       // Mettre à jour avec status au lieu de result
//       const { error } = await supabase
//         .from('combo_bets')
//         .update({
//           status: result, // Changé de 'result' à 'status'
//           validated_at: new Date().toISOString(),
//           auto_validated: false,
//         })
//         .eq('id', comboBetId)
//         .eq('status', 'pending'); // Vérifier le status actuel

//       if (error) throw error;

//       await supabase.rpc('log_admin_action', {
//         action_text: "Validation manuelle d'un pari combiné",
//         details_json: { 
//           combo_bet_id: comboBetId, 
//           result, 
//           payout, 
//           auto_validated: false 
//         },
//       });

//       toast({
//         title: 'Succès',
//         description: result === 'won'
//           ? `Pari combiné marqué comme gagné. Paiement de ${payout.toFixed(0)} FCFA effectué.`
//           : 'Pari combiné marqué comme perdu',
//       });

//       await loadData();
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error updating combo bet result:', error);
//       toast({
//         title: 'Erreur',
//         description: "Impossible de mettre à jour le résultat du pari combiné",
//         variant: 'destructive',
//       });
//     }
//   };

//   const getUserPhone = (userId: string) => {
//     const user = users.find(u => u.user_id === userId);
//     return user?.phone || 'N/A';
//   };

//   const getBetResultBadgeVariant = (result: string) => {
//     switch (result) {
//       case 'won': return 'default';
//       case 'lost': return 'destructive';
//       case 'pending': return 'secondary';
//       default: return 'outline';
//     }
//   };

//   const getBetResultText = (result: string) => {
//     switch (result) {
//       case 'won': return 'Gagné';
//       case 'lost': return 'Perdu';
//       case 'pending': return 'En attente';
//       default: return result;
//     }
//   };

//   // Filtrage des paris combinés
//   const filteredComboBets = comboBets.filter(bet => {
//     if (filter.status !== 'all' && bet.status !== filter.status) return false;
//     if (filter.user_id !== 'all' && bet.user_id !== filter.user_id) return false;
//     return true;
//   });

//   // Statistiques des paris combinés
//   const stats = {
//     total: comboBets.length,
//     pending: comboBets.filter(b => b.status === 'pending').length,
//     won: comboBets.filter(b => b.status === 'won').length,
//     lost: comboBets.filter(b => b.status === 'lost').length,
//   };

//   if (loading) {
//     return <div className="p-6 text-center">Chargement des paris combinés...</div>;
//   }

//   return (
//     <div className="space-y-6">
//       {/* Statistiques des paris combinés */}
//       <div className="grid gap-4 md:grid-cols-4">
//         <Card>
//           <CardContent className="p-4">
//             <div className="text-2xl font-bold">{stats.total}</div>
//             <p className="text-sm text-muted-foreground">Total des paris combinés</p>
//           </CardContent>
//         </Card>
//         <Card>
//           <CardContent className="p-4">
//             <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
//             <p className="text-sm text-muted-foreground">En attente</p>
//           </CardContent>
//         </Card>
//         <Card>
//           <CardContent className="p-4">
//             <div className="text-2xl font-bold text-green-600">{stats.won}</div>
//             <p className="text-sm text-muted-foreground">Gagnés</p>
//           </CardContent>
//         </Card>
//         <Card>
//           <CardContent className="p-4">
//             <div className="text-2xl font-bold text-red-600">{stats.lost}</div>
//             <p className="text-sm text-muted-foreground">Perdus</p>
//           </CardContent>
//         </Card>
//       </div>

//       {/* Gestion des paris combinés */}
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center justify-between">
//             <div className="flex items-center space-x-2">
//               <TrendingUp className="h-5 w-5" />
//               <span>Gestion des Paris Combinés</span>
//             </div>
//             <div className="flex items-center space-x-2">
//               <Filter className="h-4 w-4" />
//               <span className="text-sm">Filtres:</span>
//               <Select
//                 value={filter.status}
//                 onValueChange={value => setFilter(prev => ({ ...prev, result: value }))}
//               >
//                 <SelectTrigger className="w-32">
//                   <SelectValue />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="all">Tous</SelectItem>
//                   <SelectItem value="pending">En attente</SelectItem>
//                   <SelectItem value="won">Gagnés</SelectItem>
//                   <SelectItem value="lost">Perdus</SelectItem>
//                 </SelectContent>
//               </Select>
              
//               <Select
//                 value={filter.user_id}
//                 onValueChange={value => setFilter(prev => ({ ...prev, user_id: value }))}
//               >
//                 <SelectTrigger className="w-40">
//                   <SelectValue placeholder="Utilisateur" />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="all">Tous les utilisateurs</SelectItem>
//                   {users.map(user => (
//                     <SelectItem key={user.user_id} value={user.user_id}>
//                       {user.phone || user.user_id.slice(0, 8)}
//                     </SelectItem>
//                   ))}
//                 </SelectContent>
//               </Select>
//             </div>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <Table>
//             <TableHeader>
//               <TableRow>
//                 <TableHead>Utilisateur</TableHead>
//                 <TableHead>Matchs & Prédictions</TableHead>
//                 <TableHead>Mise</TableHead>
//                 <TableHead>Cote Totale</TableHead>
//                 <TableHead>Gain Potentiel</TableHead>
//                 <TableHead>Résultat</TableHead>
//                 <TableHead>Date</TableHead>
//                 <TableHead>Type Validation</TableHead>
//                 <TableHead>Actions</TableHead>
//               </TableRow>
//             </TableHeader>
//             <TableBody>
//               {filteredComboBets.map(bet => (
//                 <TableRow key={bet.id}>
//                   <TableCell>
//                     <div className="flex flex-col">
//                       <span>{getUserPhone(bet.user_id)}</span>
//                       <span className="text-sm text-muted-foreground">{bet.user_id.slice(0, 8)}...</span>
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <div className="space-y-1 max-h-32 overflow-y-auto">
//                       {bet.combo_bet_lines?.map((line: any, idx: number) => (
//                         <div key={idx} className="text-sm p-2 bg-gray-50 rounded">
//                           <div className="font-medium">
//                             {line.matches?.home_team} vs {line.matches?.away_team}
//                           </div>
//                           <div className="text-xs text-muted-foreground">
//                             {line.prediction === '1'
//                               ? 'Victoire Domicile'
//                               : line.prediction === '2'
//                               ? 'Victoire Extérieur'
//                               : line.prediction === 'X'
//                               ? 'Match Nul'
//                               : line.prediction} - Cote: {line.odds}
//                           </div>
//                         </div>
//                       ))}
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     <span className="font-medium">{bet.amount} FCFA</span>
//                   </TableCell>
//                   <TableCell>
//                     <span className="font-medium">{bet.total_odds?.toFixed(2)}</span>
//                   </TableCell>
//                   <TableCell>
//                     <span className="font-medium text-green-600">
//                       {(bet.potential_win || (bet.amount * bet.total_odds)).toFixed(0)} FCFA
//                     </span>
//                   </TableCell>
//                   <TableCell>
//                     <Badge variant={getBetResultBadgeVariant(bet.status)}>
//                       {getBetResultText(bet.status)}
//                     </Badge>
//                   </TableCell>
//                   <TableCell>{formatTogoLocalDate(bet.created_at)}</TableCell>
//                   <TableCell>
//                     {bet.status !== 'pending' && (
//                       <Badge variant={bet.auto_validated ? 'secondary' : 'secondary'} className="text-xs">
//                         {bet.auto_validated ? 'Auto' : 'Auto'}
//                       </Badge>
//                     )}
//                   </TableCell>
//                   <TableCell>
//                     {bet.status === 'pending' && (
//                       <div className="flex space-x-1">
//                         <Button 
//                           size="sm" 
//                           variant="default" 
//                           onClick={() => updateComboBetResult(bet.id, 'won')} 
//                           className="flex items-center space-x-1"
//                         >
//                           <Trophy className="h-3 w-3" />
//                           <span>Gagné</span>
//                         </Button>
//                         <Button 
//                           size="sm" 
//                           variant="destructive" 
//                           onClick={() => updateComboBetResult(bet.id, 'lost')} 
//                           className="flex items-center space-x-1"
//                         >
//                           <XCircle className="h-3 w-3" />
//                           <span>Perdu</span>
//                         </Button>
//                       </div>
//                     )}
//                   </TableCell>
//                 </TableRow>
//               ))}
//             </TableBody>
//           </Table>

//           {filteredComboBets.length === 0 && (
//             <div className="text-center py-8 text-muted-foreground">
//               Aucun pari combiné trouvé avec les filtres actuels
//             </div>
//           )}
//         </CardContent>
//       </Card>
//     </div>
//   );
// };













import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Filter } from 'lucide-react';
import { formatTogoLocalDate } from '@/lib/dateUtils';

interface AdminBetsProps {
  onStatsUpdate: () => void;
}

export const AdminBets: React.FC<AdminBetsProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [comboBets, setComboBets] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    status: 'all',
    user_id: 'all',
  });

  useEffect(() => {
    loadData();
  }, []);

  // Chargement des données - uniquement paris combinés
  const loadData = async () => {
    try {
      setLoading(true);

      const [comboBetsResult, usersResult] = await Promise.all([
        supabase
          .from('combo_bets')
          .select(`
            *,
            combo_bet_lines(
              *,
              matches!inner(home_team, away_team)
            )
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('user_profiles')
          .select('user_id, phone'),
      ]);

      if (comboBetsResult.error) throw comboBetsResult.error;
      if (usersResult.error) throw usersResult.error;

      setComboBets(comboBetsResult.data || []);
      setUsers(usersResult.data || []);
    } catch (error) {
      console.error('Error loading combo bets data:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données des paris combinés',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getUserPhone = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user?.phone || 'N/A';
  };

  const getBetResultBadgeVariant = (result: string) => {
    switch (result) {
      case 'won': return 'default';
      case 'lost': return 'destructive';
      case 'pending': return 'secondary';
      default: return 'outline';
    }
  };

  const getBetResultText = (result: string) => {
    switch (result) {
      case 'won': return 'Gagné';
      case 'lost': return 'Perdu';
      case 'pending': return 'En attente';
      default: return result;
    }
  };

  // Filtrage des paris combinés
  const filteredComboBets = comboBets.filter(bet => {
    if (filter.status !== 'all' && bet.status !== filter.status) return false;
    if (filter.user_id !== 'all' && bet.user_id !== filter.user_id) return false;
    return true;
  });

  // Statistiques des paris combinés
  const stats = {
    total: comboBets.length,
    pending: comboBets.filter(b => b.status === 'pending').length,
    won: comboBets.filter(b => b.status === 'won').length,
    lost: comboBets.filter(b => b.status === 'lost').length,
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des paris combinés...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Statistiques des paris combinés */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-sm text-muted-foreground">Total des paris combinés</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <p className="text-sm text-muted-foreground">En attente</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{stats.won}</div>
            <p className="text-sm text-muted-foreground">Gagnés</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">{stats.lost}</div>
            <p className="text-sm text-muted-foreground">Perdus</p>
          </CardContent>
        </Card>
      </div>

      {/* Gestion des paris combinés */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Gestion des Paris Combinés</span>
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4" />
              <span className="text-sm">Filtres:</span>
              <Select
                value={filter.status}
                onValueChange={value => setFilter(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="won">Gagnés</SelectItem>
                  <SelectItem value="lost">Perdus</SelectItem>
                </SelectContent>
              </Select>
              
              <Select
                value={filter.user_id}
                onValueChange={value => setFilter(prev => ({ ...prev, user_id: value }))}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les utilisateurs</SelectItem>
                  {users.map(user => (
                    <SelectItem key={user.user_id} value={user.user_id}>
                      {user.phone || user.user_id.slice(0, 8)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Matchs & Prédictions</TableHead>
                <TableHead>Mise</TableHead>
                <TableHead>Cote Totale</TableHead>
                <TableHead>Gain Potentiel</TableHead>
                <TableHead>Résultat</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type Validation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredComboBets.map(bet => (
                <TableRow key={bet.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span>{getUserPhone(bet.user_id)}</span>
                      <span className="text-sm text-muted-foreground">{bet.user_id.slice(0, 8)}...</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {bet.combo_bet_lines?.map((line: any, idx: number) => (
                        <div key={idx} className="text-sm p-2 bg-gray-50 rounded">
                          <div className="font-medium">
                            {line.matches?.home_team} vs {line.matches?.away_team}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {line.prediction === '1'
                              ? 'Victoire Domicile'
                              : line.prediction === '2'
                              ? 'Victoire Extérieur'
                              : line.prediction === 'X'
                              ? 'Match Nul'
                              : line.prediction} - Cote: {line.odds}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{bet.amount} FCFA</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{bet.total_odds?.toFixed(2)}</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-green-600">
                      {(bet.potential_win || (bet.amount * bet.total_odds)).toFixed(0)} FCFA
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getBetResultBadgeVariant(bet.status)}>
                      {getBetResultText(bet.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatTogoLocalDate(bet.created_at)}</TableCell>
                  <TableCell>
                    {bet.status !== 'pending' && (
                      <Badge variant={bet.auto_validated ? 'secondary' : 'outline'} className="text-xs">
                        {bet.auto_validated ? 'Auto' : 'Manuel'}
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredComboBets.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Aucun pari combiné trouvé avec les filtres actuels
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};