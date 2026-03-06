import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { MatchEvent } from '@/components/MatchCard';

interface MatchTimelineProps {
  events: MatchEvent[];
}

export const MatchTimeline = ({ events }: MatchTimelineProps) => {
  return (
    <Card className="border-none shadow-sm bg-white">
      <CardContent className="p-4">
        <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
          <div className="w-1 h-4 bg-primary rounded-full"></div>
          Faits de match
        </h3>
        <div className="space-y-4 relative before:absolute before:left-1/2 before:top-2 before:bottom-2 before:w-px before:bg-gray-100 before:-translate-x-1/2">
          {events.map((event, idx) => (
            <div key={idx} className={`flex items-center ${event.team === 'home' ? 'flex-row' : 'flex-row-reverse'}`}>
              <div className={`w-[45%] ${event.team === 'home' ? 'text-right pr-4' : 'text-left pl-4'}`}>
                <p className="text-sm font-bold text-gray-900">{event.player}</p>
                <p className="text-xs text-muted-foreground capitalize">{event.type === 'sub' ? 'Remplacement' : event.type === 'goal' ? 'But' : 'Carton'}</p>
              </div>
              <div className="w-[10%] flex justify-center relative z-10">
                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold bg-white ${
                  event.type === 'goal' ? 'border-green-500 text-green-700' : 
                  event.type === 'card' ? 'border-yellow-400 text-yellow-700' : 
                  'border-gray-200 text-gray-600'
                }`}>
                  {event.minute}'
                </div>
              </div>
              <div className="w-[45%]" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
