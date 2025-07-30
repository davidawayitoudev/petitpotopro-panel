import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Goal, Clock, AlertTriangle } from 'lucide-react';
import { formatTogoLocalTime } from '@/lib/dateUtils';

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

const MatchEvents: React.FC<MatchEventsProps> = ({ matchId }) => {
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEvents();
  }, [matchId]);

  const loadEvents = async () => {
    try {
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
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  // const getEventIcon = (type: string) => {
  //   switch (type) {
  //     case 'goal':
  //       return <Goal className="h-4 w-4 text-green-600" />;
  //     case 'card':
  //       return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
  //     default:
  //       return <Clock className="h-4 w-4" />;
  //   }
  // };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'goal':
        return '⚽';
      case 'own_goal':
        return '⚽';
      case 'card':
        return '🟨';
      case 'card':
        return '🟥';
      case 'substitution':
        return '🔄';
      case 'penalty':
        return '⚽';
      default:
        return '🔄';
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

  if (loading) {
    return <div className="flex justify-center p-4">Chargement...</div>;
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
            Aucun événement enregistré
          </p>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {events.map((event) => (
              <div
                key={event.id}
                className="flex items-center justify-between p-3 border rounded-lg"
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

export default MatchEvents;
