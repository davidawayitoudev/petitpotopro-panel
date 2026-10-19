import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart2, ShieldAlert, Flag } from 'lucide-react';

interface MatchStats {
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

interface MatchEventsProps {
  matchId?: string;
  stats?: MatchStats;
}

const MatchEvents: React.FC<MatchEventsProps> = ({ matchId, stats }) => {
  const safeStats: MatchStats = stats ?? {
    homeCorners: 0,
    awayCorners: 0,
    homeFouls: 0,
    awayFouls: 0,
    homeYellowCards: 0,
    awayYellowCards: 0,
    homeRedCards: 0,
    awayRedCards: 0,
  };

  if (matchId && !stats) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Les statistiques détaillées de ce match ne sont pas encore disponibles.
      </div>
    );
  }
  const renderStatBar = (label: string, home: number, away: number, colorClass: string, icon: React.ReactNode) => {
    const total = (home + away) || 1;
    const homePercent = (home / total) * 100;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          <span className="flex items-center gap-1.5 w-12 justify-start text-black text-sm">{home}</span>
          <span className="flex items-center gap-1">
            {icon}
            {label}
          </span>
          <span className="flex items-center gap-1.5 w-12 justify-end text-black text-sm">{away}</span>
        </div>
        <div className="relative w-full h-2 bg-gray-100 rounded-full overflow-hidden flex">
          <div 
            className={`h-full ${colorClass} transition-all duration-700 ease-out border-r border-white`} 
            style={{ width: `${homePercent}%` }} 
          />
          <div 
            className="h-full bg-gray-300 opacity-40 transition-all duration-700 ease-out" 
            style={{ width: `${100 - homePercent}%` }} 
          />
        </div>
      </div>
    );
  };

  return (
    <Card className="border-none shadow-sm bg-white overflow-hidden">
      <div className="bg-slate-50 px-4 py-2 border-b border-slate-100 flex items-center gap-2">
        <BarChart2 className="w-4 h-4 text-primary" />
        <span className="text-xs font-bold uppercase">Statistiques du match</span>
      </div>
      <CardContent className="p-5 space-y-6">
        {renderStatBar("Corners", safeStats.homeCorners, safeStats.awayCorners, "bg-blue-500", <Flag className="w-3 h-3" />)}
        {renderStatBar("Fautes", safeStats.homeFouls, safeStats.awayFouls, "bg-orange-500", <ShieldAlert className="w-3 h-3" />)}

        <div className="pt-2 grid grid-cols-2 gap-8">
          {/* Cartons Domicile */}
          <div className="flex justify-center items-center gap-4 bg-slate-50 py-2 rounded-xl">
             <div className="flex items-center gap-1.5">
                <div className="w-3 h-4 bg-yellow-400 rounded-sm shadow-sm animate-pulse" />
                <span className="text-sm font-bold">{safeStats.homeYellowCards}</span>
             </div>
             <div className="flex items-center gap-1.5">
                <div className="w-3 h-4 bg-red-500 rounded-sm shadow-sm" />
                <span className="text-sm font-bold">{safeStats.homeRedCards}</span>
             </div>
          </div>
          {/* Cartons Extérieur */}
          <div className="flex justify-center items-center gap-4 bg-slate-50 py-2 rounded-xl">
             <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold">{safeStats.awayYellowCards}</span>
                <div className="w-3 h-4 bg-yellow-400 rounded-sm shadow-sm animate-pulse" />
             </div>
             <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold">{safeStats.awayRedCards}</span>
                <div className="w-3 h-4 bg-red-500 rounded-sm shadow-sm" />
             </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MatchEvents;