// import React, { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
// import { Badge } from '@/components/ui/badge';
// import { Plus, Goal, Clock, AlertTriangle } from 'lucide-react';
// import { formatTogoLocalTime } from '@/lib/dateUtils';

// interface Player {
//   id: string;
//   first_name: string;
//   last_name: string;
//   team_id: string;
// }

// interface Team {
//   id: string;
//   name: string;
// }

// interface MatchEvent {
//   id: string;
//   type: string;
//   minute?: number;
//   player_id?: string;
//   team_id: string;
//   created_at: string;
//   players?: Player;
//   teams?: Team;
// }

// interface AdminMatchEventsProps {
//   matchId: string;
//   homeTeamId: string;
//   awayTeamId: string;
//   onEventAdded?: () => void;
// }

// const AdminMatchEvents: React.FC<AdminMatchEventsProps> = ({
//   matchId,
//   homeTeamId,
//   awayTeamId,
//   onEventAdded
// }) => {
//   const [events, setEvents] = useState<MatchEvent[]>([]);
//   const [players, setPlayers] = useState<Player[]>([]);
//   const [dialogOpen, setDialogOpen] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [formData, setFormData] = useState({
//     type: '',
//     team_id: '',
//     player_id: '',
//     minute: ''
//   });
//   const { toast } = useToast();

//   useEffect(() => {
//     loadData();
//   }, [matchId]);

//   const loadData = async () => {
//     try {
//       // Load match events
//       const { data: eventsData } = await supabase
//         .from('match_events')
//         .select(`
//           *,
//           players(id, first_name, last_name, team_id),
//           teams(id, name)
//         `)
//         .eq('match_id', matchId)
//         .order('minute', { ascending: true });

//       if (eventsData) setEvents(eventsData);

//       // Load players from both teams
//       const { data: playersData } = await supabase
//         .from('players')
//         .select('id, first_name, last_name, team_id')
//         .in('team_id', [homeTeamId, awayTeamId])
//         .order('first_name');

//       if (playersData) setPlayers(playersData);
//     } catch (error) {
//       console.error('Error loading data:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
    
//     try {
//       const eventData = {
//         match_id: matchId,
//         type: formData.type,
//         team_id: formData.team_id,
//         player_id: formData.player_id || null,
//         minute: formData.minute ? parseInt(formData.minute) : null
//       };

//       const { error } = await supabase
//         .from('match_events')
//         .insert(eventData);

//       if (error) throw error;

//       // Si c'est un but, envoyer une notification
//       if (formData.type === 'goal') {
//         await sendGoalNotification();
//       }

//       toast({
//         title: "Événement ajouté",
//         description: "L'événement a été ajouté avec succès",
//       });

//       setDialogOpen(false);
//       setFormData({ type: '', team_id: '', player_id: '', minute: '' });
//       loadData();
//       onEventAdded?.();
//     } catch (error) {
//       console.error('Error adding event:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible d'ajouter l'événement",
//         variant: "destructive"
//       });
//     }
//   };

//   const sendGoalNotification = async () => {
//     try {
//       const player = players.find(p => p.id === formData.player_id);
//       const playerName = player ? `${player.first_name} ${player.last_name}` : 'Joueur inconnu';
//       const minute = formData.minute ? `à la ${formData.minute}e minute` : '';
      
//       // Récupérer les utilisateurs qui ont mis ce match en favori
//       const { data: favorites } = await supabase
//         .from('favorite_matches')
//         .select('user_id')
//         .eq('match_id', matchId);

//       if (favorites && favorites.length > 0) {
//         const notifications = favorites.map(fav => ({
//           user_id: fav.user_id,
//           type: 'goal',
//           message: `⚽ But de ${playerName} ${minute}`,
//           match_id: matchId
//         }));

//         await supabase
//           .from('notifications')
//           .insert(notifications);
//       }
//     } catch (error) {
//       console.error('Error sending notifications:', error);
//     }
//   };

//   const getEventIcon = (type: string) => {
//     switch (type) {
//       case 'goal':
//         return <Goal className="h-4 w-4 text-green-600" />;
//       case 'card':
//         return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
//       default:
//         return <Clock className="h-4 w-4" />;
//     }
//   };

//   const getEventLabel = (type: string) => {
//     switch (type) {
//       case 'goal':
//         return 'But';
//       case 'card':
//         return 'Carton';
//       case 'substitution':
//         return 'Remplacement';
//       default:
//         return type;
//     }
//   };

//   const getPlayersForTeam = (teamId: string) => {
//     return players.filter(p => p.team_id === teamId);
//   };

//   if (loading) {
//     return <div className="flex justify-center p-4">Chargement...</div>;
//   }

//   return (
//     <Card>
//       <CardHeader>
//         <div className="flex items-center justify-between">
//           <CardTitle className="flex items-center gap-2">
//             <Clock className="h-5 w-5" />
//             Événements du Match
//           </CardTitle>
//           <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
//             <DialogTrigger asChild>
//               <Button onClick={() => {
//                 setFormData({ type: '', team_id: '', player_id: '', minute: '' });
//               }}>
//                 <Plus className="h-4 w-4 mr-2" />
//                 Ajouter un événement
//               </Button>
//             </DialogTrigger>
//             <DialogContent>
//               <DialogHeader>
//                 <DialogTitle>Ajouter un événement</DialogTitle>
//               </DialogHeader>
//               <form onSubmit={handleSubmit} className="space-y-4">
//                 <div>
//                   <Label htmlFor="type">Type d'événement *</Label>
//                   <Select 
//                     value={formData.type} 
//                     onValueChange={(value) => setFormData({ ...formData, type: value })}
//                     required
//                   >
//                     <SelectTrigger>
//                       <SelectValue placeholder="Sélectionner un type" />
//                     </SelectTrigger>
//                     <SelectContent>
//                       <SelectItem value="goal">⚽ But</SelectItem>
//                       <SelectItem value="card">🟨 Carton</SelectItem>
//                       <SelectItem value="substitution">🔄 Remplacement</SelectItem>
//                     </SelectContent>
//                   </Select>
//                 </div>

//                 <div>
//                   <Label htmlFor="team">Équipe *</Label>
//                   <Select 
//                     value={formData.team_id} 
//                     onValueChange={(value) => {
//                       setFormData({ ...formData, team_id: value, player_id: '' });
//                     }}
//                     required
//                   >
//                     <SelectTrigger>
//                       <SelectValue placeholder="Sélectionner une équipe" />
//                     </SelectTrigger>
//                     <SelectContent>
//                       <SelectItem value={homeTeamId}>Équipe domicile</SelectItem>
//                       <SelectItem value={awayTeamId}>Équipe extérieur</SelectItem>
//                     </SelectContent>
//                   </Select>
//                 </div>

//                 {formData.team_id && (
//                   <div>
//                     <Label htmlFor="player">Joueur</Label>
//                     <Select 
//                       value={formData.player_id} 
//                       onValueChange={(value) => setFormData({ ...formData, player_id: value })}
//                     >
//                       <SelectTrigger>
//                         <SelectValue placeholder="Sélectionner un joueur (optionnel)" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {getPlayersForTeam(formData.team_id).map((player) => (
//                           <SelectItem key={player.id} value={player.id}>
//                             {player.first_name} {player.last_name}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                   </div>
//                 )}

//                 <div>
//                   <Label htmlFor="minute">Minute</Label>
//                   <Input
//                     id="minute"
//                     type="number"
//                     min="1"
//                     max="120"
//                     value={formData.minute}
//                     onChange={(e) => setFormData({ ...formData, minute: e.target.value })}
//                     placeholder="Ex: 45"
//                   />
//                 </div>

//                 <div className="flex justify-end space-x-2">
//                   <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
//                     Annuler
//                   </Button>
//                   <Button type="submit">
//                     Ajouter
//                   </Button>
//                 </div>
//               </form>
//             </DialogContent>
//           </Dialog>
//         </div>
//       </CardHeader>
//       <CardContent>
//         {events.length === 0 ? (
//           <p className="text-center text-muted-foreground py-4">
//             Aucun événement enregistré
//           </p>
//         ) : (
//           <div className="space-y-3">
//             {events.map((event) => (
//               <div
//                 key={event.id}
//                 className="flex items-center justify-between p-3 border rounded-lg"
//               >
//                 <div className="flex items-center gap-3">
//                   {getEventIcon(event.type)}
//                   <div>
//                     <div className="font-medium">
//                       {getEventLabel(event.type)}
//                       {event.minute && (
//                         <Badge variant="outline" className="ml-2">
//                           {event.minute}'
//                         </Badge>
//                       )}
//                     </div>
//                     <div className="text-sm text-muted-foreground">
//                       {event.players ? `${event.players.first_name} ${event.players.last_name}` : "Joueur non spécifié"} 
//                       {event.teams?.name && ` (${event.teams.name})`}
//                     </div>
//                   </div>
//                 </div>
//                 <div className="text-xs text-muted-foreground">
//                   {formatTogoLocalTime(event.created_at)}
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// };

// export default AdminMatchEvents;

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Goal, Clock, AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { formatTogoLocalTime } from '@/lib/dateUtils';
import { RealtimeChannel } from '@supabase/supabase-js';

interface Player {
  id: string;
  first_name: string;
  last_name: string;
  team_id: string;
}

interface Team {
  id: string;
  name: string;
}

interface MatchEvent {
  id: string;
  type: string;
  minute?: number;
  player_id?: string;
  team_id: string;
  created_at: string;
  players?: Player;
  teams?: Team;
}

interface AdminMatchEventsProps {
  matchId: string;
  homeTeamId: string;
  awayTeamId: string;
  onEventAdded?: () => void;
}

const AdminMatchEvents: React.FC<AdminMatchEventsProps> = ({
  matchId,
  homeTeamId,
  awayTeamId,
  onEventAdded
}) => {
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const [formData, setFormData] = useState({
    type: '',
    team_id: '',
    player_id: '',
    minute: ''
  });
  const { toast } = useToast();

  useEffect(() => {
    loadData();
    setupRealtimeSubscription();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [matchId]);

  const setupRealtimeSubscription = () => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    channelRef.current = supabase
      .channel(`admin-match-events-${matchId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'match_events',
        filter: `match_id=eq.${matchId}`
      }, (payload) => {
        console.log('Admin: Match event changed:', payload);
        
        if (payload.eventType === 'INSERT') {
          // Fetch the complete event data with relations
          supabase
            .from('match_events')
            .select(`
              *,
              players(id, first_name, last_name, team_id),
              teams(id, name)
            `)
            .eq('id', payload.new.id)
            .single()
            .then(({ data }) => {
              if (data) {
                setEvents(prev => [...prev, data].sort((a, b) => (a.minute || 0) - (b.minute || 0)));
                toast({
                  title: "Nouvel événement ajouté",
                  description: `${getEventLabel(data.type)} ${data.minute ? `à la ${data.minute}e minute` : ''}`,
                });
              }
            });
        } else if (payload.eventType === 'DELETE') {
          setEvents(prev => prev.filter(event => event.id !== payload.old.id));
          toast({
            title: "Événement supprimé",
            description: "L'événement a été supprimé avec succès",
          });
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeConnected(true);
          console.log('Admin match events realtime connected');
        } else if (status === 'CLOSED') {
          setRealtimeConnected(false);
          console.log('Admin match events realtime disconnected');
        }
      });
  };

  const loadData = async () => {
    try {
      // Load match events
      const { data: eventsData } = await supabase
        .from('match_events')
        .select(`
          *,
          players(id, first_name, last_name, team_id),
          teams(id, name)
        `)
        .eq('match_id', matchId)
        .order('minute', { ascending: true });

      if (eventsData) setEvents(eventsData);

      // Load players from both teams
      const { data: playersData } = await supabase
        .from('players')
        .select('id, first_name, last_name, team_id')
        .in('team_id', [homeTeamId, awayTeamId])
        .order('first_name');

      if (playersData) setPlayers(playersData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const eventData = {
        match_id: matchId,
        type: formData.type,
        team_id: formData.team_id,
        player_id: formData.player_id || null,
        minute: formData.minute ? parseInt(formData.minute) : null
      };

      const { error } = await supabase
        .from('match_events')
        .insert(eventData);

      if (error) throw error;

      // Si c'est un but, envoyer une notification
      if (formData.type === 'goal') {
        await sendGoalNotification();
      }

      toast({
        title: "Événement ajouté",
        description: "L'événement a été ajouté avec succès",
      });

      setDialogOpen(false);
      setFormData({ type: '', team_id: '', player_id: '', minute: '' });
      onEventAdded?.();
    } catch (error) {
      console.error('Error adding event:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter l'événement",
        variant: "destructive"
      });
    }
  };

  const sendGoalNotification = async () => {
    try {
      const player = players.find(p => p.id === formData.player_id);
      const playerName = player ? `${player.first_name} ${player.last_name}` : 'Joueur inconnu';
      const minute = formData.minute ? `à la ${formData.minute}e minute` : '';
      
      // Récupérer les utilisateurs qui ont mis ce match en favori
      const { data: favorites } = await supabase
        .from('favorite_matches')
        .select('user_id')
        .eq('match_id', matchId);

      if (favorites && favorites.length > 0) {
        const notifications = favorites.map(fav => ({
          user_id: fav.user_id,
          type: 'goal',
          message: `⚽ But de ${playerName} ${minute}`,
          match_id: matchId
        }));

        await supabase
          .from('notifications')
          .insert(notifications);
      }
    } catch (error) {
      console.error('Error sending notifications:', error);
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'goal':
        return <Goal className="h-4 w-4 text-green-600" />;
      case 'card':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getEventLabel = (type: string) => {
    switch (type) {
      case 'goal':
        return 'But';
      case 'card':
        return 'Carton';
      case 'substitution':
        return 'Remplacement';
      default:
        return type;
    }
  };

  const getPlayersForTeam = (teamId: string) => {
    return players.filter(p => p.team_id === teamId);
  };

  if (loading) {
    return <div className="flex justify-center p-4">Chargement...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Événements du Match
            <div className="flex items-center gap-1 text-sm">
              {realtimeConnected ? (
                <><Wifi className="h-4 w-4 text-green-600" /><span className="text-green-600">Temps réel</span></>
              ) : (
                <><WifiOff className="h-4 w-4 text-red-600" /><span className="text-red-600">Hors ligne</span></>
              )}
            </div>
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setFormData({ type: '', team_id: '', player_id: '', minute: '' });
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Ajouter un événement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajouter un événement</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="type">Type d'événement *</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value) => setFormData({ ...formData, type: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="goal">⚽ But</SelectItem>
                      <SelectItem value="card">🟨 Carton</SelectItem>
                      <SelectItem value="substitution">🔄 Remplacement</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="team">Équipe *</Label>
                  <Select 
                    value={formData.team_id} 
                    onValueChange={(value) => {
                      setFormData({ ...formData, team_id: value, player_id: '' });
                    }}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une équipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={homeTeamId}>Équipe domicile</SelectItem>
                      <SelectItem value={awayTeamId}>Équipe extérieur</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {formData.team_id && (
                  <div>
                    <Label htmlFor="player">Joueur</Label>
                    <Select 
                      value={formData.player_id} 
                      onValueChange={(value) => setFormData({ ...formData, player_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un joueur (optionnel)" />
                      </SelectTrigger>
                      <SelectContent>
                        {getPlayersForTeam(formData.team_id).map((player) => (
                          <SelectItem key={player.id} value={player.id}>
                            {player.first_name} {player.last_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <Label htmlFor="minute">Minute</Label>
                  <Input
                    id="minute"
                    type="number"
                    min="1"
                    max="120"
                    value={formData.minute}
                    onChange={(e) => setFormData({ ...formData, minute: e.target.value })}
                    placeholder="Ex: 45"
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Annuler
                  </Button>
                  <Button type="submit">
                    Ajouter
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">
            Aucun événement enregistré
          </p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 border rounded-lg transition-all duration-200 hover:bg-muted/50"
              >
                <div className="flex items-center gap-3">
                  {getEventIcon(event.type)}
                  <div>
                    <div className="font-medium">
                      {getEventLabel(event.type)}
                      {event.minute && (
                        <Badge variant="outline" className="ml-2">
                          {event.minute}'
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {event.players ? `${event.players.first_name} ${event.players.last_name}` : "Joueur non spécifié"} 
                      {event.teams?.name && ` (${event.teams.name})`}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatTogoLocalTime(event.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminMatchEvents;
