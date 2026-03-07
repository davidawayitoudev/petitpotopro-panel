import React, { useState, useEffect, useRef } from 'react';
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

// Types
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
  type: 'goal' | 'card' | 'substitution';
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

// Données mockées
const MOCK_TEAMS: Record<string, Team> = {
  'home-1': { id: 'home-1', name: 'Étoile Filante' },
  'away-1': { id: 'away-1', name: 'ASKO' }
};

const MOCK_PLAYERS: Player[] = [
  { id: 'player-1', first_name: 'Koffi', last_name: 'Attiogbé', team_id: 'home-1' },
  { id: 'player-2', first_name: 'Komlan', last_name: 'Agbéko', team_id: 'home-1' },
  { id: 'player-3', first_name: 'Mawuko', last_name: 'Dodzi', team_id: 'home-1' },
  { id: 'player-4', first_name: 'Sénam', last_name: 'Hounkpévi', team_id: 'away-1' },
  { id: 'player-5', first_name: 'Kokou', last_name: 'Mensah', team_id: 'away-1' },
  { id: 'player-6', first_name: 'Yawo', last_name: 'Agbéko', team_id: 'away-1' }
];

const MOCK_EVENTS: MatchEvent[] = [
  {
    id: 'event-1',
    type: 'goal',
    minute: 23,
    player_id: 'player-1',
    team_id: 'home-1',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    players: MOCK_PLAYERS[0],
    teams: MOCK_TEAMS['home-1']
  },
  {
    id: 'event-2',
    type: 'card',
    minute: 45,
    player_id: 'player-4',
    team_id: 'away-1',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    players: MOCK_PLAYERS[3],
    teams: MOCK_TEAMS['away-1']
  },
  {
    id: 'event-3',
    type: 'goal',
    minute: 67,
    player_id: 'player-5',
    team_id: 'away-1',
    created_at: new Date(Date.now() - 10800000).toISOString(),
    players: MOCK_PLAYERS[4],
    teams: MOCK_TEAMS['away-1']
  }
];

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
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [formData, setFormData] = useState({
    type: '' as 'goal' | 'card' | 'substitution' | '',
    team_id: '',
    player_id: '',
    minute: ''
  });
  const { toast } = useToast();

  useEffect(() => {
    loadData();
    setupRealtimeSimulation();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [matchId]);

  // Simulation de connexion temps réel
  const setupRealtimeSimulation = () => {
    // Simuler la connexion après 1 seconde
    setTimeout(() => {
      setRealtimeConnected(true);
      console.log('Admin match events realtime connected (simulated)');
    }, 1000);

    // Simuler une déconnexion aléatoire pour tester
    intervalRef.current = setInterval(() => {
      // 10% de chance de changer l'état de connexion
      if (Math.random() < 0.1) {
        setRealtimeConnected(prev => {
          const newState = !prev;
          console.log(`Admin match events realtime ${newState ? 'connected' : 'disconnected'} (simulated)`);
          return newState;
        });
      }
    }, 30000); // Vérifier toutes les 30 secondes
  };

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Simulation de chargement des données
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Filtrer les événements pour ce match
      const matchEvents = MOCK_EVENTS.filter(e => 
        e.team_id === homeTeamId || e.team_id === awayTeamId
      ).map(event => ({
        ...event,
        players: MOCK_PLAYERS.find(p => p.id === event.player_id),
        teams: MOCK_TEAMS[event.team_id]
      }));
      
      setEvents(matchEvents);
      
      // Filtrer les joueurs des deux équipes
      const teamPlayers = MOCK_PLAYERS.filter(p => 
        p.team_id === homeTeamId || p.team_id === awayTeamId
      );
      setPlayers(teamPlayers);
      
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
      // Validation
      if (!formData.type || !formData.team_id) {
        toast({
          title: "Erreur",
          description: "Veuillez remplir tous les champs obligatoires",
          variant: "destructive"
        });
        return;
      }

      // Simulation d'insertion
      await new Promise(resolve => setTimeout(resolve, 500));

      const newEvent: MatchEvent = {
        id: `event-${Date.now()}`,
        type: formData.type as 'goal' | 'card' | 'substitution',
        team_id: formData.team_id,
        player_id: formData.player_id || undefined,
        minute: formData.minute ? parseInt(formData.minute) : undefined,
        created_at: new Date().toISOString(),
        players: formData.player_id ? players.find(p => p.id === formData.player_id) : undefined,
        teams: MOCK_TEAMS[formData.team_id]
      };

      // Ajouter le nouvel événement à la liste
      setEvents(prev => [...prev, newEvent].sort((a, b) => (a.minute || 0) - (b.minute || 0)));

      // Si c'est un but, simuler l'envoi de notification
      if (formData.type === 'goal') {
        await simulateGoalNotification(newEvent);
      }

      toast({
        title: "Événement ajouté",
        description: `Nouvel événement ajouté avec succès`,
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

  const simulateGoalNotification = async (event: MatchEvent) => {
    try {
      const player = players.find(p => p.id === event.player_id);
      const playerName = player ? `${player.first_name} ${player.last_name}` : 'Joueur inconnu';
      const minute = event.minute ? `à la ${event.minute}e minute` : '';
      
      // Simulation de récupération des favoris
      const mockFavorites = ['user1', 'user2', 'user3'];
      
      if (mockFavorites.length > 0) {
        console.log('Notifications envoyées:', {
          users: mockFavorites,
          message: `⚽ But de ${playerName} ${minute}`,
          match_id: matchId
        });
        
        toast({
          title: "Notifications envoyées",
          description: `Notification de but envoyée à ${mockFavorites.length} utilisateur(s)`,
        });
      }
    } catch (error) {
      console.error('Error simulating notifications:', error);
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

  const getTeamName = (teamId: string) => {
    return MOCK_TEAMS[teamId]?.name || 'Équipe inconnue';
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          <span className="ml-2">Chargement des événements...</span>
        </CardContent>
      </Card>
    );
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
                    onValueChange={(value: 'goal' | 'card' | 'substitution') => setFormData({ ...formData, type: value })}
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
                      <SelectItem value={homeTeamId}>{getTeamName(homeTeamId)} (Domicile)</SelectItem>
                      <SelectItem value={awayTeamId}>{getTeamName(awayTeamId)} (Extérieur)</SelectItem>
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