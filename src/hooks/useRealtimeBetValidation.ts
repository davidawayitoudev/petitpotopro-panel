// import { useEffect, useRef, useCallback } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { RealtimeChannel } from '@supabase/supabase-js';
// import { useToast } from '@/hooks/use-toast';

// interface BetValidationResult {
//   betId: string;
//   result: 'won' | 'lost';
//   payout?: number;
//   userId: string;
// }

// export const useRealtimeBetValidation = (onBetsValidated?: (results: BetValidationResult[]) => void) => {
//   const { toast } = useToast();
//   const channelRef = useRef<RealtimeChannel | null>(null);
//   const processingRef = useRef<Set<string>>(new Set()); // Pour éviter le double traitement

//   // Fonction pour déterminer le résultat d'un pari
//   const determineBetResult = useCallback((
//     prediction: string,
//     homeScore: number,
//     awayScore: number
//   ): 'won' | 'lost' => {
//     if (homeScore > awayScore) {
//       // Équipe domicile gagne
//       return prediction === 'home' ? 'won' : 'lost';
//     } else if (awayScore > homeScore) {
//       // Équipe extérieure gagne
//       return prediction === 'away' ? 'won' : 'lost';
//     } else {
//       // Match nul
//       return prediction === 'draw' ? 'won' : 'lost';
//     }
//   }, []);

//   // Fonction pour traiter les gains d'un pari gagné
//   const processBetWin = useCallback(async (bet: any): Promise<number> => {
//     const payout = bet.amount * bet.odds;
    
//     try {
//       // Récupérer le solde actuel du portefeuille
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', bet.user_id)
//         .single();

//       if (walletError) throw walletError;

//       // Mettre à jour le solde du portefeuille
//       const { error: updateError } = await supabase
//         .from('wallets')
//         .update({ balance: wallet.balance + payout })
//         .eq('id', bet.user_id);

//       if (updateError) throw updateError;

//       // Enregistrer la transaction
//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([{
//           user_id: bet.user_id,
//           amount: payout,
//           type: 'bet_win',
//           match_id: bet.match_id,
//           description: `Gain automatique - Pari gagné sur le match`
//         }]);

//       if (transactionError) throw transactionError;

//       return payout;
//     } catch (error) {
//       console.error('Error processing bet win payout:', error);
//       throw error;
//     }
//   }, []);

//   // Fonction pour valider automatiquement tous les paris d'un match
//   const validateMatchBets = useCallback(async (matchId: string, homeScore: number, awayScore: number) => {
//     // Éviter le double traitement
//     if (processingRef.current.has(matchId)) {
//       console.log(`Match ${matchId} already being processed`);
//       return;
//     }

//     processingRef.current.add(matchId);

//     try {
//       console.log(`Auto-validating bets for match ${matchId} - Score: ${homeScore}-${awayScore}`);

//       // Récupérer tous les paris en attente pour ce match
//       const { data: pendingBets, error: betsError } = await supabase
//         .from('bets')
//         .select('*')
//         .eq('match_id', matchId)
//         .eq('result', 'pending');

//       if (betsError) {
//         console.error('Error fetching pending bets:', betsError);
//         return;
//       }

//       if (!pendingBets || pendingBets.length === 0) {
//         console.log(`No pending bets found for match ${matchId}`);
//         return;
//       }

//       console.log(`Found ${pendingBets.length} pending bets to validate`);

//       const validationResults: BetValidationResult[] = [];
//       const betUpdates: Promise<void>[] = [];

//       // Traiter chaque pari
//       for (const bet of pendingBets) {
//         const result = determineBetResult(bet.prediction, homeScore, awayScore);
        
//         console.log(`Bet ${bet.id}: prediction=${bet.prediction}, result=${result}`);

//         // Préparer la mise à jour du pari
//         const updateBetPromise = async () => {
//           try {
//             let payout = 0;

//             // Si le pari est gagné, traiter le paiement
//             if (result === 'won') {
//               payout = await processBetWin(bet);
//             }

//             // Mettre à jour le statut du pari
//             const { error: updateError } = await supabase
//               .from('bets')
//               .update({ 
//                 result,
//                 validated_at: new Date().toISOString(),
//                 auto_validated: true
//               })
//               .eq('id', bet.id);

//             if (updateError) throw updateError;

//             // Enregistrer l'action admin automatique
//             await supabase.rpc('log_admin_action', {
//               action_text: 'Validation automatique d\'un pari',
//               details_json: { 
//                 bet_id: bet.id, 
//                 result, 
//                 match_id: matchId,
//                 payout: result === 'won' ? payout : 0,
//                 auto_validated: true
//               }
//             });

//             validationResults.push({
//               betId: bet.id,
//               result,
//               payout: result === 'won' ? payout : undefined,
//               userId: bet.user_id
//             });

//           } catch (error) {
//             console.error(`Error processing bet ${bet.id}:`, error);
//           }
//         };

//         betUpdates.push(updateBetPromise());
//       }

//       // Attendre que tous les paris soient traités
//       await Promise.all(betUpdates);

//       // Notifier les résultats
//       if (validationResults.length > 0) {
//         const wonBets = validationResults.filter(r => r.result === 'won');
//         const lostBets = validationResults.filter(r => r.result === 'lost');

//         toast({
//           title: "Paris validés automatiquement",
//           description: `${wonBets.length} gagnés, ${lostBets.length} perdus pour le match terminé`,
//         });

//         // Callback optionnel pour informer le composant parent
//         if (onBetsValidated) {
//           onBetsValidated(validationResults);
//         }

//         console.log(`Auto-validation completed for match ${matchId}:`, {
//           won: wonBets.length,
//           lost: lostBets.length,
//           totalPayout: wonBets.reduce((sum, bet) => sum + (bet.payout || 0), 0)
//         });
//       }

//     } catch (error) {
//       console.error('Error in validateMatchBets:', error);
//       toast({
//         title: "Erreur de validation",
//         description: "Erreur lors de la validation automatique des paris",
//         variant: "destructive"
//       });
//     } finally {
//       // Retirer le match de la liste de traitement
//       processingRef.current.delete(matchId);
//     }
//   }, [determineBetResult, processBetWin, toast, onBetsValidated]);

//   // Gestionnaire des changements de matches en temps réel
//   const handleMatchUpdate = useCallback((payload: any) => {
//     const { eventType, new: newRecord, old: oldRecord } = payload;

//     // Ne traiter que les mises à jour
//     if (eventType !== 'UPDATE') return;

//     // Vérifier si le match vient de passer à "finished"
//     if (oldRecord?.status !== 'finished' && newRecord?.status === 'finished') {
//       console.log('Match finished detected:', {
//         matchId: newRecord.id,
//         homeScore: newRecord.home_score,
//         awayScore: newRecord.away_score,
//         oldStatus: oldRecord?.status,
//         newStatus: newRecord?.status
//       });

//       // Valider automatiquement les paris pour ce match
//       validateMatchBets(newRecord.id, newRecord.home_score, newRecord.away_score);
//     }
//   }, [validateMatchBets]);

//   // Configuration de la subscription realtime
//   useEffect(() => {
//     // Nettoyer l'ancien canal s'il existe
//     if (channelRef.current) {
//       supabase.removeChannel(channelRef.current);
//     }

//     // Créer un nouveau canal pour écouter les changements de matches
//     channelRef.current = supabase
//       .channel('bet-validation-matches')
//       .on('postgres_changes', {
//         event: 'UPDATE',
//         schema: 'public',
//         table: 'matches'
//       }, handleMatchUpdate)
//       .subscribe((status) => {
//         console.log('Bet validation realtime subscription status:', status);
        
//         if (status === 'SUBSCRIBED') {
//           console.log('Bet validation realtime connected - listening for finished matches');
//         } else if (status === 'CLOSED') {
//           console.log('Bet validation realtime disconnected');
//         } else if (status === 'CHANNEL_ERROR') {
//           console.error('Bet validation realtime channel error');
//         }
//       });

//     // Nettoyage lors du démontage
//     return () => {
//       if (channelRef.current) {
//         console.log('Cleaning up bet validation realtime subscription');
//         supabase.removeChannel(channelRef.current);
//         channelRef.current = null;
//       }
//       // Nettoyer la liste de traitement
//       processingRef.current.clear();
//     };
//   }, [handleMatchUpdate]);

//   // Fonction pour valider manuellement un match (utile pour les tests)
//   const manualValidateMatch = useCallback(async (matchId: string) => {
//     try {
//       // Récupérer les détails du match
//       const { data: match, error: matchError } = await supabase
//         .from('matches')
//         .select('home_score, away_score, status')
//         .eq('id', matchId)
//         .single();

//       if (matchError) throw matchError;

//       if (match.status !== 'finished') {
//         throw new Error('Le match doit être terminé pour valider les paris');
//       }

//       await validateMatchBets(matchId, match.home_score, match.away_score);
//     } catch (error) {
//       console.error('Error in manual validation:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de valider manuellement les paris",
//         variant: "destructive"
//       });
//     }
//   }, [validateMatchBets, toast]);

//   return {
//     manualValidateMatch,
//     isProcessing: (matchId: string) => processingRef.current.has(matchId)
//   };
// };









// import { useEffect, useRef, useCallback } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { RealtimeChannel } from '@supabase/supabase-js';
// import { useToast } from '@/hooks/use-toast';

// interface BetValidationResult {
//   betId: string;
//   result: 'won' | 'lost';
//   payout?: number;
//   userId: string;
// }

// export const useRealtimeBetValidation = (onBetsValidated?: (results: BetValidationResult[]) => void) => {
//   const { toast } = useToast();
//   const channelRef = useRef<RealtimeChannel | null>(null);
//   const processingRef = useRef<Set<string>>(new Set());
//   const processedMatchesRef = useRef<Set<string>>(new Set()); // Pour éviter le retraitement

//   // Fonction pour déterminer le résultat d'un pari
//   const determineBetResult = useCallback((
//     prediction: string,
//     homeScore: number,
//     awayScore: number
//   ): 'won' | 'lost' => {
//     if (homeScore > awayScore) {
//       return prediction === 'home' ? 'won' : 'lost';
//     } else if (awayScore > homeScore) {
//       return prediction === 'away' ? 'won' : 'lost';
//     } else {
//       return prediction === 'draw' ? 'won' : 'lost';
//     }
//   }, []);

//   // Fonction pour traiter les gains d'un pari gagné
//   const processBetWin = useCallback(async (bet: any): Promise<number> => {
//     const payout = bet.amount * bet.odds;
    
//     try {
//       // Récupérer le solde actuel du portefeuille
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', bet.user_id)
//         .single();

//       if (walletError) throw walletError;

//       // Mettre à jour le solde du portefeuille
//       const { error: updateError } = await supabase
//         .from('wallets')
//         .update({ balance: wallet.balance + payout })
//         .eq('id', bet.user_id);

//       if (updateError) throw updateError;

//       // Enregistrer la transaction
//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([{
//           user_id: bet.user_id,
//           amount: payout,
//           type: 'bet_win',
//           match_id: bet.match_id,
//           description: `Gain automatique - Pari gagné`
//         }]);

//       if (transactionError) throw transactionError;

//       return payout;
//     } catch (error) {
//       console.error('Error processing bet win payout:', error);
//       throw error;
//     }
//   }, []);

//   // Fonction pour valider automatiquement tous les paris d'un match
//   const validateMatchBets = useCallback(async (matchId: string, homeScore: number, awayScore: number) => {
//     // Vérifier si ce match a déjà été traité
//     if (processedMatchesRef.current.has(matchId)) {
//       console.log(`Match ${matchId} already processed, skipping`);
//       return;
//     }

//     // Éviter le double traitement
//     if (processingRef.current.has(matchId)) {
//       console.log(`Match ${matchId} already being processed`);
//       return;
//     }

//     processingRef.current.add(matchId);

//     try {
//       console.log(`Auto-validating bets for match ${matchId} - Score: ${homeScore}-${awayScore}`);

//       // Récupérer tous les paris en attente pour ce match
//       const { data: pendingBets, error: betsError } = await supabase
//         .from('bets')
//         .select('*')
//         .eq('match_id', matchId)
//         .eq('result', 'pending');

//       if (betsError) {
//         console.error('Error fetching pending bets:', betsError);
//         return;
//       }

//       if (!pendingBets || pendingBets.length === 0) {
//         console.log(`No pending bets found for match ${matchId}`);
//         processedMatchesRef.current.add(matchId); // Marquer comme traité même sans paris
//         return;
//       }

//       console.log(`Found ${pendingBets.length} pending bets to validate`);

//       const validationResults: BetValidationResult[] = [];

//       // Traiter chaque pari séquentiellement pour éviter les conflits
//       for (const bet of pendingBets) {
//         try {
//           const result = determineBetResult(bet.prediction, homeScore, awayScore);
          
//           console.log(`Processing bet ${bet.id}: prediction=${bet.prediction}, result=${result}`);

//           let payout = 0;

//           // Si le pari est gagné, traiter le paiement
//           if (result === 'won') {
//             payout = await processBetWin(bet);
//           }

//           // Mettre à jour le statut du pari
//           const { error: updateError } = await supabase
//             .from('bets')
//             .update({ 
//               result,
//               validated_at: new Date().toISOString(),
//               auto_validated: true
//             })
//             .eq('id', bet.id)
//             .eq('result', 'pending'); // Double vérification pour éviter les doublons

//           if (updateError) {
//             console.error(`Error updating bet ${bet.id}:`, updateError);
//             continue;
//           }

//           // Enregistrer l'action admin automatique
//           await supabase.rpc('log_admin_action', {
//             action_text: 'Validation automatique d\'un pari',
//             details_json: { 
//               bet_id: bet.id, 
//               result, 
//               match_id: matchId,
//               payout: result === 'won' ? payout : 0,
//               auto_validated: true
//             }
//           });

//           validationResults.push({
//             betId: bet.id,
//             result,
//             payout: result === 'won' ? payout : undefined,
//             userId: bet.user_id
//           });

//         } catch (error) {
//           console.error(`Error processing bet ${bet.id}:`, error);
//         }
//       }

//       // Marquer le match comme traité
//       processedMatchesRef.current.add(matchId);

//       // Notifier les résultats
//       if (validationResults.length > 0) {
//         const wonBets = validationResults.filter(r => r.result === 'won');
//         const lostBets = validationResults.filter(r => r.result === 'lost');
//         const totalPayout = wonBets.reduce((sum, bet) => sum + (bet.payout || 0), 0);

//         toast({
//           title: "🎉 Validation automatique terminée",
//           description: `${wonBets.length} gagné(s), ${lostBets.length} perdu(s). Paiements: ${totalPayout.toFixed(0)} FCFA`,
//         });

//         // Callback optionnel pour informer le composant parent
//         if (onBetsValidated) {
//           onBetsValidated(validationResults);
//         }

//         console.log(`Auto-validation completed for match ${matchId}:`, {
//           won: wonBets.length,
//           lost: lostBets.length,
//           totalPayout
//         });
//       }

//     } catch (error) {
//       console.error('Error in validateMatchBets:', error);
//       toast({
//         title: "Erreur de validation",
//         description: "Erreur lors de la validation automatique des paris",
//         variant: "destructive"
//       });
//     } finally {
//       // Retirer le match de la liste de traitement
//       processingRef.current.delete(matchId);
//     }
//   }, [determineBetResult, processBetWin, toast, onBetsValidated]);
  
//   const getMatchScore = async (matchId: string): Promise<{ homeScore: number; awayScore: number } | null> => {
//     const { data, error } = await supabase
//       .from('matches')
//       .select('home_score, away_score, status')
//       .eq('id', matchId)
//       .single();

//     if (error || !data || data.status !== 'finished') {
//       console.warn(`Match ${matchId} not finished or error fetching score`, error);
//       return null;
//     }

//     return {
//       homeScore: data.home_score,
//       awayScore: data.away_score,
//     };
//   };
//   const creditUser = async (userId: string, amount: number): Promise<void> => {
//     try {
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', userId)
//         .single();

//       if (walletError) throw walletError;

//       const { error: updateError } = await supabase
//         .from('wallets')
//         .update({ balance: wallet.balance + amount })
//         .eq('id', userId);

//       if (updateError) throw updateError;

//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([
//           {
//             user_id: userId,
//             amount,
//             type: 'bet_win',
//             description: `Gain automatique - Pari combiné gagné`,
//           },
//         ]);

//       if (transactionError) throw transactionError;

//     } catch (error) {
//       console.error('Erreur lors du crédit utilisateur :', error);
//       throw error; // ou gérer l’erreur selon ta logique
//     }
//   };



//   const validateMatchComboBets = async (matchId: string, homeScore: number, awayScore: number) => {
//     // Eviter reprocessing similaire à validateMatchBets (tu peux réutiliser processedMatchesRef et processingRef si besoin)

//     try {
//       console.log(`Auto-validating combo bets for match ${matchId} - Score: ${homeScore}-${awayScore}`);

//       // Récupérer les combinaisons en attente contenant ce match
//       const { data: pendingComboBets, error: comboError } = await supabase
//         .from('combo_bets')
//         .select(`id, amount, total_odds, user_id, status, combo_bet_lines(match_id, prediction, odds, result)`)
//         .contains('combo_bet_lines.match_id', [matchId])  // combos qui ont au moins une sélection sur ce match
//         .eq('status', 'pending');

//       if (comboError) {
//         console.error('Erreur récupération combo_bets', comboError);
//         return;
//       }

//       if (!pendingComboBets || pendingComboBets.length === 0) {
//         console.log('No pending combo bets to validate for this match');
//         return;
//       }

//       for (const combo of pendingComboBets) {
//         // Commencer en supposant que le combo est gagnant
//         let comboWon = true;

//         for (const selection of combo.combo_bet_lines) {
//           // Pour chaque sélection, on doit récupérer le score réel du match associé
//           // Ici on suppose que tu as une fonction getMatchScore(matchId) qui retourne { homeScore, awayScore }
//           const matchScore = await getMatchScore(selection.match_id);
//           if (!matchScore) {
//             console.warn(`No score found for match ${selection.match_id}, skipping combo validation for now`);
//             comboWon = false; // Ne peut pas valider ce combo maintenant
//             break;
//           }

//           const selResult = determineBetResult(selection.prediction, matchScore.homeScore, matchScore.awayScore);
//           if (selResult !== 'won') {
//             comboWon = false;
//             break; // Une seule erreur suffit pour perdre le combo
//           }
//         }

//         const finalResult = comboWon ? 'won' : 'lost';
//         let payout = 0;

//         if (finalResult === 'won') {
//           payout = combo.amount * combo.total_odds;

//           // Créditer le portefeuille de l’utilisateur
//           await creditUser(combo.user_id, payout);
//         }

//         // Mettre à jour le pari combiné avec le résultat final
//         const { error: updateError } = await supabase
//           .from('combo_bets')
//           .update({
//             result: finalResult,
//             validated_at: new Date().toISOString(),
//             auto_validated: true,
//           })
//           .eq('id', combo.id)
//           .eq('status', 'pending'); // éviter double update

//         if (updateError) {
//           console.error(`Erreur mise à jour combo bet ${combo.id}:`, updateError);
//           continue;
//         }

//         // Log admin automatique (optionnel)
//         await supabase.rpc('log_admin_action', {
//           action_text: 'Validation automatique pari combiné',
//           details_json: {
//             combo_bet_id: combo.id,
//             result: finalResult,
//             payout,
//             auto_validated: true,
//           }
//         });

//         console.log(`Combo bet ${combo.id} validated as ${finalResult} with payout ${payout}`);
//       }

//     } catch (error) {
//       console.error('Erreur dans validateMatchComboBets:', error);
//       toast({
//         title: "Erreur de validation",
//         description: "Erreur lors de la validation automatique des paris combinés",
//         variant: "destructive",
//       });
//     }
//   };



//   // Gestionnaire des changements de matches en temps réel
//   const handleMatchUpdate = useCallback((payload: any) => {
//     const { eventType, new: newRecord, old: oldRecord } = payload;

//     // Ne traiter que les mises à jour
//     if (eventType !== 'UPDATE') return;

//     // Vérifier si le match vient de passer à "finished" et a des scores valides
//     if (oldRecord?.status !== 'finished' && 
//         newRecord?.status === 'finished' &&
//         typeof newRecord.home_score === 'number' &&
//         typeof newRecord.away_score === 'number') {
      
//       console.log('Match finished detected:', {
//         matchId: newRecord.id,
//         homeScore: newRecord.home_score,
//         awayScore: newRecord.away_score,
//         oldStatus: oldRecord?.status,
//         newStatus: newRecord?.status
//       });

//       // Petite pause pour éviter les conflits
//       setTimeout(() => {
//         validateMatchBets(newRecord.id, newRecord.home_score, newRecord.away_score);
//         validateMatchComboBets(newRecord.id, newRecord.home_score, newRecord.away_score)
//       }, 1000);
//     }
//   }, [validateMatchBets]);

//   // Configuration de la subscription realtime
//   useEffect(() => {
//     // Nettoyer l'ancien canal s'il existe
//     if (channelRef.current) {
//       supabase.removeChannel(channelRef.current);
//     }

//     // Créer un nouveau canal pour écouter les changements de matches
//     channelRef.current = supabase
//       .channel('bet-validation-matches')
//       .on('postgres_changes', {
//         event: 'UPDATE',
//         schema: 'public',
//         table: 'matches'
//       }, handleMatchUpdate)
//       .subscribe((status) => {
//         console.log('Bet validation realtime subscription status:', status);
        
//         if (status === 'SUBSCRIBED') {
//           console.log('Bet validation realtime connected - listening for finished matches');
//         } else if (status === 'CLOSED') {
//           console.log('Bet validation realtime disconnected');
//         } else if (status === 'CHANNEL_ERROR') {
//           console.error('Bet validation realtime channel error');
//         }
//       });

//     // Nettoyage lors du démontage
//     return () => {
//       if (channelRef.current) {
//         console.log('Cleaning up bet validation realtime subscription');
//         supabase.removeChannel(channelRef.current);
//         channelRef.current = null;
//       }
//       // Nettoyer les refs
//       processingRef.current.clear();
//       processedMatchesRef.current.clear();
//     };
//   }, [handleMatchUpdate]);

//   // Fonction pour valider manuellement un match
//   const manualValidateMatch = useCallback(async (matchId: string) => {
//     try {
//       // Récupérer les détails du match
//       const { data: match, error: matchError } = await supabase
//         .from('matches')
//         .select('home_score, away_score, status')
//         .eq('id', matchId)
//         .single();

//       if (matchError) throw matchError;

//       if (match.status !== 'finished') {
//         throw new Error('Le match doit être terminé pour valider les paris');
//       }

//       if (typeof match.home_score !== 'number' || typeof match.away_score !== 'number') {
//         throw new Error('Les scores du match doivent être définis');
//       }

//       // Retirer de la liste des matches traités pour permettre le retraitement manuel
//       processedMatchesRef.current.delete(matchId);
      
//       await validateMatchBets(matchId, match.home_score, match.away_score);
//     } catch (error) {
//       console.error('Error in manual validation:', error);
//       toast({
//         title: "Erreur",
//         description: error instanceof Error ? error.message : "Impossible de valider manuellement les paris",
//         variant: "destructive"
//       });
//     }
//   }, [validateMatchBets, toast]);

//   return {
//     manualValidateMatch,
//     isProcessing: (matchId: string) => processingRef.current.has(matchId)
//   };
// };












// import { useEffect, useRef, useCallback } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { RealtimeChannel } from '@supabase/supabase-js';
// import { useToast } from '@/hooks/use-toast';

// interface BetValidationResult {
//   comboBetId: string;
//   result: 'won' | 'lost';
//   payout?: number;
//   userId: string;
// }

// export const useRealtimeBetValidation = (onBetsValidated?: (results: BetValidationResult[]) => void) => {
//   const { toast } = useToast();
//   const channelRef = useRef<RealtimeChannel | null>(null);
//   const processingRef = useRef<Set<string>>(new Set());
//   const processedMatchesRef = useRef<Set<string>>(new Set()); // Pour éviter le retraitement

//   // Fonction améliorée pour déterminer le résultat d'un pari avec support des tirs au but
//   const determineBetResult = useCallback((
//     prediction: string,
//     homeScore: number,
//     awayScore: number,
//     isPenaltyKick: boolean = false,
//     homePenaltyKick: number | null = null,
//     awayPenaltyKick: number | null = null
//   ): 'won' | 'lost' => {
    
//     // Pour les paris sur le match nul (X), on vérifie toujours le score normal
//     if (prediction === 'draw') {
//       return homeScore === awayScore ? 'won' : 'lost';
//     }

//     // Pour les paris sur la victoire (home ou away)
//     if (isPenaltyKick && homePenaltyKick !== null && awayPenaltyKick !== null) {
//       // Match décidé aux tirs au but - utiliser les scores de penalty
//       console.log(`Validating penalty kick result: ${homePenaltyKick} - ${awayPenaltyKick} (prediction: ${prediction})`);
      
//       if (homePenaltyKick > awayPenaltyKick) {
//         return prediction === 'home' ? 'won' : 'lost';
//       } else if (awayPenaltyKick > homePenaltyKick) {
//         return prediction === 'away' ? 'won' : 'lost';
//       } else {
//         // Cas d'égalité aux penalties (normalement impossible, mais par sécurité)
//         console.warn('Penalty tie detected - this should not happen');
//         return 'lost';
//       }
//     } else {
//       // Logique normale (match non décidé aux penalties)
//       if (homeScore > awayScore) {
//         return prediction === 'home' ? 'won' : 'lost';
//       } else if (awayScore > homeScore) {
//         return prediction === 'away' ? 'won' : 'lost';
//       } else {
//         // Match nul mais pas de penalties - tous les paris victoire perdent
//         return prediction === 'draw' ? 'won' : 'lost';
//       }
//     }
//   }, []);

//   // Fonction mise à jour pour récupérer les scores et infos penalty (CORRIGÉE)
//   const getMatchScore = async (matchId: string): Promise<{ 
//     homeScore: number; 
//     awayScore: number; 
//     isPenaltyKick: boolean; 
//     homePenaltyKick: number | null; 
//     awayPenaltyKick: number | null; 
//   } | null> => {
//     const { data, error } = await supabase
//       .from('matches')
//       .select('home_score, away_score, status, ispenaltykick, home_penaltykick, away_penaltykick') // CORRIGÉ: ispenaltykick (tout en minuscules)
//       .eq('id', matchId)
//       .single();

//     if (error || !data || data.status !== 'finished') {
//       console.warn(`Match ${matchId} not finished or error fetching score`, error);
//       return null;
//     }

//     return {
//       homeScore: data.home_score,
//       awayScore: data.away_score,
//       isPenaltyKick: data.ispenaltykick || false,
//       homePenaltyKick: data.home_penaltykick,
//       awayPenaltyKick: data.away_penaltykick,
//     };
//   };

//   const creditUser = async (userId: string, amount: number): Promise<void> => {
//     try {
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', userId)
//         .single();

//       if (walletError) throw walletError;

//       const { error: updateError } = await supabase
//         .from('wallets')
//         .update({ balance: wallet.balance + amount })
//         .eq('id', userId);

//       if (updateError) throw updateError;

//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([
//           {
//             user_id: userId,
//             amount,
//             type: 'bet_win',
//             description: `Gain automatique - Pari combiné gagné`,
//           },
//         ]);

//       if (transactionError) throw transactionError;

//     } catch (error) {
//       console.error('Erreur lors du crédit utilisateur :', error);
//       throw error;
//     }
//   };

//   // Fonction principale pour valider les paris combinés avec support penalty
//   const validateMatchComboBets = useCallback(async (
//     matchId: string, 
//     homeScore: number, 
//     awayScore: number,
//     isPenaltyKick: boolean = false,
//     homePenaltyKick: number | null = null,
//     awayPenaltyKick: number | null = null
//   ) => {
//     // Vérifier si ce match a déjà été traité
//     if (processedMatchesRef.current.has(matchId)) {
//       console.log(`Match ${matchId} already processed, skipping`);
//       return;
//     }

//     // Éviter le double traitement
//     if (processingRef.current.has(matchId)) {
//       console.log(`Match ${matchId} already being processed`);
//       return;
//     }

//     processingRef.current.add(matchId);

//     try {
//       const penaltyInfo = isPenaltyKick ? ` (TAB: ${homePenaltyKick}-${awayPenaltyKick})` : '';
//       console.log(`Auto-validating combo bets for match ${matchId} - Score: ${homeScore}-${awayScore}${penaltyInfo}`);

//       // Récupérer les combinaisons en attente qui ont au moins une ligne sur ce match
//       const { data: pendingComboBets, error: comboError } = await supabase
//         .from('combo_bets')
//         .select(`
//           id, 
//           amount, 
//           total_odds, 
//           user_id, 
//           status,
//           combo_bet_lines!inner(
//             id,
//             match_id, 
//             prediction, 
//             odds, 
//             result
//           )
//         `)
//         .eq('combo_bet_lines.match_id', matchId)
//         .eq('status', 'pending');

//       if (comboError) {
//         console.error('Erreur récupération combo_bets', comboError);
//         return;
//       }

//       if (!pendingComboBets || pendingComboBets.length === 0) {
//         console.log(`No pending combo bets found for match ${matchId}`);
//         processedMatchesRef.current.add(matchId);
//         return;
//       }

//       console.log(`Found ${pendingComboBets.length} combo bets to validate for this match`);

//       const validationResults: BetValidationResult[] = [];

//       // Maintenant, on doit récupérer tous les combos qui peuvent être entièrement validés
//       const { data: allPendingCombos, error: allCombosError } = await supabase
//         .from('combo_bets')
//         .select(`
//           id, 
//           amount, 
//           total_odds, 
//           user_id, 
//           status,
//           combo_bet_lines(
//             id,
//             match_id, 
//             prediction, 
//             odds, 
//             result
//           )
//         `)
//         .eq('status', 'pending');

//       if (allCombosError) {
//         console.error('Erreur récupération all combo_bets', allCombosError);
//         return;
//       }

//       // Filtrer les combos qui ont au moins une ligne sur le match qui vient de finir
//       const combosToCheck = allPendingCombos?.filter(combo => 
//         combo.combo_bet_lines.some(line => line.match_id === matchId)
//       ) || [];

//       for (const combo of combosToCheck) {
//         let comboWon = true;
//         let allMatchesFinished = true;

//         // Vérifier chaque sélection du combo
//         for (const selection of combo.combo_bet_lines) {
//           const matchScore = await getMatchScore(selection.match_id);
          
//           if (!matchScore) {
//             // Ce match n'est pas encore terminé
//             allMatchesFinished = false;
//             break;
//           }

//           const selResult = determineBetResult(
//             selection.prediction, 
//             matchScore.homeScore, 
//             matchScore.awayScore,
//             matchScore.isPenaltyKick,
//             matchScore.homePenaltyKick,
//             matchScore.awayPenaltyKick
//           );
          
//           if (selResult !== 'won') {
//             comboWon = false;
//             // Même si une sélection perd, on continue pour vérifier si tous les matchs sont finis
//           }
//         }

//         // Ne valider le combo que si tous les matchs sont terminés
//         if (!allMatchesFinished) {
//           console.log(`Combo ${combo.id} - Not all matches finished yet, skipping validation`);
//           continue;
//         }

//         const finalResult = comboWon ? 'won' : 'lost';
//         let payout = 0;

//         if (finalResult === 'won') {
//           payout = combo.amount * combo.total_odds;
//           await creditUser(combo.user_id, payout);
//         }

//         // Mettre à jour le pari combiné avec le résultat final
//         const { error: updateError } = await supabase
//           .from('combo_bets')
//           .update({
//             result: finalResult,
//             validated_at: new Date().toISOString(),
//             auto_validated: true,
//           })
//           .eq('id', combo.id)
//           .eq('status', 'pending'); // éviter double update

//         if (updateError) {
//           console.error(`Erreur mise à jour combo bet ${combo.id}:`, updateError);
//           continue;
//         }

//         // Log admin automatique
//         await supabase.rpc('log_admin_action', {
//           action_text: 'Validation automatique pari combiné',
//           details_json: {
//             combo_bet_id: combo.id,
//             result: finalResult,
//             payout,
//             auto_validated: true,
//             penalty_decision: isPenaltyKick,
//             trigger_match: matchId
//           }
//         });

//         validationResults.push({
//           comboBetId: combo.id,
//           result: finalResult,
//           payout: finalResult === 'won' ? payout : undefined,
//           userId: combo.user_id
//         });

//         console.log(`Combo bet ${combo.id} validated as ${finalResult} with payout ${payout}`);
//       }

//       // Marquer le match comme traité
//       processedMatchesRef.current.add(matchId);

//       // Notifier les résultats
//       if (validationResults.length > 0) {
//         const wonBets = validationResults.filter(r => r.result === 'won');
//         const lostBets = validationResults.filter(r => r.result === 'lost');
//         const totalPayout = wonBets.reduce((sum, bet) => sum + (bet.payout || 0), 0);

//         const penaltyText = isPenaltyKick ? " (décidé aux TAB)" : "";
//         toast({
//           title: "🎉 Validation automatique terminée",
//           description: `${wonBets.length} combo(s) gagné(s), ${lostBets.length} combo(s) perdu(s)${penaltyText}. Paiements: ${totalPayout.toFixed(0)} FCFA`,
//         });

//         // Callback optionnel pour informer le composant parent
//         if (onBetsValidated) {
//           onBetsValidated(validationResults);
//         }

//         console.log(`Auto-validation completed for match ${matchId}:`, {
//           won: wonBets.length,
//           lost: lostBets.length,
//           totalPayout,
//           isPenaltyKick
//         });
//       }

//     } catch (error) {
//       console.error('Erreur dans validateMatchComboBets:', error);
//       toast({
//         title: "Erreur de validation",
//         description: "Erreur lors de la validation automatique des paris combinés",
//         variant: "destructive",
//       });
//     } finally {
//       // Retirer le match de la liste de traitement
//       processingRef.current.delete(matchId);
//     }
//   }, [determineBetResult, toast, onBetsValidated]);

//   // Gestionnaire des changements de matches en temps réel (CORRIGÉ)
//   const handleMatchUpdate = useCallback((payload: any) => {
//     const { eventType, new: newRecord, old: oldRecord } = payload;

//     // Ne traiter que les mises à jour
//     if (eventType !== 'UPDATE') return;

//     // Vérifier si le match vient de passer à "finished" et a des scores valides
//     if (oldRecord?.status !== 'finished' && 
//         newRecord?.status === 'finished' &&
//         typeof newRecord.home_score === 'number' &&
//         typeof newRecord.away_score === 'number') {
      
//       console.log('Match finished detected:', {
//         matchId: newRecord.id,
//         homeScore: newRecord.home_score,
//         awayScore: newRecord.away_score,
//         isPenaltyKick: newRecord.ispenaltykick || false, // CORRIGÉ: ispenaltykick
//         homePenaltyKick: newRecord.home_penaltykick,
//         awayPenaltyKick: newRecord.away_penaltykick,
//         oldStatus: oldRecord?.status,
//         newStatus: newRecord?.status
//       });

//       // Petite pause pour éviter les conflits
//       setTimeout(() => {
//         validateMatchComboBets(
//           newRecord.id, 
//           newRecord.home_score, 
//           newRecord.away_score,
//           newRecord.ispenaltykick || false, // CORRIGÉ: ispenaltykick
//           newRecord.home_penaltykick,
//           newRecord.away_penaltykick
//         );
//       }, 1000);
//     }
//   }, [validateMatchComboBets]);

//   // Configuration de la subscription realtime
//   useEffect(() => {
//     // Nettoyer l'ancien canal s'il existe
//     if (channelRef.current) {
//       supabase.removeChannel(channelRef.current);
//     }

//     // Créer un nouveau canal pour écouter les changements de matches
//     channelRef.current = supabase
//       .channel('bet-validation-matches')
//       .on('postgres_changes', {
//         event: 'UPDATE',
//         schema: 'public',
//         table: 'matches'
//       }, handleMatchUpdate)
//       .subscribe((status) => {
//         console.log('Bet validation realtime subscription status:', status);
        
//         if (status === 'SUBSCRIBED') {
//           console.log('Bet validation realtime connected - listening for finished matches');
//         } else if (status === 'CLOSED') {
//           console.log('Bet validation realtime disconnected');
//         } else if (status === 'CHANNEL_ERROR') {
//           console.error('Bet validation realtime channel error');
//         }
//       });

//     // Nettoyage lors du démontage
//     return () => {
//       if (channelRef.current) {
//         console.log('Cleaning up bet validation realtime subscription');
//         supabase.removeChannel(channelRef.current);
//         channelRef.current = null;
//       }
//       // Nettoyer les refs
//       processingRef.current.clear();
//       processedMatchesRef.current.clear();
//     };
//   }, [handleMatchUpdate]);

//   // Fonction pour valider manuellement un match
//   const manualValidateMatch = useCallback(async (matchId: string) => {
//     try {
//       // Récupérer les détails du match avec les infos penalty
//       const matchScore = await getMatchScore(matchId);
      
//       if (!matchScore) {
//         throw new Error('Impossible de récupérer les informations du match');
//       }

//       // Retirer de la liste des matches traités pour permettre le retraitement manuel
//       processedMatchesRef.current.delete(matchId);
      
//       await validateMatchComboBets(
//         matchId, 
//         matchScore.homeScore, 
//         matchScore.awayScore,
//         matchScore.isPenaltyKick,
//         matchScore.homePenaltyKick,
//         matchScore.awayPenaltyKick
//       );
//     } catch (error) {
//       console.error('Error in manual validation:', error);
//       toast({
//         title: "Erreur",
//         description: error instanceof Error ? error.message : "Impossible de valider manuellement les paris",
//         variant: "destructive"
//       });
//     }
//   }, [validateMatchComboBets, toast]);

//   return {
//     manualValidateMatch,
//     isProcessing: (matchId: string) => processingRef.current.has(matchId)
//   };
// };