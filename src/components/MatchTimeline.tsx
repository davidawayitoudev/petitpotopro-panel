// import React from 'react';
// import { Card, CardContent } from '@/components/ui/card';
// import { MatchEvent } from '@/components/MatchCard';
// import { Goal, Replace, Clock } from 'lucide-react';

// interface MatchTimelineProps {
//   events: MatchEvent[];
// }

// const EventIcon = ({ event }: { event: MatchEvent }) => {
//   if (event.type === 'goal') return <Goal className="h-4 w-4 text-green-600 shrink-0" />;
//   if (event.type === 'card' && event.detail?.toUpperCase() === 'RED') return <div className="w-3 h-4 bg-red-500 rounded-sm border border-red-600 shrink-0" />;
//   if (event.type === 'card') return <div className="w-3 h-4 bg-yellow-400 rounded-sm border border-yellow-500 shrink-0" />;
//   if (event.type === 'sub') return <Replace className="h-4 w-4 text-blue-500 shrink-0" />;
//   return <div className="w-4 h-4 shrink-0" />; // Placeholder for unknown events
// };

// export const MatchTimeline = ({ events }: MatchTimelineProps) => {
//   return (
//     <Card className="border-none shadow-sm bg-white">
//       <CardContent className="p-4">
//         <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
//           <Clock className="w-4 h-4 text-gray-500" />
//           Faits de match
//         </h3>
//         {(!events || events.length === 0) ? (
//           <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed">
//             <p className="text-sm text-gray-500 font-semibold">Aucun fait de match à afficher.</p>
//             <p className="text-xs text-gray-400 mt-1">Les événements apparaîtront ici en temps réel.</p>
//           </div>
//         ) : (
//         <div className="space-y-4 relative before:absolute before:left-1/2 before:top-2 before:bottom-2 before:w-px before:bg-gray-100 before:-translate-x-1/2">
//           {events.map((event, idx) => (
//             <div key={idx} className={`flex items-center ${event.team === 'home' ? 'flex-row' : 'flex-row-reverse'}`}>
//               <div className={`w-[45%] flex items-center gap-2 ${event.team === 'home' ? 'flex-row-reverse text-right pr-4' : 'text-left pl-4'}`}>
//                 <EventIcon event={event} />
//                 <div>
//                   <p className="text-sm font-bold text-gray-900">{event.player}</p>
//                   <p className="text-xs text-muted-foreground capitalize">{event.type === 'sub' ? 'Remplacement' : event.type === 'goal' ? 'But' : 'Carton'}</p>
//                 </div>
//               </div>
//               <div className="w-[10%] flex justify-center relative z-10">
//                 <div className="w-8 h-8 rounded-full border-2 border-gray-200 flex items-center justify-center text-xs font-bold bg-white text-gray-600">
//                   {event.minute}'
//                 </div>
//               </div>
//               <div className="w-[45%]" />
//             </div>
//           ))}
//         </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// };


// components/MatchTimeline.tsx
import React from 'react';

interface MatchTimelineEvent {
  type: string;
  minute: number;
  player: string;
  team: 'home' | 'away';
  [key: string]: any;
}

interface MatchTimelineProps {
  events: MatchTimelineEvent[];
  homeTeam?: string;
  awayTeam?: string;
}

export const MatchTimeline: React.FC<MatchTimelineProps> = ({ events, homeTeam, awayTeam }) => {
  if (!events || events.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <p className="text-sm">Aucun événement pour le moment</p>
      </div>
    );
  }

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'goal':
        return { icon: '⚽', bgClass: 'bg-green-100', textClass: 'text-green-600', borderClass: 'border-green-200' };
      case 'yellow-card':
        return { icon: '🟨', bgClass: 'bg-yellow-100', textClass: 'text-yellow-600', borderClass: 'border-yellow-200' };
      case 'red-card':
        return { icon: '🟥', bgClass: 'bg-red-100', textClass: 'text-red-600', borderClass: 'border-red-200' };
      default:
        return { icon: '⚽', bgClass: 'bg-green-100', textClass: 'text-green-600', borderClass: 'border-green-200' };
    }
  };

  return (
    <div className="relative">
      {/* Ligne verticale centrale */}
      <div className="absolute left-1/2 transform -translate-x-1/2 w-0.5 bg-gradient-to-b from-green-400 via-green-500 to-green-600 rounded-full" style={{ height: 'calc(100% - 40px)', top: '20px' }} />
      
      <div className="space-y-6">
        {events.map((event, idx) => {
          const { icon, bgClass, textClass, borderClass } = getEventIcon(event.type);
          const isHome = event.team === 'home';
          const teamName = isHome ? (homeTeam || 'Domicile') : (awayTeam || 'Extérieur');
          
          return (
            <div key={idx} className={`relative flex items-center ${isHome ? 'flex-row' : 'flex-row-reverse'}`}>
              {/* Ligne de branche horizontale */}
              <div className={`absolute ${isHome ? 'left-1/2' : 'right-1/2'} w-8 h-0.5 bg-green-400`} 
                   style={{ [isHome ? 'right' : 'left']: 'auto', top: '50%', transform: 'translateY(-50%)' }} />
              
              {/* Contenu de l'événement */}
              <div className={`w-5/12 ${isHome ? 'text-right pr-6' : 'text-left pl-6'}`}>
                <div className={`inline-block ${isHome ? 'text-right' : 'text-left'}`}>
                  <div className="flex items-center gap-2 mb-1 justify-end">
                    <span className="text-xs font-bold text-gray-500">{teamName}</span>
                    {isHome && <div className={`w-2 h-2 rounded-full ${textClass.replace('text-', 'bg-')}`} />}
                  </div>
                  <p className="text-sm font-semibold text-gray-800">{event.player}</p>
                  <p className="text-xs text-gray-400">{event.type === 'goal' ? 'But' : event.type === 'yellow-card' ? 'Carton jaune' : 'Carton rouge'}</p>
                </div>
              </div>
              
              {/* Cercle central avec icône */}
              <div className="relative z-10 flex-shrink-0 w-12 h-12">
                <div className={`absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full ${bgClass} border-2 ${borderClass} flex items-center justify-center shadow-md`}>
                  <span className="text-xl">{icon}</span>
                </div>
              </div>
              
              {/* Minute */}
              <div className={`w-5/12 ${isHome ? 'text-left pl-6' : 'text-right pr-6'}`}>
                <div className="inline-block">
                  <span className="font-mono text-sm font-bold text-green-600 bg-green-50 px-3 py-1 rounded-full">
                    {event.minute}'
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};