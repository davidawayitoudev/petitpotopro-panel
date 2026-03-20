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
//   isPenaltyKick?: boolean;
//   home_penaltyKick?: number | null;
//   away_penaltyKick?: number | null;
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
//           // Score mis à jour (score normal)
//           if (oldRecord.home_score !== newRecord.home_score || 
//               oldRecord.away_score !== newRecord.away_score) {
//             toast({
//               title: "Score mis à jour",
//               description: `${newRecord.home_score} - ${newRecord.away_score}`,
//             });
//           }

//           // Score des penalties mis à jour
//           if (newRecord.isPenaltyKick && (
//               oldRecord.home_penaltyKick !== newRecord.home_penaltyKick || 
//               oldRecord.away_penaltyKick !== newRecord.away_penaltyKick)) {
//             toast({
//               title: "Score penalties mis à jour",
//               description: `TAB: ${newRecord.home_penaltyKick} - ${newRecord.away_penaltyKick}`,
//             });
//           }

//           // Match décidé aux penalties (nouveau)
//           if (oldRecord.isPenaltyKick !== newRecord.isPenaltyKick && newRecord.isPenaltyKick) {
//             toast({
//               title: "Match aux tirs au but",
//               description: "Le match sera décidé aux tirs au but",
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
import { api } from '@/lib/api'; // Importer notre nouveau client API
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
  loading: boolean;
}

export const useRealtimeMatches = (initialMatches: Match[] = []): UseRealtimeMatchesReturn => {
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchMatches = useCallback(async () => {
    try {
      const { data } = await api.get('/matchs');
      
      const mappedMatches = (data || []).map((m: any) => ({
        id: m.id,
        home_team: m.home?.name || 'Domicile',
        away_team: m.away?.name || 'Extérieur',
        home_team_id: m.home?.id || m.home,
        away_team_id: m.away?.id || m.away,
        home_score: m.scores?.home || 0,
        away_score: m.scores?.away || 0,
        status: m.etat,
        start_time: m.date,
        odds_home: m.odds?.V1,
        odds_draw: m.odds?.X,
        odds_away: m.odds?.V2,
        isPenaltyKick: m.isTirAuxButs,
        home_penaltyKick: m.homePenalty,
        away_penaltyKick: m.awayPenalty,
        home_team_rel: m.home,
        away_team_rel: m.away
      }));

      mappedMatches.sort((a: any, b: any) => 
        new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
      );

      setMatches(mappedMatches);
    } catch (error) {
      console.error('Error fetching matches:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les matchs.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchMatches();
    const intervalId = setInterval(fetchMatches, 30000);
    return () => clearInterval(intervalId);
  }, [fetchMatches]);

  return {
    matches,
    setMatches,
    realtimeConnected: true,
    reconnectAttempts: 0,
    reconnectToRealtime: fetchMatches,
    cleanup: () => {},
    loading,
  };
};