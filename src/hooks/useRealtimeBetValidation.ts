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

import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';

interface BetValidationResult {
  betId: string;
  result: 'won' | 'lost';
  payout?: number;
  userId: string;
}

export const useRealtimeBetValidation = (onBetsValidated?: (results: BetValidationResult[]) => void) => {
  const { toast } = useToast();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const processingRef = useRef<Set<string>>(new Set());
  const processedMatchesRef = useRef<Set<string>>(new Set()); // Pour éviter le retraitement

  // Fonction pour déterminer le résultat d'un pari
  const determineBetResult = useCallback((
    prediction: string,
    homeScore: number,
    awayScore: number
  ): 'won' | 'lost' => {
    if (homeScore > awayScore) {
      return prediction === 'home' ? 'won' : 'lost';
    } else if (awayScore > homeScore) {
      return prediction === 'away' ? 'won' : 'lost';
    } else {
      return prediction === 'draw' ? 'won' : 'lost';
    }
  }, []);

  // Fonction pour traiter les gains d'un pari gagné
  const processBetWin = useCallback(async (bet: any): Promise<number> => {
    const payout = bet.amount * bet.odds;
    
    try {
      // Récupérer le solde actuel du portefeuille
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('balance')
        .eq('id', bet.user_id)
        .single();

      if (walletError) throw walletError;

      // Mettre à jour le solde du portefeuille
      const { error: updateError } = await supabase
        .from('wallets')
        .update({ balance: wallet.balance + payout })
        .eq('id', bet.user_id);

      if (updateError) throw updateError;

      // Enregistrer la transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: bet.user_id,
          amount: payout,
          type: 'bet_win',
          match_id: bet.match_id,
          description: `Gain automatique - Pari gagné`
        }]);

      if (transactionError) throw transactionError;

      return payout;
    } catch (error) {
      console.error('Error processing bet win payout:', error);
      throw error;
    }
  }, []);

  // Fonction pour valider automatiquement tous les paris d'un match
  const validateMatchBets = useCallback(async (matchId: string, homeScore: number, awayScore: number) => {
    // Vérifier si ce match a déjà été traité
    if (processedMatchesRef.current.has(matchId)) {
      console.log(`Match ${matchId} already processed, skipping`);
      return;
    }

    // Éviter le double traitement
    if (processingRef.current.has(matchId)) {
      console.log(`Match ${matchId} already being processed`);
      return;
    }

    processingRef.current.add(matchId);

    try {
      console.log(`Auto-validating bets for match ${matchId} - Score: ${homeScore}-${awayScore}`);

      // Récupérer tous les paris en attente pour ce match
      const { data: pendingBets, error: betsError } = await supabase
        .from('bets')
        .select('*')
        .eq('match_id', matchId)
        .eq('result', 'pending');

      if (betsError) {
        console.error('Error fetching pending bets:', betsError);
        return;
      }

      if (!pendingBets || pendingBets.length === 0) {
        console.log(`No pending bets found for match ${matchId}`);
        processedMatchesRef.current.add(matchId); // Marquer comme traité même sans paris
        return;
      }

      console.log(`Found ${pendingBets.length} pending bets to validate`);

      const validationResults: BetValidationResult[] = [];

      // Traiter chaque pari séquentiellement pour éviter les conflits
      for (const bet of pendingBets) {
        try {
          const result = determineBetResult(bet.prediction, homeScore, awayScore);
          
          console.log(`Processing bet ${bet.id}: prediction=${bet.prediction}, result=${result}`);

          let payout = 0;

          // Si le pari est gagné, traiter le paiement
          if (result === 'won') {
            payout = await processBetWin(bet);
          }

          // Mettre à jour le statut du pari
          const { error: updateError } = await supabase
            .from('bets')
            .update({ 
              result,
              validated_at: new Date().toISOString(),
              auto_validated: true
            })
            .eq('id', bet.id)
            .eq('result', 'pending'); // Double vérification pour éviter les doublons

          if (updateError) {
            console.error(`Error updating bet ${bet.id}:`, updateError);
            continue;
          }

          // Enregistrer l'action admin automatique
          await supabase.rpc('log_admin_action', {
            action_text: 'Validation automatique d\'un pari',
            details_json: { 
              bet_id: bet.id, 
              result, 
              match_id: matchId,
              payout: result === 'won' ? payout : 0,
              auto_validated: true
            }
          });

          validationResults.push({
            betId: bet.id,
            result,
            payout: result === 'won' ? payout : undefined,
            userId: bet.user_id
          });

        } catch (error) {
          console.error(`Error processing bet ${bet.id}:`, error);
        }
      }

      // Marquer le match comme traité
      processedMatchesRef.current.add(matchId);

      // Notifier les résultats
      if (validationResults.length > 0) {
        const wonBets = validationResults.filter(r => r.result === 'won');
        const lostBets = validationResults.filter(r => r.result === 'lost');
        const totalPayout = wonBets.reduce((sum, bet) => sum + (bet.payout || 0), 0);

        toast({
          title: "🎉 Validation automatique terminée",
          description: `${wonBets.length} gagné(s), ${lostBets.length} perdu(s). Paiements: ${totalPayout.toFixed(0)} FCFA`,
        });

        // Callback optionnel pour informer le composant parent
        if (onBetsValidated) {
          onBetsValidated(validationResults);
        }

        console.log(`Auto-validation completed for match ${matchId}:`, {
          won: wonBets.length,
          lost: lostBets.length,
          totalPayout
        });
      }

    } catch (error) {
      console.error('Error in validateMatchBets:', error);
      toast({
        title: "Erreur de validation",
        description: "Erreur lors de la validation automatique des paris",
        variant: "destructive"
      });
    } finally {
      // Retirer le match de la liste de traitement
      processingRef.current.delete(matchId);
    }
  }, [determineBetResult, processBetWin, toast, onBetsValidated]);

  // Gestionnaire des changements de matches en temps réel
  const handleMatchUpdate = useCallback((payload: any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    // Ne traiter que les mises à jour
    if (eventType !== 'UPDATE') return;

    // Vérifier si le match vient de passer à "finished" et a des scores valides
    if (oldRecord?.status !== 'finished' && 
        newRecord?.status === 'finished' &&
        typeof newRecord.home_score === 'number' &&
        typeof newRecord.away_score === 'number') {
      
      console.log('Match finished detected:', {
        matchId: newRecord.id,
        homeScore: newRecord.home_score,
        awayScore: newRecord.away_score,
        oldStatus: oldRecord?.status,
        newStatus: newRecord?.status
      });

      // Petite pause pour éviter les conflits
      setTimeout(() => {
        validateMatchBets(newRecord.id, newRecord.home_score, newRecord.away_score);
      }, 1000);
    }
  }, [validateMatchBets]);

  // Configuration de la subscription realtime
  useEffect(() => {
    // Nettoyer l'ancien canal s'il existe
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    // Créer un nouveau canal pour écouter les changements de matches
    channelRef.current = supabase
      .channel('bet-validation-matches')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'matches'
      }, handleMatchUpdate)
      .subscribe((status) => {
        console.log('Bet validation realtime subscription status:', status);
        
        if (status === 'SUBSCRIBED') {
          console.log('Bet validation realtime connected - listening for finished matches');
        } else if (status === 'CLOSED') {
          console.log('Bet validation realtime disconnected');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('Bet validation realtime channel error');
        }
      });

    // Nettoyage lors du démontage
    return () => {
      if (channelRef.current) {
        console.log('Cleaning up bet validation realtime subscription');
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      // Nettoyer les refs
      processingRef.current.clear();
      processedMatchesRef.current.clear();
    };
  }, [handleMatchUpdate]);

  // Fonction pour valider manuellement un match
  const manualValidateMatch = useCallback(async (matchId: string) => {
    try {
      // Récupérer les détails du match
      const { data: match, error: matchError } = await supabase
        .from('matches')
        .select('home_score, away_score, status')
        .eq('id', matchId)
        .single();

      if (matchError) throw matchError;

      if (match.status !== 'finished') {
        throw new Error('Le match doit être terminé pour valider les paris');
      }

      if (typeof match.home_score !== 'number' || typeof match.away_score !== 'number') {
        throw new Error('Les scores du match doivent être définis');
      }

      // Retirer de la liste des matches traités pour permettre le retraitement manuel
      processedMatchesRef.current.delete(matchId);
      
      await validateMatchBets(matchId, match.home_score, match.away_score);
    } catch (error) {
      console.error('Error in manual validation:', error);
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de valider manuellement les paris",
        variant: "destructive"
      });
    }
  }, [validateMatchBets, toast]);

  return {
    manualValidateMatch,
    isProcessing: (matchId: string) => processingRef.current.has(matchId)
  };
};