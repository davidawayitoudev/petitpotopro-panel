import React, { useState, useEffect } from 'react';
import { formatTogoLocalDate } from '@/lib/dateUtils';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Upload, Edit, Trash2, Users } from 'lucide-react';
import AdminPlayers from './AdminPlayers';

export const AdminTeams: React.FC = () => {
  const { toast } = useToast();
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTeam, setEditingTeam] = useState<any>(null);
  const [selectedTeamForPlayers, setSelectedTeamForPlayers] = useState<string | null>(null);
  const [newTeam, setNewTeam] = useState({
    name: '',
    coach: '',
    commune: '',
    logo: null as File | null
  });

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/teams');
      const mappedTeams = (data || []).map((team: any) => ({
        ...team,
        logo_url: team.logo 
      }));
      setTeams(mappedTeams);
    } catch (error) {
      console.error('Error loading teams:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les équipes",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const createTeam = async () => {
    try {
      if (!newTeam.name.trim()) {
        toast({
          title: "Erreur",
          description: "Le nom de l'équipe est requis",
          variant: "destructive"
        });
        return;
      }

      await api.post('/teams', {
        name: newTeam.name.trim(),
        coach: newTeam.coach.trim(),
        commune: newTeam.commune.trim()
      });

      toast({ title: "Succès", description: "Équipe créée avec succès" });
      setNewTeam({ name: '', coach: '', commune: '', logo: null });
      await loadTeams();
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Impossible de créer l'équipe",
        variant: "destructive"
      });
    }
  };

  const updateTeam = async (teamId: string, updates: any) => {
    try {
      await api.patch('/teams', {
        id: teamId,
        name: updates.name,
        coach: updates.coach,
        commune: updates.commune
      });

      toast({ title: "Succès", description: "Équipe mise à jour" });
      setEditingTeam(null);
      await loadTeams();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour l'équipe",
        variant: "destructive"
      });
    }
  };

  const deleteTeam = async (teamId: string) => {
    if (!confirm("Supprimer cette équipe ?")) return;
    try {
      await api.delete(`/teams/${teamId}`);
      toast({ title: "Succès", description: "Équipe supprimée" });
      await loadTeams();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer l'équipe",
        variant: "destructive"
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast({ title: "Erreur", description: "Fichier image requis", variant: "destructive" });
        return;
      }
      setNewTeam(prev => ({ ...prev, logo: file }));
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-muted-foreground animate-pulse">Chargement des équipes...</div>;
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="teams" className="space-y-6">
        <TabsList>
          <TabsTrigger value="teams">Équipes</TabsTrigger>
          <TabsTrigger value="players">Joueurs (Global)</TabsTrigger>
        </TabsList>

        <TabsContent value="teams">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Gestion des Équipes
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Nouvelle Équipe
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Créer une Nouvelle Équipe</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Nom de l'équipe</Label>
                        <Input
                          value={newTeam.name}
                          onChange={(e) => setNewTeam(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Ex: Étoile Filante"
                        />
                      </div>
                      <div>
                        <Label>Entraîneur</Label>
                        <Input
                          value={newTeam.coach}
                          onChange={(e) => setNewTeam(prev => ({ ...prev, coach: e.target.value }))}
                          placeholder="Nom de l'entraîneur"
                        />
                      </div>
                      <div>
                        <Label>Commune</Label>
                        <Input
                          value={newTeam.commune}
                          onChange={(e) => setNewTeam(prev => ({ ...prev, commune: e.target.value }))}
                          placeholder="Ex: Lomé 1"
                        />
                      </div>
                      <div>
                        <Label>Logo (Optionnel)</Label>
                        <Input type="file" accept="image/*" onChange={handleFileChange} />
                      </div>
                      <Button onClick={createTeam} className="w-full">Créer l'Équipe</Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead w-12>Logo</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Coach</TableHead>
                    <TableHead>Commune</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teams.map((team) => (
                    <TableRow key={team.id}>
                      <TableCell>
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={team.logo_url} alt={team.name} />
                          <AvatarFallback>{team.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-medium">{team.name}</TableCell>
                      <TableCell>{team.coach || '-'}</TableCell>
                      <TableCell>{team.commune || '-'}</TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setSelectedTeamForPlayers(team.id)}
                            title="Gérer les joueurs"
                          >
                            <Users className="h-3 w-3 mr-1" />
                            Joueurs
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingTeam(team)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteTeam(team.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {teams.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">Aucune équipe créée</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="players">
          <AdminPlayers />
        </TabsContent>
      </Tabs>

      {/* Modal Edition Équipe */}
      {editingTeam && (
        <Dialog open={!!editingTeam} onOpenChange={() => setEditingTeam(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier l'Équipe</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nom</Label>
                <Input
                  value={editingTeam.name}
                  onChange={(e) => setEditingTeam({...editingTeam, name: e.target.value})}
                />
              </div>
              <div>
                <Label>Coach</Label>
                <Input
                  value={editingTeam.coach || ''}
                  onChange={(e) => setEditingTeam({...editingTeam, coach: e.target.value})}
                />
              </div>
              <div>
                <Label>Commune</Label>
                <Input
                  value={editingTeam.commune || ''}
                  onChange={(e) => setEditingTeam({...editingTeam, commune: e.target.value})}
                />
              </div>
              <Button 
                onClick={() => updateTeam(editingTeam.id, editingTeam)} 
                className="w-full"
              >
                Mettre à Jour
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal Gestion Joueurs par Équipe */}
      <Dialog 
        open={!!selectedTeamForPlayers} 
        onOpenChange={(open) => !open && setSelectedTeamForPlayers(null)}
      >
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Effectif de l'équipe</DialogTitle>
          </DialogHeader>
          {selectedTeamForPlayers && (
            <AdminPlayers teamId={selectedTeamForPlayers} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminTeams;