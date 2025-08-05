// // // // import { useState, useEffect, useRef } from 'react';
// // // // import { supabase } from '@/integrations/supabase/client';
// // // // import { RealtimeChannel } from '@supabase/supabase-js';
// // // // import { type Match } from '@/data/mockMatches';

// // // // export const useRealtimeMatches = () => {
// // // //   const [matches, setMatches] = useState<Match[]>([]);
// // // //   const [loading, setLoading] = useState(true);
// // // //   const [error, setError] = useState<string | null>(null);
// // // //   const channelRef = useRef<RealtimeChannel | null>(null);

// // // //   const transformMatch = (match: any): Match => {
// // // //     const matchDate = new Date(match.start_time);
// // // //     let startTime = '';
    
// // // //     if (match.status === 'upcoming') {
// // // //       startTime = matchDate.toLocaleString('fr-FR', {
// // // //         day: '2-digit',
// // // //         month: '2-digit',
// // // //         hour: '2-digit',
// // // //         minute: '2-digit'
// // // //       });
// // // //     } else if (match.status === 'finished') {
// // // //       startTime = matchDate.toLocaleDateString('fr-FR', {
// // // //         day: '2-digit',
// // // //         month: '2-digit'
// // // //       });
// // // //     } else {
// // // //       startTime = matchDate.toLocaleTimeString('fr-FR', {
// // // //         hour: '2-digit',
// // // //         minute: '2-digit'
// // // //       });
// // // //     }

// // // //     return {
// // // //       id: match.id,
// // // //       homeTeam: match.home_team_rel?.name || match.home_team,
// // // //       awayTeam: match.away_team_rel?.name || match.away_team,
// // // //       homeTeamLogo: match.home_team_rel?.logo_url,
// // // //       awayTeamLogo: match.away_team_rel?.logo_url,
// // // //       homeScore: match.home_score,
// // // //       awayScore: match.away_score,
// // // //       status: match.status as "upcoming" | "live" | "finished",
// // // //       startTime,
// // // //       minute: match.minute,
// // // //       leagueName: match.league_name || "Championnat National",
// // // //       odds: match.odds_home && match.odds_draw && match.odds_away ? {
// // // //         home: Number(match.odds_home),
// // // //         draw: Number(match.odds_draw),
// // // //         away: Number(match.odds_away)
// // // //       } : undefined,
// // // //       originalStartTime: match.start_time
// // // //     };
// // // //   };

// // // //   const fetchMatches = async () => {
// // // //     try {
// // // //       setLoading(true);
// // // //       setError(null);
      
// // // //       const { data, error } = await supabase
// // // //         .from('matches')
// // // //         .select(`
// // // //           *,
// // // //           home_team_rel:teams!matches_home_team_id_fkey(name, logo_url),
// // // //           away_team_rel:teams!matches_away_team_id_fkey(name, logo_url)
// // // //         `)
// // // //         .order('start_time', { ascending: true });

// // // //       if (error) {
// // // //         console.error('Error fetching matches:', error);
// // // //         setError('Impossible de charger les matchs. Veuillez réessayer.');
// // // //         return;
// // // //       }

// // // //       const transformedMatches = (data || []).map(transformMatch);
// // // //       setMatches(transformedMatches);
// // // //     } catch (err) {
// // // //       console.error('Error fetching matches:', err);
// // // //       setError('Une erreur est survenue lors du chargement des matchs.');
// // // //     } finally {
// // // //       setLoading(false);
// // // //     }
// // // //   };

// // // //   useEffect(() => {
// // // //     fetchMatches();

// // // //     // Set up realtime subscription
// // // //     const setupRealtimeSubscription = () => {
// // // //       if (channelRef.current) {
// // // //         supabase.removeChannel(channelRef.current);
// // // //       }

// // // //       channelRef.current = supabase
// // // //         .channel('all-matches-changes')
// // // //         .on('postgres_changes', {
// // // //           event: '*',
// // // //           schema: 'public',
// // // //           table: 'matches'
// // // //         }, (payload) => {
// // // //           console.log('Matches table changed:', payload);
          
// // // //           if (payload.eventType === 'INSERT') {
// // // //             // Fetch the complete match data with relations
// // // //             supabase
// // // //               .from('matches')
// // // //               .select(`
// // // //                 *,
// // // //                 home_team_rel:teams!matches_home_team_id_fkey(name, logo_url),
// // // //                 away_team_rel:teams!matches_away_team_id_fkey(name, logo_url)
// // // //               `)
// // // //               .eq('id', payload.new.id)
// // // //               .single()
// // // //               .then(({ data }) => {
// // // //                 if (data) {
// // // //                   const newMatch = transformMatch(data);
// // // //                   setMatches(prev => [...prev, newMatch].sort((a, b) => 
// // // //                     new Date(a.originalStartTime || a.startTime).getTime() - 
// // // //                     new Date(b.originalStartTime || b.startTime).getTime()
// // // //                   ));
// // // //                 }
// // // //               });
// // // //           } else if (payload.eventType === 'UPDATE') {
// // // //             setMatches(prev => prev.map(match => 
// // // //               match.id === payload.new.id 
// // // //                 ? {
// // // //                     ...match,
// // // //                     homeScore: payload.new.home_score,
// // // //                     awayScore: payload.new.away_score,
// // // //                     status: payload.new.status as "upcoming" | "live" | "finished",
// // // //                     minute: payload.new.minute
// // // //                   }
// // // //                 : match
// // // //             ));
// // // //           } else if (payload.eventType === 'DELETE') {
// // // //             setMatches(prev => prev.filter(match => match.id !== payload.old.id));
// // // //           }
// // // //         })
// // // //         .subscribe();
// // // //     };

// // // //     setupRealtimeSubscription();

// // // //     return () => {
// // // //       if (channelRef.current) {
// // // //         supabase.removeChannel(channelRef.current);
// // // //         channelRef.current = null;
// // // //       }
// // // //     };
// // // //   }, []);

// // // //   return { matches, loading, error, refetch: fetchMatches };
// // // // };


// // // import { useEffect, useState } from 'react';
// // // import { supabase } from '@/integrations/supabase/client';
// // // import { RealtimeChannel } from '@supabase/supabase-js';

// // // interface Match {
// // //   id: string;
// // //   homeTeam: string;
// // //   awayTeam: string;
// // //   homeTeamLogo?: string;
// // //   awayTeamLogo?: string;
// // //   homeScore?: number;
// // //   awayScore?: number;
// // //   status: "upcoming" | "live" | "finished";
// // //   startTime: string;
// // //   odds?: {
// // //     home: number;
// // //     draw: number;
// // //     away: number;
// // //   };
// // //   minute?: number;
// // //   leagueName: string;
// // //   originalStartTime?: string;

// // // }

// // // export const useRealtimeMatches = (initialMatches: Match[] = []) => {
// // //   const [matches, setMatches] = useState<Match[]>(initialMatches);
// // //   const [isConnected, setIsConnected] = useState(false);

// // //   useEffect(() => {
// // //     let channel: RealtimeChannel;

// // //     const setupRealtimeSubscription = () => {
// // //       channel = supabase
// // //         .channel('matches-channel')
// // //         .on(
// // //           'postgres_changes',
// // //           {
// // //             event: '*', // Écouter tous les événements (INSERT, UPDATE, DELETE)
// // //             schema: 'public',
// // //             table: 'matches'
// // //           },
// // //           (payload) => {
// // //             console.log('Realtime update received:', payload);
// // //             handleRealtimeUpdate(payload);
// // //           }
// // //         )
// // //         .subscribe((status) => {
// // //           console.log('Subscription status:', status);
// // //           setIsConnected(status === 'SUBSCRIBED');
// // //         });
// // //     };

// // //     const handleRealtimeUpdate = (payload: any) => {
// // //       const { eventType, new: newRecord, old: oldRecord } = payload;

// // //       setMatches(prevMatches => {
// // //         switch (eventType) {
// // //           case 'INSERT':
// // //             // Nouveau match ajouté
// // //             return [...prevMatches, newRecord];
            
// // //           case 'UPDATE':
// // //             // Match mis à jour (scores, statut, etc.)
// // //             return prevMatches.map(match => 
// // //               match.id === newRecord.id 
// // //                 ? { ...match, ...newRecord }
// // //                 : match
// // //             );
            
// // //           case 'DELETE':
// // //             // Match supprimé
// // //             return prevMatches.filter(match => match.id !== oldRecord.id);
            
// // //           default:
// // //             return prevMatches;
// // //         }
// // //       });
// // //     };

// // //     setupRealtimeSubscription();

// // //     // Cleanup
// // //     return () => {
// // //       if (channel) {
// // //         supabase.removeChannel(channel);
// // //       }
// // //     };
// // //   }, []);

// // //   return { matches, isConnected, setMatches };
// // // };


// // import { useEffect, useState, useCallback } from 'react';
// // import { supabase } from '@/integrations/supabase/client';
// // import { RealtimeChannel } from '@supabase/supabase-js';
// // import { useToast } from '@/hooks/use-toast';

// // interface Match {
// //   id: string;
// //   home_team: string;
// //   away_team: string;
// //   home_team_id: string | null;
// //   away_team_id: string | null;
// //   home_score: number;
// //   away_score: number;
// //   status: string;
// //   start_time: string;
// //   odds_home: number | null;
// //   odds_draw: number | null;
// //   odds_away: number | null;
// //   created_at?: string;
// //   updated_at?: string;
// //   home_team_rel?: { name: string };
// //   away_team_rel?: { name: string };
// // }

// // interface UseRealtimeMatchesReturn {
// //   matches: Match[];
// //   setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
// //   realtimeConnected: boolean;
// //   reconnectAttempts: number;
// //   reconnectToRealtime: () => void;
// //   cleanup: () => void;
// // }

// // export const useRealtimeMatches = (initialMatches: Match[] = []): UseRealtimeMatchesReturn => {
// //   const [matches, setMatches] = useState<Match[]>(initialMatches);
// //   const [realtimeConnected, setRealtimeConnected] = useState(false);
// //   const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);
// //   const [reconnectAttempts, setReconnectAttempts] = useState(0);
// //   const { toast } = useToast();

// //   // Fonction pour récupérer les données complètes d'un match avec les relations
// //   const fetchCompleteMatch = useCallback(async (matchId: string): Promise<Match | null> => {
// //     try {
// //       const { data, error } = await supabase
// //         .from('matches')
// //         .select(`
// //           *,
// //           home_team_rel:teams!matches_home_team_id_fkey(name),
// //           away_team_rel:teams!matches_away_team_id_fkey(name)
// //         `)
// //         .eq('id', matchId)
// //         .single();

// //       if (error) {
// //         console.error('Error fetching complete match:', error);
// //         return null;
// //       }

// //       return data;
// //     } catch (error) {
// //       console.error('Error in fetchCompleteMatch:', error);
// //       return null;
// //     }
// //   }, []);

// //   // Gestionnaire des événements realtime
// //   const handleRealtimeUpdate = useCallback((payload: any) => {
// //     console.log('Admin: Match changed:', payload);
    
// //     const { eventType, new: newRecord, old: oldRecord } = payload;

// //     switch (eventType) {
// //       case 'INSERT':
// //         // Nouveau match ajouté - récupérer les données complètes avec relations
// //         fetchCompleteMatch(newRecord.id).then((completeMatch) => {
// //           if (completeMatch) {
// //             setMatches(prev => {
// //               // Éviter les doublons
// //               const exists = prev.some(match => match.id === completeMatch.id);
// //               if (exists) return prev;
              
// //               // Ajouter et trier par date
// //               const newMatches = [completeMatch, ...prev];
// //               return newMatches.sort((a, b) => 
// //                 new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
// //               );
// //             });
            
// //             toast({
// //               title: "Nouveau match ajouté",
// //               description: `${completeMatch.home_team_rel?.name || completeMatch.home_team} vs ${completeMatch.away_team_rel?.name || completeMatch.away_team}`,
// //             });
// //           }
// //         });
// //         break;

// //       case 'UPDATE':
// //         setMatches(prev => prev.map(match => {
// //           if (match.id === newRecord.id) {
// //             // Fusionner les nouvelles données avec les données existantes (garder les relations)
// //             return {
// //               ...match,
// //               ...newRecord,
// //               // Préserver les relations si elles existent déjà
// //               home_team_rel: match.home_team_rel,
// //               away_team_rel: match.away_team_rel
// //             };
// //           }
// //           return match;
// //         }));

// //         // Notifications pour les changements importants
// //         if (oldRecord && newRecord) {
// //           // Score mis à jour
// //           if (oldRecord.home_score !== newRecord.home_score || 
// //               oldRecord.away_score !== newRecord.away_score) {
// //             toast({
// //               title: "Score mis à jour",
// //               description: `${newRecord.home_score} - ${newRecord.away_score}`,
// //             });
// //           }
          
// //           // Statut modifié
// //           if (oldRecord.status !== newRecord.status) {
// //             const statusText = newRecord.status === 'live' ? 'commencé' : 
// //                              newRecord.status === 'finished' ? 'terminé' : 'programmé';
// //             toast({
// //               title: "Statut modifié",
// //               description: `Match ${statusText}`,
// //             });
// //           }

// //           // Cotes mises à jour
// //           if (oldRecord.odds_home !== newRecord.odds_home || 
// //               oldRecord.odds_draw !== newRecord.odds_draw || 
// //               oldRecord.odds_away !== newRecord.odds_away) {
// //             toast({
// //               title: "Cotes mises à jour",
// //               description: "Les cotes du match ont été modifiées",
// //             });
// //           }
// //         }
// //         break;

// //       case 'DELETE':
// //         setMatches(prev => prev.filter(match => match.id !== oldRecord.id));
// //         toast({
// //           title: "Match supprimé",
// //           description: "Le match a été supprimé avec succès",
// //         });
// //         break;

// //       default:
// //         console.warn('Unknown realtime event:', eventType);
// //     }
// //   }, [fetchCompleteMatch, toast]);

// //   // Configuration de la subscription realtime
// //   const setupRealtimeSubscription = useCallback(() => {
// //     // Nettoyer l'ancien canal s'il existe
// //     if (realtimeChannel) {
// //       supabase.removeChannel(realtimeChannel);
// //     }

// //     const channel = supabase
// //       .channel('admin-matches-changes')
// //       .on('postgres_changes', {
// //         event: '*', // Écouter tous les événements (INSERT, UPDATE, DELETE)
// //         schema: 'public',
// //         table: 'matches'
// //       }, handleRealtimeUpdate)
// //       .subscribe((status) => {
// //         console.log('Realtime subscription status:', status);
        
// //         if (status === 'SUBSCRIBED') {
// //           setRealtimeConnected(true);
// //           setReconnectAttempts(0);
// //           console.log('Admin matches realtime connected');
// //         } else if (status === 'CLOSED') {
// //           setRealtimeConnected(false);
// //           console.log('Admin matches realtime disconnected');
          
// //           // Tentative de reconnexion automatique (max 5 tentatives)
// //           if (reconnectAttempts < 5) {
// //             setTimeout(() => {
// //               console.log(`Attempting to reconnect... (${reconnectAttempts + 1}/5)`);
// //               setReconnectAttempts(prev => prev + 1);
// //               setupRealtimeSubscription();
// //             }, 5000 * (reconnectAttempts + 1)); // Délai progressif
// //           } else {
// //             toast({
// //               title: "Connexion temps réel perdue",
// //               description: "Impossible de se reconnecter. Rafraîchissez la page.",
// //               variant: "destructive"
// //             });
// //           }
// //         } else if (status === 'CHANNEL_ERROR') {
// //           setRealtimeConnected(false);
// //           console.error('Realtime channel error');
// //         }
// //       });

// //     setRealtimeChannel(channel);
// //   }, [handleRealtimeUpdate, reconnectAttempts, realtimeChannel, toast]);

// //   // Fonction pour reconnecter manuellement
// //   const reconnectToRealtime = useCallback(() => {
// //     setReconnectAttempts(0);
// //     setupRealtimeSubscription();
// //   }, [setupRealtimeSubscription]);

// //   // Fonction de nettoyage
// //   const cleanup = useCallback(() => {
// //     if (realtimeChannel) {
// //       console.log('Cleaning up realtime subscription');
// //       supabase.removeChannel(realtimeChannel);
// //       setRealtimeChannel(null);
// //       setRealtimeConnected(false);
// //     }
// //   }, [realtimeChannel]);

// //   // Initialisation de la subscription
// //   useEffect(() => {
// //     // Initialiser les matches si fournis
// //     if (initialMatches.length > 0) {
// //       setMatches(initialMatches);
// //     }

// //     // Configurer la subscription realtime
// //     setupRealtimeSubscription();

// //     // Nettoyage lors du démontage
// //     return cleanup;
// //   }, []); // Dépendances vides pour éviter les re-subscriptions

// //   // Mettre à jour les matches quand initialMatches change
// //   useEffect(() => {
// //     if (initialMatches.length > 0) {
// //       setMatches(initialMatches);
// //     }
// //   }, [initialMatches]);

// //   return {
// //     matches,
// //     setMatches,
// //     realtimeConnected,
// //     reconnectAttempts,
// //     reconnectToRealtime,
// //     cleanup
// //   };
// // };

// import { useEffect, useState, useCallback, useRef } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { RealtimeChannel } from '@supabase/supabase-js';
// import { useToast } from '@/hooks/use-toast';

// interface Match {
//   id: string;
//   home_team: string;
//   away_team: string;
//   home_team_id: string | null;
//   away_team_id: string | null;
//   home_score: number;
//   away_score: number;
//   status: string;
//   start_time: string;
//   odds_home: number | null;
//   odds_draw: number | null;
//   odds_away: number | null;
//   created_at?: string;
//   updated_at?: string;
//   home_team_rel?: { name: string };
//   away_team_rel?: { name: string };
// }

// interface UseRealtimeMatchesReturn {
//   matches: Match[];
//   setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
//   realtimeConnected: boolean;
//   reconnectAttempts: number;
//   reconnectToRealtime: () => void;
//   cleanup: () => void;
// }

// export const useRealtimeMatches = (initialMatches: Match[] = []): UseRealtimeMatchesReturn => {
//   const [matches, setMatches] = useState<Match[]>(initialMatches);
//   const [realtimeConnected, setRealtimeConnected] = useState(false);
//   const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);
//   const [reconnectAttempts, setReconnectAttempts] = useState(0);
//   const { toast } = useToast();

//   // Refs pour maintenir les timers et éviter les fuites mémoire
//   const heartbeatInterval = useRef<NodeJS.Timeout | null>(null);
//   const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
//   const visibilityChangeHandler = useRef<(() => void) | null>(null);
//   const connectionCheckInterval = useRef<NodeJS.Timeout | null>(null);

//   // Fonction pour récupérer les données complètes d'un match avec les relations
//   const fetchCompleteMatch = useCallback(async (matchId: string): Promise<Match | null> => {
//     try {
//       const { data, error } = await supabase
//         .from('matches')
//         .select(`
//           *,
//           home_team_rel:teams!matches_home_team_id_fkey(name),
//           away_team_rel:teams!matches_away_team_id_fkey(name)
//         `)
//         .eq('id', matchId)
//         .single();

//       if (error) {
//         console.error('Error fetching complete match:', error);
//         return null;
//       }

//       return data;
//     } catch (error) {
//       console.error('Error in fetchCompleteMatch:', error);
//       return null;
//     }
//   }, []);

//   // Fonction heartbeat pour maintenir la connexion active
//   const sendHeartbeat = useCallback(() => {
//     if (realtimeChannel && realtimeConnected) {
//       // Envoyer un ping pour maintenir la connexion
//       realtimeChannel.send({
//         type: 'broadcast',
//         event: 'heartbeat',
//         payload: { timestamp: Date.now() }
//       });
//       console.log('Heartbeat sent');
//     }
//   }, [realtimeChannel, realtimeConnected]);

//   // Vérifier l'état de la connexion
//   const checkConnectionHealth = useCallback(() => {
//     if (realtimeChannel) {
//       const state = realtimeChannel.state;
//       console.log('Connection state:', state);
      
//       if (state === 'closed' || state === 'errored') {
//         console.log('Connection unhealthy, attempting reconnection...');
//         setRealtimeConnected(false);
//         setupRealtimeSubscription();
//       }
//     }
//   }, [realtimeChannel]);

//   // Gestionnaire des événements realtime
//   const handleRealtimeUpdate = useCallback((payload: any) => {
//     console.log('Admin: Match changed:', payload);
    
//     const { eventType, new: newRecord, old: oldRecord } = payload;

//     switch (eventType) {
//       case 'INSERT':
//         fetchCompleteMatch(newRecord.id).then((completeMatch) => {
//           if (completeMatch) {
//             setMatches(prev => {
//               const exists = prev.some(match => match.id === completeMatch.id);
//               if (exists) return prev;
              
//               const newMatches = [completeMatch, ...prev];
//               return newMatches.sort((a, b) => 
//                 new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
//               );
//             });
            
//             toast({
//               title: "Nouveau match ajouté",
//               description: `${completeMatch.home_team_rel?.name || completeMatch.home_team} vs ${completeMatch.away_team_rel?.name || completeMatch.away_team}`,
//             });
//           }
//         });
//         break;

//       case 'UPDATE':
//         setMatches(prev => prev.map(match => {
//           if (match.id === newRecord.id) {
//             return {
//               ...match,
//               ...newRecord,
//               home_team_rel: match.home_team_rel,
//               away_team_rel: match.away_team_rel
//             };
//           }
//           return match;
//         }));

//         if (oldRecord && newRecord) {
//           if (oldRecord.home_score !== newRecord.home_score || 
//               oldRecord.away_score !== newRecord.away_score) {
//             toast({
//               title: "Score mis à jour",
//               description: `${newRecord.home_score} - ${newRecord.away_score}`,
//             });
//           }
          
//           if (oldRecord.status !== newRecord.status) {
//             const statusText = newRecord.status === 'live' ? 'commencé' : 
//                              newRecord.status === 'finished' ? 'terminé' : 'programmé';
//             toast({
//               title: "Statut modifié",
//               description: `Match ${statusText}`,
//             });
//           }

//           if (oldRecord.odds_home !== newRecord.odds_home || 
//               oldRecord.odds_draw !== newRecord.odds_draw || 
//               oldRecord.odds_away !== newRecord.odds_away) {
//             toast({
//               title: "Cotes mises à jour",
//               description: "Les cotes du match ont été modifiées",
//             });
//           }
//         }
//         break;

//       case 'DELETE':
//         setMatches(prev => prev.filter(match => match.id !== oldRecord.id));
//         toast({
//           title: "Match supprimé",
//           description: "Le match a été supprimé avec succès",
//         });
//         break;

//       default:
//         console.warn('Unknown realtime event:', eventType);
//     }
//   }, [fetchCompleteMatch, toast]);

//   // Configuration de la subscription realtime avec retry amélioré
//   const setupRealtimeSubscription = useCallback(() => {
//     // Nettoyer les anciens timers
//     if (heartbeatInterval.current) {
//       clearInterval(heartbeatInterval.current);
//       heartbeatInterval.current = null;
//     }
//     if (reconnectTimeout.current) {
//       clearTimeout(reconnectTimeout.current);
//       reconnectTimeout.current = null;
//     }
//     if (connectionCheckInterval.current) {
//       clearInterval(connectionCheckInterval.current);
//       connectionCheckInterval.current = null;
//     }

//     // Nettoyer l'ancien canal s'il existe
//     if (realtimeChannel) {
//       supabase.removeChannel(realtimeChannel);
//     }

//     console.log('Setting up realtime subscription...');

//     const channel = supabase
//       .channel('admin-matches-changes', {
//         config: {
//           // Configuration pour maintenir la connexion
//           presence: { key: 'user-presence' },
//           broadcast: { self: true }
//         }
//       })
//       .on('postgres_changes', {
//         event: '*',
//         schema: 'public',
//         table: 'matches'
//       }, handleRealtimeUpdate)
//       .subscribe((status) => {
//         console.log('Realtime subscription status:', status);
        
//         if (status === 'SUBSCRIBED') {
//           setRealtimeConnected(true);
//           setReconnectAttempts(0);
//           console.log('Admin matches realtime connected');
          
//           // Démarrer le heartbeat toutes les 30 secondes
//           heartbeatInterval.current = setInterval(sendHeartbeat, 30000);
          
//           // Vérifier l'état de la connexion toutes les 60 secondes
//           connectionCheckInterval.current = setInterval(checkConnectionHealth, 60000);
          
//         } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
//           setRealtimeConnected(false);
//           console.log('Admin matches realtime disconnected, status:', status);
          
//           // Nettoyer les intervals
//           if (heartbeatInterval.current) {
//             clearInterval(heartbeatInterval.current);
//             heartbeatInterval.current = null;
//           }
//           if (connectionCheckInterval.current) {
//             clearInterval(connectionCheckInterval.current);
//             connectionCheckInterval.current = null;
//           }
          
//           // Tentative de reconnexion automatique avec backoff exponentiel
//           if (reconnectAttempts < 10) { // Augmenté à 10 tentatives
//             const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000); // Max 30 secondes
            
//             console.log(`Attempting to reconnect in ${delay}ms... (${reconnectAttempts + 1}/10)`);
            
//             reconnectTimeout.current = setTimeout(() => {
//               setReconnectAttempts(prev => prev + 1);
//               setupRealtimeSubscription();
//             }, delay);
//           } else {
//             toast({
//               title: "Connexion temps réel perdue",
//               description: "Cliquez sur 'Reconnecter' ou rafraîchissez la page.",
//               variant: "destructive"
//             });
//           }
//         }
//       });

//     setRealtimeChannel(channel);
//   }, [handleRealtimeUpdate, reconnectAttempts, realtimeChannel, toast, sendHeartbeat, checkConnectionHealth]);

//   // Fonction pour reconnecter manuellement
//   const reconnectToRealtime = useCallback(() => {
//     console.log('Manual reconnection requested');
//     setReconnectAttempts(0);
//     setupRealtimeSubscription();
//   }, [setupRealtimeSubscription]);

//   // Gestionnaire pour la visibilité de la page
//   const handleVisibilityChange = useCallback(() => {
//     if (document.visibilityState === 'visible') {
//       console.log('Page became visible, checking connection...');
//       // Vérifier et reconnecter si nécessaire après 1 seconde
//       setTimeout(() => {
//         if (!realtimeConnected) {
//           console.log('Reconnecting after page became visible...');
//           setupRealtimeSubscription();
//         } else {
//           // Envoyer un heartbeat pour s'assurer que la connexion fonctionne
//           sendHeartbeat();
//         }
//       }, 1000);
//     } else {
//       console.log('Page became hidden');
//     }
//   }, [realtimeConnected, setupRealtimeSubscription, sendHeartbeat]);

//   // Gestionnaire pour la reconnexion réseau
//   const handleOnline = useCallback(() => {
//     console.log('Network reconnected, re-establishing realtime connection...');
//     setTimeout(() => {
//       setupRealtimeSubscription();
//     }, 1000);
//   }, [setupRealtimeSubscription]);

//   // Fonction de nettoyage
//   const cleanup = useCallback(() => {
//     console.log('Cleaning up realtime subscription and timers');
    
//     // Nettoyer les timers
//     if (heartbeatInterval.current) {
//       clearInterval(heartbeatInterval.current);
//       heartbeatInterval.current = null;
//     }
//     if (reconnectTimeout.current) {
//       clearTimeout(reconnectTimeout.current);
//       reconnectTimeout.current = null;
//     }
//     if (connectionCheckInterval.current) {
//       clearInterval(connectionCheckInterval.current);
//       connectionCheckInterval.current = null;
//     }

//     // Supprimer les event listeners
//     if (visibilityChangeHandler.current) {
//       document.removeEventListener('visibilitychange', visibilityChangeHandler.current);
//       window.removeEventListener('online', handleOnline);
//     }

//     // Nettoyer le canal
//     if (realtimeChannel) {
//       supabase.removeChannel(realtimeChannel);
//       setRealtimeChannel(null);
//       setRealtimeConnected(false);
//     }
//   }, [realtimeChannel, handleOnline]);

//   // Initialisation de la subscription et des event listeners
//   useEffect(() => {
//     // Initialiser les matches si fournis
//     if (initialMatches.length > 0) {
//       setMatches(initialMatches);
//     }

//     // Configurer la subscription realtime
//     setupRealtimeSubscription();

//     // Ajouter les event listeners pour la gestion de la visibilité et du réseau
//     visibilityChangeHandler.current = handleVisibilityChange;
//     document.addEventListener('visibilitychange', visibilityChangeHandler.current);
//     window.addEventListener('online', handleOnline);

//     // Nettoyage lors du démontage
//     return cleanup;
//   }, []); // Dépendances vides pour éviter les re-subscriptions

//   // Mettre à jour les matches quand initialMatches change
//   useEffect(() => {
//     if (initialMatches.length > 0) {
//       setMatches(initialMatches);
//     }
//   }, [initialMatches]);

//   return {
//     matches,
//     setMatches,
//     realtimeConnected,
//     reconnectAttempts,
//     reconnectToRealtime,
//     cleanup
//   };
// };

// // import { useState, useEffect, useRef } from 'react';
// // import { supabase } from '@/integrations/supabase/client';
// // import { RealtimeChannel } from '@supabase/supabase-js';
// // import { type Match } from '@/data/mockMatches';

// // export const useRealtimeMatches = () => {
// //   const [matches, setMatches] = useState<Match[]>([]);
// //   const [loading, setLoading] = useState(true);
// //   const [error, setError] = useState<string | null>(null);
// //   const channelRef = useRef<RealtimeChannel | null>(null);

// //   const transformMatch = (match: any): Match => {
// //     const matchDate = new Date(match.start_time);
// //     let startTime = '';
    
// //     if (match.status === 'upcoming') {
// //       startTime = matchDate.toLocaleString('fr-FR', {
// //         day: '2-digit',
// //         month: '2-digit',
// //         hour: '2-digit',
// //         minute: '2-digit'
// //       });
// //     } else if (match.status === 'finished') {
// //       startTime = matchDate.toLocaleDateString('fr-FR', {
// //         day: '2-digit',
// //         month: '2-digit'
// //       });
// //     } else {
// //       startTime = matchDate.toLocaleTimeString('fr-FR', {
// //         hour: '2-digit',
// //         minute: '2-digit'
// //       });
// //     }

// //     return {
// //       id: match.id,
// //       homeTeam: match.home_team_rel?.name || match.home_team,
// //       awayTeam: match.away_team_rel?.name || match.away_team,
// //       homeTeamLogo: match.home_team_rel?.logo_url,
// //       awayTeamLogo: match.away_team_rel?.logo_url,
// //       homeScore: match.home_score,
// //       awayScore: match.away_score,
// //       status: match.status as "upcoming" | "live" | "finished",
// //       startTime,
// //       minute: match.minute,
// //       leagueName: match.league_name || "Championnat National",
// //       odds: match.odds_home && match.odds_draw && match.odds_away ? {
// //         home: Number(match.odds_home),
// //         draw: Number(match.odds_draw),
// //         away: Number(match.odds_away)
// //       } : undefined,
// //       originalStartTime: match.start_time
// //     };
// //   };

// //   const fetchMatches = async () => {
// //     try {
// //       setLoading(true);
// //       setError(null);
      
// //       const { data, error } = await supabase
// //         .from('matches')
// //         .select(`
// //           *,
// //           home_team_rel:teams!matches_home_team_id_fkey(name, logo_url),
// //           away_team_rel:teams!matches_away_team_id_fkey(name, logo_url)
// //         `)
// //         .order('start_time', { ascending: true });

// //       if (error) {
// //         console.error('Error fetching matches:', error);
// //         setError('Impossible de charger les matchs. Veuillez réessayer.');
// //         return;
// //       }

// //       const transformedMatches = (data || []).map(transformMatch);
// //       setMatches(transformedMatches);
// //     } catch (err) {
// //       console.error('Error fetching matches:', err);
// //       setError('Une erreur est survenue lors du chargement des matchs.');
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   useEffect(() => {
// //     fetchMatches();

// //     // Set up realtime subscription
// //     const setupRealtimeSubscription = () => {
// //       if (channelRef.current) {
// //         supabase.removeChannel(channelRef.current);
// //       }

// //       channelRef.current = supabase
// //         .channel('all-matches-changes')
// //         .on('postgres_changes', {
// //           event: '*',
// //           schema: 'public',
// //           table: 'matches'
// //         }, (payload) => {
// //           console.log('Matches table changed:', payload);
          
// //           if (payload.eventType === 'INSERT') {
// //             // Fetch the complete match data with relations
// //             supabase
// //               .from('matches')
// //               .select(`
// //                 *,
// //                 home_team_rel:teams!matches_home_team_id_fkey(name, logo_url),
// //                 away_team_rel:teams!matches_away_team_id_fkey(name, logo_url)
// //               `)
// //               .eq('id', payload.new.id)
// //               .single()
// //               .then(({ data }) => {
// //                 if (data) {
// //                   const newMatch = transformMatch(data);
// //                   setMatches(prev => [...prev, newMatch].sort((a, b) => 
// //                     new Date(a.originalStartTime || a.startTime).getTime() - 
// //                     new Date(b.originalStartTime || b.startTime).getTime()
// //                   ));
// //                 }
// //               });
// //           } else if (payload.eventType === 'UPDATE') {
// //             setMatches(prev => prev.map(match => 
// //               match.id === payload.new.id 
// //                 ? {
// //                     ...match,
// //                     homeScore: payload.new.home_score,
// //                     awayScore: payload.new.away_score,
// //                     status: payload.new.status as "upcoming" | "live" | "finished",
// //                     minute: payload.new.minute
// //                   }
// //                 : match
// //             ));
// //           } else if (payload.eventType === 'DELETE') {
// //             setMatches(prev => prev.filter(match => match.id !== payload.old.id));
// //           }
// //         })
// //         .subscribe();
// //     };

// //     setupRealtimeSubscription();

// //     return () => {
// //       if (channelRef.current) {
// //         supabase.removeChannel(channelRef.current);
// //         channelRef.current = null;
// //       }
// //     };
// //   }, []);

// //   return { matches, loading, error, refetch: fetchMatches };
// // };


// import { useEffect, useState } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { RealtimeChannel } from '@supabase/supabase-js';

// interface Match {
//   id: string;
//   homeTeam: string;
//   awayTeam: string;
//   homeTeamLogo?: string;
//   awayTeamLogo?: string;
//   homeScore?: number;
//   awayScore?: number;
//   status: "upcoming" | "live" | "finished";
//   startTime: string;
//   odds?: {
//     home: number;
//     draw: number;
//     away: number;
//   };
//   minute?: number;
//   leagueName: string;
//   originalStartTime?: string;

// }

// export const useRealtimeMatches = (initialMatches: Match[] = []) => {
//   const [matches, setMatches] = useState<Match[]>(initialMatches);
//   const [isConnected, setIsConnected] = useState(false);

//   useEffect(() => {
//     let channel: RealtimeChannel;

//     const setupRealtimeSubscription = () => {
//       channel = supabase
//         .channel('matches-channel')
//         .on(
//           'postgres_changes',
//           {
//             event: '*', // Écouter tous les événements (INSERT, UPDATE, DELETE)
//             schema: 'public',
//             table: 'matches'
//           },
//           (payload) => {
//             console.log('Realtime update received:', payload);
//             handleRealtimeUpdate(payload);
//           }
//         )
//         .subscribe((status) => {
//           console.log('Subscription status:', status);
//           setIsConnected(status === 'SUBSCRIBED');
//         });
//     };

//     const handleRealtimeUpdate = (payload: any) => {
//       const { eventType, new: newRecord, old: oldRecord } = payload;

//       setMatches(prevMatches => {
//         switch (eventType) {
//           case 'INSERT':
//             // Nouveau match ajouté
//             return [...prevMatches, newRecord];
            
//           case 'UPDATE':
//             // Match mis à jour (scores, statut, etc.)
//             return prevMatches.map(match => 
//               match.id === newRecord.id 
//                 ? { ...match, ...newRecord }
//                 : match
//             );
            
//           case 'DELETE':
//             // Match supprimé
//             return prevMatches.filter(match => match.id !== oldRecord.id);
            
//           default:
//             return prevMatches;
//         }
//       });
//     };

//     setupRealtimeSubscription();

//     // Cleanup
//     return () => {
//       if (channel) {
//         supabase.removeChannel(channel);
//       }
//     };
//   }, []);

//   return { matches, isConnected, setMatches };
// // };


// import { useEffect, useState, useCallback } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { RealtimeChannel } from '@supabase/supabase-js';
// import { useToast } from '@/hooks/use-toast';

// interface Match {
//   id: string;
//   home_team: string;
//   away_team: string;
//   home_team_id: string | null;
//   away_team_id: string | null;
//   home_score: number;
//   away_score: number;
//   status: string;
//   start_time: string;
//   odds_home: number | null;
//   odds_draw: number | null;
//   odds_away: number | null;
//   created_at?: string;
//   updated_at?: string;
//   home_team_rel?: { name: string };
//   away_team_rel?: { name: string };
// }

// interface UseRealtimeMatchesReturn {
//   matches: Match[];
//   setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
//   realtimeConnected: boolean;
//   reconnectAttempts: number;
//   reconnectToRealtime: () => void;
//   cleanup: () => void;
// }

// export const useRealtimeMatches = (initialMatches: Match[] = []): UseRealtimeMatchesReturn => {
//   const [matches, setMatches] = useState<Match[]>(initialMatches);
//   const [realtimeConnected, setRealtimeConnected] = useState(false);
//   const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);
//   const [reconnectAttempts, setReconnectAttempts] = useState(0);
//   const { toast } = useToast();

//   // Fonction pour récupérer les données complètes d'un match avec les relations
//   const fetchCompleteMatch = useCallback(async (matchId: string): Promise<Match | null> => {
//     try {
//       const { data, error } = await supabase
//         .from('matches')
//         .select(`
//           *,
//           home_team_rel:teams!matches_home_team_id_fkey(name),
//           away_team_rel:teams!matches_away_team_id_fkey(name)
//         `)
//         .eq('id', matchId)
//         .single();

//       if (error) {
//         console.error('Error fetching complete match:', error);
//         return null;
//       }

//       return data;
//     } catch (error) {
//       console.error('Error in fetchCompleteMatch:', error);
//       return null;
//     }
//   }, []);

//   // Gestionnaire des événements realtime
//   const handleRealtimeUpdate = useCallback((payload: any) => {
//     console.log('Admin: Match changed:', payload);
    
//     const { eventType, new: newRecord, old: oldRecord } = payload;

//     switch (eventType) {
//       case 'INSERT':
//         // Nouveau match ajouté - récupérer les données complètes avec relations
//         fetchCompleteMatch(newRecord.id).then((completeMatch) => {
//           if (completeMatch) {
//             setMatches(prev => {
//               // Éviter les doublons
//               const exists = prev.some(match => match.id === completeMatch.id);
//               if (exists) return prev;
              
//               // Ajouter et trier par date
//               const newMatches = [completeMatch, ...prev];
//               return newMatches.sort((a, b) => 
//                 new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
//               );
//             });
            
//             toast({
//               title: "Nouveau match ajouté",
//               description: `${completeMatch.home_team_rel?.name || completeMatch.home_team} vs ${completeMatch.away_team_rel?.name || completeMatch.away_team}`,
//             });
//           }
//         });
//         break;

//       case 'UPDATE':
//         setMatches(prev => prev.map(match => {
//           if (match.id === newRecord.id) {
//             // Fusionner les nouvelles données avec les données existantes (garder les relations)
//             return {
//               ...match,
//               ...newRecord,
//               // Préserver les relations si elles existent déjà
//               home_team_rel: match.home_team_rel,
//               away_team_rel: match.away_team_rel
//             };
//           }
//           return match;
//         }));

//         // Notifications pour les changements importants
//         if (oldRecord && newRecord) {
//           // Score mis à jour
//           if (oldRecord.home_score !== newRecord.home_score || 
//               oldRecord.away_score !== newRecord.away_score) {
//             toast({
//               title: "Score mis à jour",
//               description: `${newRecord.home_score} - ${newRecord.away_score}`,
//             });
//           }
          
//           // Statut modifié
//           if (oldRecord.status !== newRecord.status) {
//             const statusText = newRecord.status === 'live' ? 'commencé' : 
//                              newRecord.status === 'finished' ? 'terminé' : 'programmé';
//             toast({
//               title: "Statut modifié",
//               description: `Match ${statusText}`,
//             });
//           }

//           // Cotes mises à jour
//           if (oldRecord.odds_home !== newRecord.odds_home || 
//               oldRecord.odds_draw !== newRecord.odds_draw || 
//               oldRecord.odds_away !== newRecord.odds_away) {
//             toast({
//               title: "Cotes mises à jour",
//               description: "Les cotes du match ont été modifiées",
//             });
//           }
//         }
//         break;

//       case 'DELETE':
//         setMatches(prev => prev.filter(match => match.id !== oldRecord.id));
//         toast({
//           title: "Match supprimé",
//           description: "Le match a été supprimé avec succès",
//         });
//         break;

//       default:
//         console.warn('Unknown realtime event:', eventType);
//     }
//   }, [fetchCompleteMatch, toast]);

//   // Configuration de la subscription realtime
//   const setupRealtimeSubscription = useCallback(() => {
//     // Nettoyer l'ancien canal s'il existe
//     if (realtimeChannel) {
//       supabase.removeChannel(realtimeChannel);
//     }

//     const channel = supabase
//       .channel('admin-matches-changes')
//       .on('postgres_changes', {
//         event: '*', // Écouter tous les événements (INSERT, UPDATE, DELETE)
//         schema: 'public',
//         table: 'matches'
//       }, handleRealtimeUpdate)
//       .subscribe((status) => {
//         console.log('Realtime subscription status:', status);
        
//         if (status === 'SUBSCRIBED') {
//           setRealtimeConnected(true);
//           setReconnectAttempts(0);
//           console.log('Admin matches realtime connected');
//         } else if (status === 'CLOSED') {
//           setRealtimeConnected(false);
//           console.log('Admin matches realtime disconnected');
          
//           // Tentative de reconnexion automatique (max 5 tentatives)
//           if (reconnectAttempts < 5) {
//             setTimeout(() => {
//               console.log(`Attempting to reconnect... (${reconnectAttempts + 1}/5)`);
//               setReconnectAttempts(prev => prev + 1);
//               setupRealtimeSubscription();
//             }, 5000 * (reconnectAttempts + 1)); // Délai progressif
//           } else {
//             toast({
//               title: "Connexion temps réel perdue",
//               description: "Impossible de se reconnecter. Rafraîchissez la page.",
//               variant: "destructive"
//             });
//           }
//         } else if (status === 'CHANNEL_ERROR') {
//           setRealtimeConnected(false);
//           console.error('Realtime channel error');
//         }
//       });

//     setRealtimeChannel(channel);
//   }, [handleRealtimeUpdate, reconnectAttempts, realtimeChannel, toast]);

//   // Fonction pour reconnecter manuellement
//   const reconnectToRealtime = useCallback(() => {
//     setReconnectAttempts(0);
//     setupRealtimeSubscription();
//   }, [setupRealtimeSubscription]);

//   // Fonction de nettoyage
//   const cleanup = useCallback(() => {
//     if (realtimeChannel) {
//       console.log('Cleaning up realtime subscription');
//       supabase.removeChannel(realtimeChannel);
//       setRealtimeChannel(null);
//       setRealtimeConnected(false);
//     }
//   }, [realtimeChannel]);

//   // Initialisation de la subscription
//   useEffect(() => {
//     // Initialiser les matches si fournis
//     if (initialMatches.length > 0) {
//       setMatches(initialMatches);
//     }

//     // Configurer la subscription realtime
//     setupRealtimeSubscription();

//     // Nettoyage lors du démontage
//     return cleanup;
//   }, []); // Dépendances vides pour éviter les re-subscriptions

//   // Mettre à jour les matches quand initialMatches change
//   useEffect(() => {
//     if (initialMatches.length > 0) {
//       setMatches(initialMatches);
//     }
//   }, [initialMatches]);

//   return {
//     matches,
//     setMatches,
//     realtimeConnected,
//     reconnectAttempts,
//     reconnectToRealtime,
//     cleanup
//   };
// };



import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';
import { useToast } from '@/hooks/use-toast';

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  home_team_id: string | null;
  away_team_id: string | null;
  home_score: number;
  away_score: number;
  status: string;
  start_time: string;
  odds_home: number | null;
  odds_draw: number | null;
  odds_away: number | null;
  isPenaltyKick?: boolean;
  home_penaltyKick?: number | null;
  away_penaltyKick?: number | null;
  created_at?: string;
  updated_at?: string;
  home_team_rel?: { name: string };
  away_team_rel?: { name: string };
}

interface UseRealtimeMatchesReturn {
  matches: Match[];
  setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
  realtimeConnected: boolean;
  reconnectAttempts: number;
  reconnectToRealtime: () => void;
  cleanup: () => void;
}

export const useRealtimeMatches = (initialMatches: Match[] = []): UseRealtimeMatchesReturn => {
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const { toast } = useToast();

  // Fonction pour récupérer les données complètes d'un match avec les relations
  const fetchCompleteMatch = useCallback(async (matchId: string): Promise<Match | null> => {
    try {
      const { data, error } = await supabase
        .from('matches')
        .select(`
          *,
          home_team_rel:teams!matches_home_team_id_fkey(name),
          away_team_rel:teams!matches_away_team_id_fkey(name)
        `)
        .eq('id', matchId)
        .single();

      if (error) {
        console.error('Error fetching complete match:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in fetchCompleteMatch:', error);
      return null;
    }
  }, []);

  // Gestionnaire des événements realtime
  const handleRealtimeUpdate = useCallback((payload: any) => {
    console.log('Admin: Match changed:', payload);
    
    const { eventType, new: newRecord, old: oldRecord } = payload;

    switch (eventType) {
      case 'INSERT':
        // Nouveau match ajouté - récupérer les données complètes avec relations
        fetchCompleteMatch(newRecord.id).then((completeMatch) => {
          if (completeMatch) {
            setMatches(prev => {
              // Éviter les doublons
              const exists = prev.some(match => match.id === completeMatch.id);
              if (exists) return prev;
              
              // Ajouter et trier par date
              const newMatches = [completeMatch, ...prev];
              return newMatches.sort((a, b) => 
                new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
              );
            });
            
            toast({
              title: "Nouveau match ajouté",
              description: `${completeMatch.home_team_rel?.name || completeMatch.home_team} vs ${completeMatch.away_team_rel?.name || completeMatch.away_team}`,
            });
          }
        });
        break;

      case 'UPDATE':
        setMatches(prev => prev.map(match => {
          if (match.id === newRecord.id) {
            // Fusionner les nouvelles données avec les données existantes (garder les relations)
            return {
              ...match,
              ...newRecord,
              // Préserver les relations si elles existent déjà
              home_team_rel: match.home_team_rel,
              away_team_rel: match.away_team_rel
            };
          }
          return match;
        }));

        // Notifications pour les changements importants
        if (oldRecord && newRecord) {
          // Score mis à jour (score normal)
          if (oldRecord.home_score !== newRecord.home_score || 
              oldRecord.away_score !== newRecord.away_score) {
            toast({
              title: "Score mis à jour",
              description: `${newRecord.home_score} - ${newRecord.away_score}`,
            });
          }

          // Score des penalties mis à jour
          if (newRecord.isPenaltyKick && (
              oldRecord.home_penaltyKick !== newRecord.home_penaltyKick || 
              oldRecord.away_penaltyKick !== newRecord.away_penaltyKick)) {
            toast({
              title: "Score penalties mis à jour",
              description: `TAB: ${newRecord.home_penaltyKick} - ${newRecord.away_penaltyKick}`,
            });
          }

          // Match décidé aux penalties (nouveau)
          if (oldRecord.isPenaltyKick !== newRecord.isPenaltyKick && newRecord.isPenaltyKick) {
            toast({
              title: "Match aux tirs au but",
              description: "Le match sera décidé aux tirs au but",
            });
          }
          
          // Statut modifié
          if (oldRecord.status !== newRecord.status) {
            const statusText = newRecord.status === 'live' ? 'commencé' : 
                             newRecord.status === 'finished' ? 'terminé' : 'programmé';
            toast({
              title: "Statut modifié",
              description: `Match ${statusText}`,
            });
          }

          // Cotes mises à jour
          if (oldRecord.odds_home !== newRecord.odds_home || 
              oldRecord.odds_draw !== newRecord.odds_draw || 
              oldRecord.odds_away !== newRecord.odds_away) {
            toast({
              title: "Cotes mises à jour",
              description: "Les cotes du match ont été modifiées",
            });
          }
        }
        break;

      case 'DELETE':
        setMatches(prev => prev.filter(match => match.id !== oldRecord.id));
        toast({
          title: "Match supprimé",
          description: "Le match a été supprimé avec succès",
        });
        break;

      default:
        console.warn('Unknown realtime event:', eventType);
    }
  }, [fetchCompleteMatch, toast]);

  // Configuration de la subscription realtime
  const setupRealtimeSubscription = useCallback(() => {
    // Nettoyer l'ancien canal s'il existe
    if (realtimeChannel) {
      supabase.removeChannel(realtimeChannel);
    }

    const channel = supabase
      .channel('admin-matches-changes')
      .on('postgres_changes', {
        event: '*', // Écouter tous les événements (INSERT, UPDATE, DELETE)
        schema: 'public',
        table: 'matches'
      }, handleRealtimeUpdate)
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
        
        if (status === 'SUBSCRIBED') {
          setRealtimeConnected(true);
          setReconnectAttempts(0);
          console.log('Admin matches realtime connected');
        } else if (status === 'CLOSED') {
          setRealtimeConnected(false);
          console.log('Admin matches realtime disconnected');
          
          // Tentative de reconnexion automatique (max 5 tentatives)
          if (reconnectAttempts < 5) {
            setTimeout(() => {
              console.log(`Attempting to reconnect... (${reconnectAttempts + 1}/5)`);
              setReconnectAttempts(prev => prev + 1);
              setupRealtimeSubscription();
            }, 5000 * (reconnectAttempts + 1)); // Délai progressif
          } else {
            toast({
              title: "Connexion temps réel perdue",
              description: "Impossible de se reconnecter. Rafraîchissez la page.",
              variant: "destructive"
            });
          }
        } else if (status === 'CHANNEL_ERROR') {
          setRealtimeConnected(false);
          console.error('Realtime channel error');
        }
      });

    setRealtimeChannel(channel);
  }, [handleRealtimeUpdate, reconnectAttempts, realtimeChannel, toast]);

  // Fonction pour reconnecter manuellement
  const reconnectToRealtime = useCallback(() => {
    setReconnectAttempts(0);
    setupRealtimeSubscription();
  }, [setupRealtimeSubscription]);

  // Fonction de nettoyage
  const cleanup = useCallback(() => {
    if (realtimeChannel) {
      console.log('Cleaning up realtime subscription');
      supabase.removeChannel(realtimeChannel);
      setRealtimeChannel(null);
      setRealtimeConnected(false);
    }
  }, [realtimeChannel]);

  // Initialisation de la subscription
  useEffect(() => {
    // Initialiser les matches si fournis
    if (initialMatches.length > 0) {
      setMatches(initialMatches);
    }

    // Configurer la subscription realtime
    setupRealtimeSubscription();

    // Nettoyage lors du démontage
    return cleanup;
  }, []); // Dépendances vides pour éviter les re-subscriptions

  // Mettre à jour les matches quand initialMatches change
  useEffect(() => {
    if (initialMatches.length > 0) {
      setMatches(initialMatches);
    }
  }, [initialMatches]);

  return {
    matches,
    setMatches,
    realtimeConnected,
    reconnectAttempts,
    reconnectToRealtime,
    cleanup
  };
};