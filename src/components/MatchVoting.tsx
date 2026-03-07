import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Trophy, Vote, Users } from 'lucide-react';

// Types
interface Player {
  id: string;
  first_name: string;
  last_name: string;
  position?: string;
  jersey_number?: number;
  team_id: string;
}

interface Team {
  id: string;
  name: string;
  logo?: string;
}

interface Vote {
  user_id: string;
  match_id: string;
  player_id: string;
}

interface VoteResult {
  player_id: string;
  vote_count: number;
  players: Player;
}

interface MatchVotingProps {
  matchId: string;
  homeTeamId: string;
  awayTeamId: string;
  matchStatus: string;
}

// Données constantes pour les équipes
const MOCK_TEAMS: Team[] = [
  { id: 't1', name: 'Paris Saint-Germain' },
  { id: 't2', name: 'Olympique de Marseille' }
];

// Données constantes pour les joueurs
const MOCK_PLAYERS: Player[] = [
  // PSG
  { id: 'p1', first_name: 'Kylian', last_name: 'Mbappé', position: 'Attaquant', jersey_number: 7, team_id: 't1' },
  { id: 'p2', first_name: 'Kang-in', last_name: 'Lee', position: 'Milieu', jersey_number: 19, team_id: 't1' },
  { id: 'p3', first_name: 'Marquinhos', last_name: '', position: 'Défenseur', jersey_number: 5, team_id: 't1' },
  { id: 'p4', first_name: 'Gianluigi', last_name: 'Donnarumma', position: 'Gardien', jersey_number: 99, team_id: 't1' },
  { id: 'p5', first_name: 'Ousmane', last_name: 'Dembélé', position: 'Attaquant', jersey_number: 10, team_id: 't1' },
  
  // OM
  { id: 'p6', first_name: 'Pierre-Emerick', last_name: 'Aubameyang', position: 'Attaquant', jersey_number: 10, team_id: 't2' },
  { id: 'p7', first_name: 'Jordan', last_name: 'Veretout', position: 'Milieu', jersey_number: 27, team_id: 't2' },
  { id: 'p8', first_name: 'Leonardo', last_name: 'Balerdi', position: 'Défenseur', jersey_number: 5, team_id: 't2' },
  { id: 'p9', first_name: 'Pau', last_name: 'Lopez', position: 'Gardien', jersey_number: 16, team_id: 't2' },
  { id: 'p10', first_name: 'Amine', last_name: 'Harit', position: 'Milieu', jersey_number: 11, team_id: 't2' }
];

// Stockage local des votes (simule une base de données)
const VOTE_STORAGE_KEY = 'match_votes';

const MatchVoting: React.FC<MatchVotingProps> = ({
  matchId,
  homeTeamId,
  awayTeamId,
  matchStatus
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [players] = useState<Player[]>(MOCK_PLAYERS);
  const [teams] = useState<Team[]>(MOCK_TEAMS);
  const [selectedPlayer, setSelectedPlayer] = useState<string>('');
  const [userVote, setUserVote] = useState<string | null>(null);
  const [voteResults, setVoteResults] = useState<VoteResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [showResults, setShowResults] = useState(false);

  // Fonction pour récupérer les votes depuis le localStorage
  const getStoredVotes = (): Vote[] => {
    try {
      const stored = localStorage.getItem(VOTE_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading votes from localStorage:', error);
      return [];
    }
  };

  // Fonction pour sauvegarder les votes dans le localStorage
  const saveVotes = (votes: Vote[]) => {
    try {
      localStorage.setItem(VOTE_STORAGE_KEY, JSON.stringify(votes));
    } catch (error) {
      console.error('Error saving votes to localStorage:', error);
    }
  };

  useEffect(() => {
    if (matchStatus === 'finished') {
      loadData();
    }
  }, [matchId, matchStatus, user]);

  const loadData = () => {
    try {
      // Récupérer tous les votes
      const allVotes = getStoredVotes();
      
      // Filtrer les votes pour ce match
      const matchVotes = allVotes.filter(v => v.match_id === matchId);

      // Vérifier si l'utilisateur a déjà voté
      if (user) {
        const existingVote = matchVotes.find(v => v.user_id === user.id);
        if (existingVote) {
          setUserVote(existingVote.player_id);
          setShowResults(true);
        }
      }

      // Compter les votes par joueur
      const voteCount: { [key: string]: number } = {};
      matchVotes.forEach(vote => {
        voteCount[vote.player_id] = (voteCount[vote.player_id] || 0) + 1;
      });

      // Créer les résultats
      const results = Object.entries(voteCount)
        .map(([playerId, count]) => {
          const player = players.find(p => p.id === playerId);
          return {
            player_id: playerId,
            vote_count: count,
            players: player as Player
          };
        })
        .filter(result => result.players) // Ignorer les votes pour des joueurs qui n'existent plus
        .sort((a, b) => b.vote_count - a.vote_count);

      setVoteResults(results);
    } catch (error) {
      console.error('Error loading voting data:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données de vote",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async () => {
    if (!user || !selectedPlayer) return;

    try {
      // Récupérer les votes existants
      const allVotes = getStoredVotes();

      // Vérifier si l'utilisateur a déjà voté pour ce match
      const hasVoted = allVotes.some(
        v => v.user_id === user.id && v.match_id === matchId
      );

      if (hasVoted) {
        toast({
          title: "Vote déjà enregistré",
          description: "Vous avez déjà voté pour ce match",
          variant: "destructive"
        });
        return;
      }

      // Ajouter le nouveau vote
      const newVote: Vote = {
        user_id: user.id,
        match_id: matchId,
        player_id: selectedPlayer
      };

      const updatedVotes = [...allVotes, newVote];
      saveVotes(updatedVotes);

      setUserVote(selectedPlayer);
      setShowResults(true);
      
      toast({
        title: "Vote enregistré",
        description: "Votre vote a été enregistré avec succès",
      });

      // Recharger les résultats
      loadData();
    } catch (error) {
      console.error('Error voting:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer votre vote",
        variant: "destructive"
      });
    }
  };

  const getTeamName = (teamId: string) => {
    return teams.find(t => t.id === teamId)?.name || 'Équipe inconnue';
  };

  const getPlayersByTeam = (teamId: string) => {
    return players.filter(p => p.team_id === teamId);
  };

  // Ne pas afficher si le match n'est pas terminé
  if (matchStatus !== 'finished') {
    return null;
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Vote du public
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center p-4">
            <div className="animate-pulse text-muted-foreground">
              Chargement...
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Vote du public
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-6">
          <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">
            Connectez-vous pour voter pour le meilleur joueur du match
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          {showResults ? 'Résultats du vote' : 'Votez pour le meilleur joueur'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showResults ? (
          <div className="space-y-4">
            {userVote && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-700 text-sm">
                  ✅ Vous avez voté pour{' '}
                  <strong>
                    {(() => {
                      const player = players.find(p => p.id === userVote);
                      return player ? `${player.first_name} ${player.last_name}`.trim() : 'Joueur inconnu';
                    })()}
                  </strong>
                </p>
              </div>
            )}
            
            {voteResults.length > 0 ? (
              <div className="space-y-3">
                <h4 className="font-medium">Top des joueurs les plus votés :</h4>
                {voteResults.slice(0, 3).map((result, index) => (
                  <div
                    key={result.player_id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Badge variant={index === 0 ? 'default' : 'outline'}>
                        #{index + 1}
                      </Badge>
                      <div>
                        <div className="font-medium">
                          {result.players.first_name} {result.players.last_name}
                          {result.players.jersey_number && (
                            <span className="text-muted-foreground ml-1">
                              #{result.players.jersey_number}
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {getTeamName(result.players.team_id)}
                          {result.players.position && (
                            <span> • {result.players.position}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{result.vote_count}</span>
                      <span className="text-xs text-muted-foreground">
                        vote{result.vote_count > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground">
                Aucun vote pour ce match pour le moment. Soyez le premier à voter !
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">
              Qui a été le meilleur joueur de ce match selon vous ?
            </p>
            
            <RadioGroup value={selectedPlayer} onValueChange={setSelectedPlayer}>
              {[homeTeamId, awayTeamId].map((teamId) => {
                const teamPlayers = getPlayersByTeam(teamId);
                if (teamPlayers.length === 0) return null;

                return (
                  <div key={teamId} className="space-y-3">
                    <h4 className="font-medium text-sm text-primary">
                      {getTeamName(teamId)}
                    </h4>
                    <div className="grid grid-cols-1 gap-2 ml-4">
                      {teamPlayers.map((player) => (
                        <div key={player.id} className="flex items-center space-x-2">
                          <RadioGroupItem value={player.id} id={player.id} />
                          <Label 
                            htmlFor={player.id} 
                            className="flex-1 cursor-pointer hover:text-primary transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <span>
                                {player.first_name} {player.last_name}
                                {player.jersey_number && (
                                  <span className="text-muted-foreground ml-1">
                                    #{player.jersey_number}
                                  </span>
                                )}
                              </span>
                              {player.position && (
                                <span className="text-xs text-muted-foreground">
                                  {player.position}
                                </span>
                              )}
                            </div>
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </RadioGroup>

            <Button 
              onClick={handleVote} 
              disabled={!selectedPlayer}
              className="w-full"
            >
              <Vote className="h-4 w-4 mr-2" />
              Voter
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MatchVoting;