import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { MatchEvent } from '@/components/MatchCard';
import { Goal, Replace, Clock } from 'lucide-react';

interface MatchTimelineProps {
  events: MatchEvent[];
}

const EventIcon = ({ event }: { event: MatchEvent }) => {
  if (event.type === 'goal') return <Goal className="h-4 w-4 text-green-600 shrink-0" />;
  if (event.type === 'card' && event.detail?.toUpperCase() === 'RED') return <div className="w-3 h-4 bg-red-500 rounded-sm border border-red-600 shrink-0" />;
  if (event.type === 'card') return <div className="w-3 h-4 bg-yellow-400 rounded-sm border border-yellow-500 shrink-0" />;
  if (event.type === 'sub') return <Replace className="h-4 w-4 text-blue-500 shrink-0" />;
  return <div className="w-4 h-4 shrink-0" />; // Placeholder for unknown events
};

export const MatchTimeline = ({ events }: MatchTimelineProps) => {
  return (
    <Card className="border-none shadow-sm bg-white">
      <CardContent className="p-4">
        <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-500" />
          Faits de match
        </h3>
        {(!events || events.length === 0) ? (
          <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed">
            <p className="text-sm text-gray-500 font-semibold">Aucun fait de match à afficher.</p>
            <p className="text-xs text-gray-400 mt-1">Les événements apparaîtront ici en temps réel.</p>
          </div>
        ) : (
        <div className="space-y-4 relative before:absolute before:left-1/2 before:top-2 before:bottom-2 before:w-px before:bg-gray-100 before:-translate-x-1/2">
          {events.map((event, idx) => (
            <div key={idx} className={`flex items-center ${event.team === 'home' ? 'flex-row' : 'flex-row-reverse'}`}>
              <div className={`w-[45%] flex items-center gap-2 ${event.team === 'home' ? 'flex-row-reverse text-right pr-4' : 'text-left pl-4'}`}>
                <EventIcon event={event} />
                <div>
                  <p className="text-sm font-bold text-gray-900">{event.player}</p>
                  <p className="text-xs text-muted-foreground capitalize">{event.type === 'sub' ? 'Remplacement' : event.type === 'goal' ? 'But' : 'Carton'}</p>
                </div>
              </div>
              <div className="w-[10%] flex justify-center relative z-10">
                <div className="w-8 h-8 rounded-full border-2 border-gray-200 flex items-center justify-center text-xs font-bold bg-white text-gray-600">
                  {event.minute}'
                </div>
              </div>
              <div className="w-[45%]" />
            </div>
          ))}
        </div>
        )}
      </CardContent>
    </Card>
  );
};
