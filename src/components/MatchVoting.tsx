// import React, { useState, useEffect } from 'react';
// import { supabase } from '@/integrations/supabase/client';
// import { useAuth } from '@/contexts/AuthContext';
// import { useToast } from '@/hooks/use-toast';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
// import { Label } from '@/components/ui/label';
// import { Badge } from '@/components/ui/badge';
// import { Trophy, Vote, Users } from 'lucide-react';

// interface Player {
//   id: string;
//   first_name: string;
//   last_name: string;
//   position?: string;
//   jersey_number?: number;
//   team_id: string;
// }

// interface Team {
//   id: string;
//   name: string;
// }

// interface VoteResult {
//   player_id: string;
//   vote_count: number;
//   players: Player;
// }

// interface MatchVotingProps {
//   matchId: string;
//   homeTeamId: string;
//   awayTeamId: string;
//   matchStatus: string;
// }

// const MatchVoting: React.FC<MatchVotingProps> = ({
//   matchId,
//   homeTeamId,
//   awayTeamId,
//   matchStatus
// }) => {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const [players, setPlayers] = useState<Player[]>([]);
//   const [teams, setTeams] = useState<Team[]>([]);
//   const [selectedPlayer, setSelectedPlayer] = useState<string>('');
//   const [userVote, setUserVote] = useState<string | null>(null);
//   const [voteResults, setVoteResults] = useState<VoteResult[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [showResults, setShowResults] = useState(false);

//   useEffect(() => {
//     if (matchStatus === 'finished') {
//       loadData();
//     }
//   }, [matchId, matchStatus, user]);

//   const loadData = async () => {
//     try {
//       // Load teams
//       const { data: teamsData } = await supabase
//         .from('teams')
//         .select('id, name')
//         .in('id', [homeTeamId, awayTeamId]);
      
//       if (teamsData) setTeams(teamsData);

//       // Load players from both teams
//       const { data: playersData } = await supabase
//         .from('players')
//         .select('id, first_name, last_name, position, jersey_number, team_id')
//         .in('team_id', [homeTeamId, awayTeamId])
//         .order('first_name');

//       if (playersData) setPlayers(playersData);

//       // Check if user has already voted
//       if (user) {
//         const { data: existingVote } = await supabase
//           .from('match_votes')
//           .select('player_id')
//           .eq('user_id', user.id)
//           .eq('match_id', matchId)
//           .single();

//         if (existingVote) {
//           setUserVote(existingVote.player_id);
//           setShowResults(true);
//         }
//       }

//       // Load vote results
//       const { data: votesData } = await supabase
//         .from('match_votes')
//         .select(`
//           player_id,
//           players(id, first_name, last_name, position, jersey_number, team_id)
//         `)
//         .eq('match_id', matchId);

//       if (votesData) {
//         // Count votes per player
//         const voteCount: { [key: string]: number } = {};
//         votesData.forEach(vote => {
//           voteCount[vote.player_id] = (voteCount[vote.player_id] || 0) + 1;
//         });

//         // Create results array
//         const results = Object.entries(voteCount)
//           .map(([playerId, count]) => ({
//             player_id: playerId,
//             vote_count: count,
//             players: votesData.find(v => v.player_id === playerId)?.players as Player
//           }))
//           .sort((a, b) => b.vote_count - a.vote_count);

//         setVoteResults(results);
//       }
//     } catch (error) {
//       console.error('Error loading voting data:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données de vote",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleVote = async () => {
//     if (!user || !selectedPlayer) return;

//     try {
//       const { error } = await supabase
//         .from('match_votes')
//         .insert({
//           user_id: user.id,
//           match_id: matchId,
//           player_id: selectedPlayer
//         });

//       if (error) {
//         if (error.code === '23505') { // Unique constraint violation
//           toast({
//             title: "Vote déjà enregistré",
//             description: "Vous avez déjà voté pour ce match",
//             variant: "destructive"
//           });
//         } else {
//           throw error;
//         }
//         return;
//       }

//       setUserVote(selectedPlayer);
//       setShowResults(true);
//       toast({
//         title: "Vote enregistré",
//         description: "Votre vote a été enregistré avec succès",
//       });

//       // Reload results
//       loadData();
//     } catch (error) {
//       console.error('Error voting:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible d'enregistrer votre vote",
//         variant: "destructive"
//       });
//     }
//   };

//   const getTeamName = (teamId: string) => {
//     return teams.find(t => t.id === teamId)?.name || 'Équipe inconnue';
//   };

//   const getPlayersByTeam = (teamId: string) => {
//     return players.filter(p => p.team_id === teamId);
//   };

//   if (matchStatus !== 'finished') {
//     return null;
//   }

//   if (loading) {
//     return <div className="flex justify-center p-4">Chargement...</div>;
//   }

//   if (!user) {
//     return (
//       <Card>
//         <CardContent className="text-center py-6">
//           <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
//           <p className="text-muted-foreground">
//             Connectez-vous pour voter pour le meilleur joueur du match
//           </p>
//         </CardContent>
//       </Card>
//     );
//   }

//   return (
//     <Card>
//       <CardHeader>
//         <CardTitle className="flex items-center gap-2">
//           <Trophy className="h-5 w-5" />
//           {showResults ? 'Résultats du vote' : 'Votez pour le meilleur joueur'}
//         </CardTitle>
//       </CardHeader>
//       <CardContent>
//         {showResults ? (
//           <div className="space-y-4">
//             {userVote && (
//               <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
//                 <p className="text-green-700 text-sm">
//                   ✅ Vous avez voté pour{' '}
//                   <strong>
//                     {(() => {
//                       const player = players.find(p => p.id === userVote);
//                       return player ? `${player.first_name} ${player.last_name}` : 'Joueur inconnu';
//                     })()}
//                   </strong>
//                 </p>
//               </div>
//             )}
            
//             {voteResults.length > 0 ? (
//               <div className="space-y-3">
//                 <h4 className="font-medium">Top des joueurs les plus votés :</h4>
//                 {voteResults.slice(0, 3).map((result, index) => (
//                   <div
//                     key={result.player_id}
//                     className="flex items-center justify-between p-3 border rounded-lg"
//                   >
//                     <div className="flex items-center gap-3">
//                       <Badge variant={index === 0 ? 'default' : 'outline'}>
//                         #{index + 1}
//                       </Badge>
//                       <div>
//                         <div className="font-medium">
//                           {result.players.first_name} {result.players.last_name}
//                           {result.players.jersey_number && (
//                             <span className="text-muted-foreground ml-1">
//                               #{result.players.jersey_number}
//                             </span>
//                           )}
//                         </div>
//                         <div className="text-sm text-muted-foreground">
//                           {getTeamName(result.players.team_id)}
//                           {result.players.position && (
//                             <span> • {result.players.position}</span>
//                           )}
//                         </div>
//                       </div>
//                     </div>
//                     <div className="flex items-center gap-1">
//                       <Users className="h-4 w-4 text-muted-foreground" />
//                       <span className="font-medium">{result.vote_count}</span>
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             ) : (
//               <p className="text-center text-muted-foreground">
//                 Aucun vote pour ce match
//               </p>
//             )}
//           </div>
//         ) : (
//           <div className="space-y-6">
//             <p className="text-sm text-muted-foreground">
//               Qui a été le meilleur joueur de ce match selon vous ?
//             </p>
            
//             <RadioGroup value={selectedPlayer} onValueChange={setSelectedPlayer}>
//               {[homeTeamId, awayTeamId].map((teamId) => {
//                 const teamPlayers = getPlayersByTeam(teamId);
//                 if (teamPlayers.length === 0) return null;

//                 return (
//                   <div key={teamId} className="space-y-3">
//                     <h4 className="font-medium text-sm">
//                       {getTeamName(teamId)}
//                     </h4>
//                     <div className="grid grid-cols-1 gap-2 ml-4">
//                       {teamPlayers.map((player) => (
//                         <div key={player.id} className="flex items-center space-x-2">
//                           <RadioGroupItem value={player.id} id={player.id} />
//                           <Label 
//                             htmlFor={player.id} 
//                             className="flex-1 cursor-pointer"
//                           >
//                             <div className="flex items-center justify-between">
//                               <span>
//                                 {player.first_name} {player.last_name}
//                                 {player.jersey_number && (
//                                   <span className="text-muted-foreground ml-1">
//                                     #{player.jersey_number}
//                                   </span>
//                                 )}
//                               </span>
//                               {player.position && (
//                                 <span className="text-xs text-muted-foreground">
//                                   {player.position}
//                                 </span>
//                               )}
//                             </div>
//                           </Label>
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 );
//               })}
//             </RadioGroup>

//             <Button 
//               onClick={handleVote} 
//               disabled={!selectedPlayer}
//               className="w-full"
//             >
//               <Vote className="h-4 w-4 mr-2" />
//               Voter
//             </Button>
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// };

// export default MatchVoting;



import React, { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/contexts/WalletContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { TeamAvatar } from '@/components/TeamAvatar';
import { Trophy, Star, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface MatchVotingProps {
  players: any[];
  onVoteSuccess: () => void;
  loading?: boolean;
}

const MatchVoting: React.FC<MatchVotingProps> = ({ players, onVoteSuccess, loading }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { refreshWallet } = useWallet();
  const [votingPlayer, setVotingPlayer] = useState<any>(null);
  const [isVoting, setIsVoting] = useState(false);

  const sortedPlayersForVote = [...players].sort((a, b) => {
    return (b.buts || 0) - (a.buts || 0);
  });

  const handleVote = async () => {
    if (!user) {
      toast({ title: "Connexion requise", description: "Veuillez vous connecter pour voter.", variant: "destructive" });
      navigate('/auth');
      return;
    }
    if (!votingPlayer) return;

    setIsVoting(true);
    try {
      const formData = new FormData();
      formData.append('playerId', votingPlayer.id);
      formData.append('userId', user.id);

      // On retire le header explicite : Axios s'occupe de mettre le bon Content-Type avec le "boundary"
      await api.post('/mvp', formData);

      toast({ title: "Vote enregistré !", description: `Votre vote pour ${votingPlayer.firstname} a été pris en compte.` });
      await refreshWallet(); // Déduire et mettre à jour le solde du joueur immédiatement
      setVotingPlayer(null);
      onVoteSuccess();
    } catch (error: any) {
      // 1. Dumper l'erreur exacte dans la console
      console.error('🔥 DÉTAIL DE L\'ERREUR API:', error.response?.data || error.message);
      
      // 2. Extraire le message lisible renvoyé par NestJS
      const errorData = error.response?.data;
      let displayMsg = "Impossible d'enregistrer le vote. Vérifiez votre solde.";
      if (errorData?.message) {
        displayMsg = Array.isArray(errorData.message) ? errorData.message.join(' | ') : errorData.message;
      }
      
      toast({ title: "Erreur", description: displayMsg, variant: "destructive" });
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-orange-500 text-white rounded-3xl p-6 shadow-lg text-center">
        <Star className="w-10 h-10 mx-auto mb-2 fill-white opacity-90" />
        <h3 className="font-black text-xl uppercase italic">Homme du Tournoi</h3>
        <p className="text-xs mt-1 text-orange-100">Soutenez votre joueur favori ! Chaque vote coûte 100 FCFA (votes illimités).</p>
      </div>

      <h3 className="font-black uppercase italic text-gray-800 mb-4 flex items-center gap-2">
        <Trophy className="w-5 h-5 text-green-600" /> Stats Globales
      </h3>
      
      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>
      ) : (
        <div className="space-y-3">
          {sortedPlayersForVote.length > 0 ? sortedPlayersForVote.map((player, idx) => (
            <div key={player.id || idx} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TeamAvatar logoUrl={player.avatar} name={player.lastname || 'Joueur'} size="w-10 h-10" />
                <div>
                  <h4 className="font-bold text-sm text-gray-900">{player.firstname} <span className="uppercase">{player.lastname}</span></h4>
                  <p className="text-[10px] text-gray-500 font-bold">
                    ⚽ {player.buts || 0} Buts
                  </p>
                </div>
              </div>
              <Button 
                onClick={() => setVotingPlayer(player)}
                size="sm" 
                className="bg-orange-100 text-orange-600 hover:bg-orange-500 hover:text-white font-bold rounded-xl text-xs h-8 px-4"
              >
                Voter
              </Button>
            </div>
          )) : (
            <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed text-gray-400 text-sm">Aucun joueur trouvé.</div>
          )}
        </div>
      )}

      <Dialog open={!!votingPlayer} onOpenChange={(open) => !open && setVotingPlayer(null)}>
        <DialogContent className="rounded-3xl max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-black">Confirmer le vote</DialogTitle>
            <DialogDescription className="text-center">
              Soutenez votre joueur favori pour le prix de l'Homme du Tournoi !
            </DialogDescription>
          </DialogHeader>

          {votingPlayer && (
            <div className="py-4 flex flex-col items-center">
              <TeamAvatar logoUrl={votingPlayer.avatar} name={votingPlayer.lastname || 'Joueur'} size="w-20 h-20 shadow-md mb-3" />
              <h4 className="font-bold text-lg text-gray-900">{votingPlayer.firstname} <span className="uppercase">{votingPlayer.lastname}</span></h4>
              
              <div className="mt-6 bg-orange-50 w-full p-4 rounded-2xl border border-orange-100 text-center">
                <p className="text-xs text-orange-600 font-bold uppercase tracking-widest mb-1">Coût du vote</p>
                <p className="text-2xl font-black text-orange-500">100 FCFA</p>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-2">
            <Button variant="outline" className="flex-1 rounded-xl font-bold" onClick={() => setVotingPlayer(null)} disabled={isVoting}>
              Annuler
            </Button>
            <Button className="flex-1 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold" onClick={handleVote} disabled={isVoting}>
              {isVoting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Payer & Voter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MatchVoting;