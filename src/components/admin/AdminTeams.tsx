import React, { useState, useEffect } from 'react';
import { formatTogoLocalDate } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';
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
  const [newTeam, setNewTeam] = useState({
    name: '',
    logo: null as File | null
  });

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('teams')
        .select('*')
        .order('name');

      if (error) throw error;
      setTeams(data || []);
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

      let logoUrl = null;
      
      if (newTeam.logo) {
        const fileName = `${Date.now()}-${newTeam.logo.name}`;
        const { error: uploadError } = await supabase.storage
          .from('team-logos')
          .upload(fileName, newTeam.logo);
        
        if (uploadError) throw uploadError;
        
        const { data: urlData } = supabase.storage
          .from('team-logos')
          .getPublicUrl(fileName);
        
        logoUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('teams').insert([{
        name: newTeam.name.trim(),
        logo_url: logoUrl
      }]);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Créé une nouvelle équipe',
        details_json: { name: newTeam.name }
      });

      toast({ title: "Succès", description: "Équipe créée avec succès" });
      setNewTeam({ name: '', logo: null });
      await loadTeams();
    } catch (error) {
      console.error('Error creating team:', error);
      if (error.message?.includes('duplicate')) {
        toast({
          title: "Erreur",
          description: "Une équipe avec ce nom existe déjà",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Erreur",
          description: "Impossible de créer l'équipe",
          variant: "destructive"
        });
      }
    }
  };

  const updateTeam = async (teamId: string, updates: any) => {
    try {
      const { error } = await supabase
        .from('teams')
        .update(updates)
        .eq('id', teamId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Mis à jour une équipe',
        details_json: { team_id: teamId, updates }
      });

      toast({ title: "Succès", description: "Équipe mise à jour" });
      setEditingTeam(null);
      await loadTeams();
    } catch (error) {
      console.error('Error updating team:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour l'équipe",
        variant: "destructive"
      });
    }
  };

  const deleteTeam = async (teamId: string) => {
    try {
      // Check if team is used in any matches
      const { data: matches, error: matchError } = await supabase
        .from('matches')
        .select('id')
        .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
        .limit(1);

      if (matchError) throw matchError;

      if (matches && matches.length > 0) {
        toast({
          title: "Erreur",
          description: "Impossible de supprimer une équipe utilisée dans des matchs",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Supprimé une équipe',
        details_json: { team_id: teamId }
      });

      toast({ title: "Succès", description: "Équipe supprimée" });
      await loadTeams();
    } catch (error) {
      console.error('Error deleting team:', error);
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
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Erreur",
          description: "Veuillez sélectionner un fichier image",
          variant: "destructive"
        });
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Erreur",
          description: "Le fichier doit faire moins de 5MB",
          variant: "destructive"
        });
        return;
      }
      
      setNewTeam(prev => ({ ...prev, logo: file }));
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des équipes...</div>;
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="teams" className="space-y-6">
        <TabsList>
          <TabsTrigger value="teams">Équipes</TabsTrigger>
          <TabsTrigger value="players">Joueurs</TabsTrigger>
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
                          placeholder="Nom de l'équipe"
                        />
                      </div>
                      <div>
                        <Label>Logo de l'équipe</Label>
                        <div className="flex items-center space-x-4">
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="flex-1"
                          />
                          <Upload className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Format: PNG, JPG, JPEG. Taille max: 5MB
                        </p>
                      </div>
                      {newTeam.logo && (
                        <div>
                          <p className="text-sm text-muted-foreground">
                            Fichier sélectionné: {newTeam.logo.name}
                          </p>
                        </div>
                      )}
                      <Button onClick={createTeam} className="w-full">
                        Créer l'Équipe
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Logo</TableHead>
                    <TableHead>Nom</TableHead>
                    <TableHead>Date de Création</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teams.map((team) => (
                    <TableRow key={team.id}>
                      <TableCell>
                        <Avatar>
                          <AvatarImage src={team.logo_url} alt={team.name} />
                          <AvatarFallback>
                            {team.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      </TableCell>
                      <TableCell className="font-medium">{team.name}</TableCell>
                      <TableCell>
                        {formatTogoLocalDate(team.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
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
                <div className="text-center py-8 text-muted-foreground">
                  Aucune équipe créée
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="players">
          <AdminPlayers />
        </TabsContent>
      </Tabs>

      {/* Edit Team Dialog */}
      {editingTeam && (
        <Dialog open={!!editingTeam} onOpenChange={() => setEditingTeam(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier l'Équipe</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nom de l'équipe</Label>
                <Input
                  value={editingTeam.name}
                  onChange={(e) => setEditingTeam(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <Button 
                onClick={() => updateTeam(editingTeam.id, { name: editingTeam.name })}
                className="w-full"
              >
                Mettre à Jour
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};