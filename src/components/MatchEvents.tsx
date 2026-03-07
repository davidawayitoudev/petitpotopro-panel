import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';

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
  type: string;
  minute?: number;
  player_id?: string;
  team_id: string;
  created_at: string;
  players?: Player;
  teams?: Team;
}

interface MatchEventsProps {
  matchId: string;
}

// Données constantes pour les événements de match
const MOCK_EVENTS: MatchEvent[] = [
  {
    id: '1',
    type: 'goal',
    minute: 23,
    player_id: 'p1',
    team_id: 't1',
    created_at: new Date().toISOString(),
    players: {
      id: 'p1',
      first_name: 'Kang-in',
      last_name: 'Lee',
      team_id: 't1'
    },
    teams: {
      id: 't1',
      name: 'Paris Saint-Germain'
    }
  },
  {
    id: '2',
    type: 'card',
    minute: 45,
    player_id: 'p2',
    team_id: 't2',
    created_at: new Date().toISOString(),
    players: {
      id: 'p2',
      first_name: 'Nicolas',
      last_name: 'Tagliafico',
      team_id: 't2'
    },
    teams: {
      id: 't2',
      name: 'Olympique de Marseille'
    }
  },
  {
    id: '3',
    type: 'goal',
    minute: 67,
    player_id: 'p3',
    team_id: 't1',
    created_at: new Date().toISOString(),
    players: {
      id: 'p3',
      first_name: 'Kylian',
      last_name: 'Mbappé',
      team_id: 't1'
    },
    teams: {
      id: 't1',
      name: 'Paris Saint-Germain'
    }
  },
  {
    id: '4',
    type: 'substitution',
    minute: 72,
    player_id: 'p4',
    team_id: 't2',
    created_at: new Date().toISOString(),
    players: {
      id: 'p4',
      first_name: 'Amine',
      last_name: 'Harit',
      team_id: 't2'
    },
    teams: {
      id: 't2',
      name: 'Olympique de Marseille'
    }
  },
  {
    id: '5',
    type: 'own_goal',
    minute: 89,
    player_id: 'p5',
    team_id: 't2',
    created_at: new Date().toISOString(),
    players: {
      id: 'p5',
      first_name: 'Leonardo',
      last_name: 'Balerdi',
      team_id: 't2'
    },
    teams: {
      id: 't2',
      name: 'Olympique de Marseille'
    }
  }
];

const MatchEvents: React.FC<MatchEventsProps> = ({ matchId }) => {
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simuler le chargement des données
    setLoading(true);
    
    // Filtrer les événements pour le match spécifique (simulé)
    setTimeout(() => {
      // Pour simuler différents matchs, on peut retourner tous les événements
      // ou filtrer selon matchId si nécessaire
      setEvents(MOCK_EVENTS);
      setLoading(false);
    }, 500); // Délai pour simuler le chargement
  }, [matchId]);

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'goal':
        return '⚽';
      case 'own_goal':
        return '⚽ (csc)';
      case 'card':
        return '🟨';
      case 'red_card':
        return '🟥';
      case 'substitution':
        return '🔄';
      case 'penalty':
        return '⚽ (pen)';
      default:
        return '📋';
    }
  };

  const getEventLabel = (type: string) => {
    switch (type) {
      case 'goal':
        return 'But';
      case 'own_goal':
        return 'But contre son camp';
      case 'card':
        return 'Carton jaune';
      case 'red_card':
        return 'Carton rouge';
      case 'substitution':
        return 'Remplacement';
      case 'penalty':
        return 'Penalty';
      default:
        return type;
    }
  };

  const formatLocalTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Événements du Match
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center p-4">
            <div className="animate-pulse text-muted-foreground">
              Chargement des événements...
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Événements du Match
        </CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">
            Aucun événement enregistré pour ce match
          </p>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl" role="img" aria-label={event.type}>
                    {getEventIcon(event.type)}
                  </span>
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
                      {event.players 
                        ? `${event.players.first_name} ${event.players.last_name}`
                        : "Joueur non spécifié"
                      } 
                      {event.teams?.name && ` (${event.teams.name})`}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  {formatLocalTime(event.created_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MatchEvents;