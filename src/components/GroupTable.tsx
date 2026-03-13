interface Team {
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

interface GroupTableProps {
  name: string;
  teams: Team[];
}

const GroupTable = ({ name, teams }: GroupTableProps) => {
  const sorted = [...teams].sort((a, b) => b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga));

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="px-5 py-3 border-b border-border gradient-primary">
        <h3 className="font-display font-bold text-primary-foreground">{name}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground text-xs">
              <th className="text-left px-5 py-3 font-medium">#</th>
              <th className="text-left px-3 py-3 font-medium">Équipe</th>
              <th className="px-3 py-3 font-medium text-center">MJ</th>
              <th className="px-3 py-3 font-medium text-center">G</th>
              <th className="px-3 py-3 font-medium text-center">N</th>
              <th className="px-3 py-3 font-medium text-center">P</th>
              <th className="px-3 py-3 font-medium text-center">BP</th>
              <th className="px-3 py-3 font-medium text-center">BC</th>
              <th className="px-3 py-3 font-medium text-center">Pts</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((team, i) => (
              <tr
                key={team.name}
                className={`border-b border-border/50 last:border-0 transition-colors hover:bg-muted/50 ${
                  i < 2 ? "bg-primary/5" : ""
                }`}
              >
                <td className="px-5 py-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    i < 2 ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}>
                    {i + 1}
                  </span>
                </td>
                <td className="px-3 py-3 font-semibold text-foreground">{team.name}</td>
                <td className="px-3 py-3 text-center text-muted-foreground">{team.played}</td>
                <td className="px-3 py-3 text-center text-success font-medium">{team.won}</td>
                <td className="px-3 py-3 text-center text-muted-foreground">{team.drawn}</td>
                <td className="px-3 py-3 text-center text-destructive font-medium">{team.lost}</td>
                <td className="px-3 py-3 text-center text-muted-foreground">{team.gf}</td>
                <td className="px-3 py-3 text-center text-muted-foreground">{team.ga}</td>
                <td className="px-3 py-3 text-center">
                  <span className="font-display font-bold text-gold">{team.points}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GroupTable;
