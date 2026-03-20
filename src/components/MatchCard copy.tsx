import { Clock, MapPin } from "lucide-react";

interface MatchCardProps {
  teamA: string;
  teamB: string;
  scoreA?: number;
  scoreB?: number;
  date: string;
  time: string;
  venue: string;
  status: "upcoming" | "live" | "finished";
  group?: string;
  events?: { minute: number; type: string; player: string; team: string }[];
}

const MatchCard = ({ teamA, teamB, scoreA, scoreB, date, time, venue, status, group, events }: MatchCardProps) => {
  return (
    <div className="bg-card rounded-xl border border-border p-5 hover:border-primary/40 transition-all hover:glow-green">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {group || "Match"}
        </span>
        {status === "live" && (
          <span className="flex items-center gap-1.5 text-xs font-bold text-destructive">
            <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
            EN DIRECT
          </span>
        )}
        {status === "finished" && (
          <span className="text-xs font-medium text-muted-foreground">Terminé</span>
        )}
        {status === "upcoming" && (
          <span className="text-xs font-medium text-gold">{date}</span>
        )}
      </div>

      {/* Teams & Score */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 text-right">
          <p className="font-display font-bold text-foreground">{teamA}</p>
        </div>
        <div className="flex items-center gap-3">
          {status !== "upcoming" ? (
            <>
              <span className={`font-display text-2xl font-black text-foreground ${status === "live" ? "animate-score-pop" : ""}`}>
                {scoreA}
              </span>
              <span className="text-muted-foreground font-bold">-</span>
              <span className={`font-display text-2xl font-black text-foreground ${status === "live" ? "animate-score-pop" : ""}`}>
                {scoreB}
              </span>
            </>
          ) : (
            <span className="font-display text-lg font-bold text-gold">{time}</span>
          )}
        </div>
        <div className="flex-1">
          <p className="font-display font-bold text-foreground">{teamB}</p>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {time}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {venue}
        </span>
      </div>

      {/* Events */}
      {events && events.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border space-y-2">
          {events.map((e, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span className="text-gold font-mono font-bold w-8">{e.minute}'</span>
              <span className="text-muted-foreground">{e.type === "goal" ? "⚽" : e.type === "yellow" ? "🟨" : "🟥"}</span>
              <span className="text-foreground">{e.player}</span>
              <span className="text-muted-foreground">({e.team})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MatchCard;
