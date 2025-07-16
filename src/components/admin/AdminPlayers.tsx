import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, Users } from 'lucide-react';

interface Player {
  id: string;
  first_name: string;
  last_name: string;
  position?: string;
  jersey_number?: number;
  team_id: string;
  created_at: string;
}

interface Team {
  id: string;
  name: string;
}

interface AdminPlayersProps {
  teamId?: string;
}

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

  const loadData = async () => {
    try {
      // Load teams
      const { data: teamsData } = await supabase
        .from('teams')
        .select('id, name')
        .order('name');
      
      if (teamsData) setTeams(teamsData);

      // Load players
      let query = supabase
        .from('players')
        .select(`
          id,
          first_name,
          last_name,
          position,
          jersey_number,
          team_id,
          created_at,
          teams!inner(name)
        `)
        .order('first_name');

      if (teamId) {
        query = query.eq('team_id', teamId);
      }

      const { data: playersData } = await query;
      
      if (playersData) setPlayers(playersData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const playerData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        position: formData.position || null,
        jersey_number: formData.jersey_number ? parseInt(formData.jersey_number) : null,
        team_id: formData.team_id
      };

      if (editingPlayer) {
        const { error } = await supabase
          .from('players')
          .update(playerData)
          .eq('id', editingPlayer.id);

        if (error) throw error;
        
        toast({
          title: "Joueur modifié",
          description: "Le joueur a été modifié avec succès",
        });
      } else {
        const { error } = await supabase
          .from('players')
          .insert(playerData);

        if (error) throw error;
        
        toast({
          title: "Joueur ajouté",
          description: "Le joueur a été ajouté avec succès",
        });
      }

      setDialogOpen(false);
      setEditingPlayer(null);
      setFormData({ first_name: '', last_name: '', position: '', jersey_number: '', team_id: teamId || '' });
      loadData();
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
      const { error } = await supabase
        .from('players')
        .delete()
        .eq('id', playerId);

      if (error) throw error;

      toast({
        title: "Joueur supprimé",
        description: "Le joueur a été supprimé avec succès",
      });
      
      loadData();
    } catch (error) {
      console.error('Error deleting player:', error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le joueur",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return <div className="flex justify-center p-4">Chargement...</div>;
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
                      {teams.find(t => t.id === player.team_id)?.name}
                    </TableCell>
                  )}
                  <TableCell>{player.position || '-'}</TableCell>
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
      </CardContent>
    </Card>
  );
};

export default AdminPlayers;