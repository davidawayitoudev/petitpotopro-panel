// pages/admin/components/tournois/MVPLeaderboard.tsx
import { Award, TrendingUp, Users as UsersIcon, Star, Loader, AlertCircle } from "lucide-react";
import { MVPStats } from "@/data/models/MVP";

interface MVPLeaderboardProps {
  stats: MVPStats | null;
  loading: boolean;
  error: string | null;
}

const MVPLeaderboard = ({ stats, loading, error }: MVPLeaderboardProps) => {
  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex justify-center py-8">
          <Loader className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="text-center py-4">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!stats || stats.topPlayers.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="text-center py-8">
          <Award className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">Aucun vote MVP pour le moment</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg text-[#1E293B] flex items-center gap-2">
          <Award className="w-5 h-5 text-yellow-500" />
          Top 10 Meilleurs Joueurs (MVP)
        </h3>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500">Total votes: {stats.totalVotes}</span>
          <span className="text-gray-500">Joueurs: {stats.totalVoters}</span>
        </div>
      </div>

      <div className="space-y-2">
        {stats.topPlayers.map((player, index) => {
          const medalColor = index === 0 ? 'text-yellow-500' : index === 1 ? 'text-gray-400' : index === 2 ? 'text-amber-600' : 'text-gray-300';
          
          return (
            <div 
              key={player.playerId}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3 flex-1">
                <span className={`font-bold text-lg w-8 ${medalColor}`}>
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${player.rank}`}
                </span>
                
                {/* Photo du joueur */}
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                  {player.playerPhoto ? (
                    <img src={player.playerPhoto} alt={player.playerName} className="w-full h-full object-cover" />
                  ) : (
                    <UsersIcon className="w-5 h-5 text-primary" />
                  )}
                </div>
                
                {/* Infos joueur */}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#1E293B]">{player.playerName}</span>
                    {player.playerClub && (
                      <span className="text-xs px-2 py-0.5 bg-gray-200 rounded-full text-gray-600">
                        {player.playerClub}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {player.playerStats?.buts || 0} buts
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3 h-3" />
                      {player.playerStats?.passes || 0} passes
                    </span>
                  </div>
                </div>
              </div>

              {/* Votes */}
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="font-bold text-primary">{player.votes} votes</div>
                  <div className="text-xs text-gray-500">{player.percentage}%</div>
                </div>
                <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${player.percentage || 0}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between text-sm text-gray-500">
        <span>Moyenne votes/joueur: {stats.averageVotesPerPlayer}</span>
        <span>Dernière mise à jour: {new Date(stats.lastUpdated).toLocaleString('fr-FR')}</span>
      </div>
    </div>
  );
};

export default MVPLeaderboard;