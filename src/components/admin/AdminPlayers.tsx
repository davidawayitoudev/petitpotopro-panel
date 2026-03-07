import React, { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, Users } from 'lucide-react';
// import { addAdminLog } from './AdminLogs';

// Types
interface Player {
  id: string;
  first_name: string;
  last_name: string;
  position?: string;
  jersey_number?: number;
  team_id: string;
  created_at: string;
  teams?: {
    name: string;
  };
}

interface Team {
  id: string;
  name: string;
}

interface AdminPlayersProps {
  teamId?: string;
}

// Clés pour le stockage local
const PLAYERS_STORAGE_KEY = 'admin_players';
const TEAMS_STORAGE_KEY = 'admin_teams';

// Données par défaut pour les équipes
const DEFAULT_TEAMS: Team[] = [
  { id: 'team1', name: 'Paris Saint-Germain' },
  { id: 'team2', name: 'Olympique de Marseille' },
  { id: 'team3', name: 'Olympique Lyonnais' },
  { id: 'team4', name: 'AS Monaco' },
  { id: 'team5', name: 'LOSC Lille' },
  { id: 'team6', name: 'FC Nantes' }
];

// Données par défaut pour les joueurs
const DEFAULT_PLAYERS: Player[] = [
  {
    id: 'player1',
    first_name: 'Kylian',
    last_name: 'Mbappé',
    position: 'attaquant',
    jersey_number: 7,
    team_id: 'team1',
    created_at: new Date().toISOString(),
    teams: { name: 'Paris Saint-Germain' }
  },
  {
    id: 'player2',
    first_name: 'Kang-in',
    last_name: 'Lee',
    position: 'milieu',
    jersey_number: 19,
    team_id: 'team1',
    created_at: new Date().toISOString(),
    teams: { name: 'Paris Saint-Germain' }
  },
  {
    id: 'player3',
    first_name: 'Marquinhos',
    last_name: '',
    position: 'defenseur',
    jersey_number: 5,
    team_id: 'team1',
    created_at: new Date().toISOString(),
    teams: { name: 'Paris Saint-Germain' }
  },
  {
    id: 'player4',
    first_name: 'Pierre-Emerick',
    last_name: 'Aubameyang',
    position: 'attaquant',
    jersey_number: 10,
    team_id: 'team2',
    created_at: new Date().toISOString(),
    teams: { name: 'Olympique de Marseille' }
  },
  {
    id: 'player5',
    first_name: 'Jordan',
    last_name: 'Veretout',
    position: 'milieu',
    jersey_number: 27,
    team_id: 'team2',
    created_at: new Date().toISOString(),
    teams: { name: 'Olympique de Marseille' }
  },
  {
    id: 'player6',
    first_name: 'Alexandre',
    last_name: 'Lacazette',
    position: 'attaquant',
    jersey_number: 10,
    team_id: 'team3',
    created_at: new Date().toISOString(),
    teams: { name: 'Olympique Lyonnais' }
  }
];

const AdminPlayers: React.FC<AdminPlayersProps> = ({ teamId }) => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    position: '',
    jersey_number: '',
    team_id: teamId || ''
  });
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, [teamId]);

  // Fonction pour récupérer les équipes depuis le localStorage
  const getStoredTeams = (): Team[] => {
    try {
      const stored = localStorage.getItem(TEAMS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(DEFAULT_TEAMS));
      return DEFAULT_TEAMS;
    } catch (error) {
      console.error('Error reading teams:', error);
      return DEFAULT_TEAMS;
    }
  };

  // Fonction pour récupérer les joueurs depuis le localStorage
  const getStoredPlayers = (teamsList: Team[]): Player[] => {
    try {
      const stored = localStorage.getItem(PLAYERS_STORAGE_KEY);
      if (stored) {
        const parsedPlayers = JSON.parse(stored);
        // Ajouter les relations avec les équipes
        return parsedPlayers.map((player: Player) => ({
          ...player,
          teams: { name: teamsList.find(t => t.id === player.team_id)?.name || 'Équipe inconnue' }
        }));
      }
      
      // Ajouter les relations aux joueurs par défaut
      const playersWithRelations = DEFAULT_PLAYERS.map(player => ({
        ...player,
        teams: { name: teamsList.find(t => t.id === player.team_id)?.name || 'Équipe inconnue' }
      }));
      
      localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(playersWithRelations));
      return playersWithRelations;
    } catch (error) {
      console.error('Error reading players:', error);
      return DEFAULT_PLAYERS;
    }
  };

  // Fonction pour sauvegarder les joueurs
  const savePlayers = (updatedPlayers: Player[]) => {
    try {
      localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(updatedPlayers));
      setPlayers(updatedPlayers);
    } catch (error) {
      console.error('Error saving players:', error);
      throw error;
    }
  };

  const loadData = () => {
    try {
      setLoading(true);
      
      // Simuler un délai de chargement
      setTimeout(() => {
        const loadedTeams = getStoredTeams();
        setTeams(loadedTeams);
        
        const loadedPlayers = getStoredPlayers(loadedTeams);
        
        // Filtrer par équipe si teamId est fourni
        const filteredPlayers = teamId 
          ? loadedPlayers.filter(p => p.team_id === teamId)
          : loadedPlayers;
        
        setPlayers(filteredPlayers);
        setLoading(false);
      }, 500);
      
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données",
        variant: "destructive"
      });
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (!formData.team_id && !teamId) {
        toast({
          title: "Erreur",
          description: "Veuillez sélectionner une équipe",
          variant: "destructive"
        });
        return;
      }

      const teamIdToUse = formData.team_id || teamId || '';

      const playerData: Player = {
        id: editingPlayer?.id || `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        first_name: formData.first_name,
        last_name: formData.last_name,
        position: formData.position || undefined,
        jersey_number: formData.jersey_number ? parseInt(formData.jersey_number) : undefined,
        team_id: teamIdToUse,
        created_at: editingPlayer?.created_at || new Date().toISOString(),
        teams: { name: teams.find(t => t.id === teamIdToUse)?.name || 'Équipe inconnue' }
      };

      let updatedPlayers: Player[];

      if (editingPlayer) {
        // Modification
        updatedPlayers = players.map(p => 
          p.id === editingPlayer.id ? playerData : p
        );
        
        toast({
          title: "Joueur modifié",
          description: "Le joueur a été modifié avec succès",
        });

        // Ajouter un log
        // addAdminLog({
        //   admin_user_id: 'admin_001',
        //   action: 'Modification joueur',
        //   details: { player_id: editingPlayer.id, updates: playerData }
        // });
      } else {
        // Ajout
        updatedPlayers = [playerData, ...players];
        
        toast({
          title: "Joueur ajouté",
          description: "Le joueur a été ajouté avec succès",
        });

        // Ajouter un log
        // addAdminLog({
        //   admin_user_id: 'admin_001',
        //   action: 'Ajout joueur',
        //   details: playerData
        // });
      }

      // Sauvegarder dans le localStorage
      const allPlayers = getStoredPlayers(teams);
      const allPlayersUpdated = editingPlayer
        ? allPlayers.map(p => p.id === editingPlayer.id ? playerData : p)
        : [playerData, ...allPlayers];
      
      localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(allPlayersUpdated));
      
      // Mettre à jour l'état local
      setPlayers(teamId 
        ? updatedPlayers.filter(p => p.team_id === teamId)
        : updatedPlayers
      );

      setDialogOpen(false);
      setEditingPlayer(null);
      setFormData({ first_name: '', last_name: '', position: '', jersey_number: '', team_id: teamId || '' });
      
    } catch (error) {
      console.error('Error saving player:', error);
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder le joueur",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (player: Player) => {
    setEditingPlayer(player);
    setFormData({
      first_name: player.first_name,
      last_name: player.last_name,
      position: player.position || '',
      jersey_number: player.jersey_number?.toString() || '',
      team_id: player.team_id
    });
    setDialogOpen(true);
  };

  const handleDelete = async (playerId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce joueur ?')) return;

    try {
      // Mettre à jour le localStorage
      const allPlayers = getStoredPlayers(teams);
      const updatedAllPlayers = allPlayers.filter(p => p.id !== playerId);
      localStorage.setItem(PLAYERS_STORAGE_KEY, JSON.stringify(updatedAllPlayers));

      // Mettre à jour l'état local
      const updatedPlayers = players.filter(p => p.id !== playerId);
      setPlayers(updatedPlayers);

      toast({
        title: "Joueur supprimé",
        description: "Le joueur a été supprimé avec succès",
      });

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Suppression joueur',
      //   details: { player_id: playerId }
      // });
      
    } catch (error) {
      console.error('Error deleting player:', error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le joueur",
        variant: "destructive"
      });
    }
  };

  const getPositionLabel = (position: string) => {
    const positions: { [key: string]: string } = {
      'gardien': 'Gardien',
      'defenseur': 'Défenseur',
      'milieu': 'Milieu',
      'attaquant': 'Attaquant'
    };
    return positions[position] || position;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Gestion des Joueurs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center p-4">
            <div className="animate-pulse text-muted-foreground">Chargement...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Gestion des Joueurs
          </CardTitle>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => {
                setEditingPlayer(null);
                setFormData({ first_name: '', last_name: '', position: '', jersey_number: '', team_id: teamId || '' });
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Ajouter un joueur
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingPlayer ? 'Modifier le joueur' : 'Ajouter un joueur'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="first_name">Prénom *</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="last_name">Nom *</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    required
                  />
                </div>
                
                {!teamId && (
                  <div>
                    <Label htmlFor="team">Équipe *</Label>
                    <Select 
                      value={formData.team_id} 
                      onValueChange={(value) => setFormData({ ...formData, team_id: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner une équipe" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((team) => (
                          <SelectItem key={team.id} value={team.id}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <Label htmlFor="position">Position</Label>
                  <Select 
                    value={formData.position} 
                    onValueChange={(value) => setFormData({ ...formData, position: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gardien">Gardien</SelectItem>
                      <SelectItem value="defenseur">Défenseur</SelectItem>
                      <SelectItem value="milieu">Milieu</SelectItem>
                      <SelectItem value="attaquant">Attaquant</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="jersey_number">Numéro de maillot</Label>
                  <Input
                    id="jersey_number"
                    type="number"
                    min="1"
                    max="99"
                    value={formData.jersey_number}
                    onChange={(e) => setFormData({ ...formData, jersey_number: e.target.value })}
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Annuler
                  </Button>
                  <Button type="submit">
                    {editingPlayer ? 'Modifier' : 'Ajouter'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {players.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">
            Aucun joueur trouvé
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom complet</TableHead>
                {!teamId && <TableHead>Équipe</TableHead>}
                <TableHead>Position</TableHead>
                <TableHead>Numéro</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {players.map((player) => (
                <TableRow key={player.id}>
                  <TableCell className="font-medium">
                    {player.first_name} {player.last_name}
                  </TableCell>
                  {!teamId && (
                    <TableCell>
                      {teams.find(t => t.id === player.team_id)?.name || 'N/A'}
                    </TableCell>
                  )}
                  <TableCell>
                    {player.position ? getPositionLabel(player.position) : '-'}
                  </TableCell>
                  <TableCell>{player.jersey_number || '-'}</TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(player)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(player.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="mt-4 text-xs text-muted-foreground text-center">
          <p>Total: {players.length} joueur(s) • Stockage local</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminPlayers;