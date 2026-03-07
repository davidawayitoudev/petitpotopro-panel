import React, { useState, useEffect } from 'react';
import { formatTogoLocalDate } from '@/lib/dateUtils';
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

// Types
interface Team {
  id: string;
  name: string;
  logo_url: string | null;
  created_at: string;
}

interface Match {
  id: string;
  home_team_id: string;
  away_team_id: string;
}

// Données mockées
const MOCK_TEAMS: Team[] = [
  {
    id: 'team-1',
    name: 'Étoile Filante',
    logo_url: null,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString()
  },
  {
    id: 'team-2',
    name: 'ASKO',
    logo_url: null,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString()
  },
  {
    id: 'team-3',
    name: 'ASC Kara',
    logo_url: null,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString()
  },
  {
    id: 'team-4',
    name: 'Dynamic Togolais',
    logo_url: null,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString()
  },
  {
    id: 'team-5',
    name: 'Gomido',
    logo_url: null,
    created_at: new Date(Date.now() - 10 * 86400000).toISOString()
  }
];

const MOCK_MATCHES: Match[] = [
  { id: 'match-1', home_team_id: 'team-1', away_team_id: 'team-2' },
  { id: 'match-2', home_team_id: 'team-3', away_team_id: 'team-4' },
  { id: 'match-3', home_team_id: 'team-1', away_team_id: 'team-3' }
];

export const AdminTeams: React.FC = () => {
  const { toast } = useToast();
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [newTeam, setNewTeam] = useState({
    name: '',
    logo: null as File | null
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      
      // Simulation de chargement
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setTeams(MOCK_TEAMS);
      setMatches(MOCK_MATCHES);
      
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

      // Vérifier si le nom existe déjà
      const nameExists = teams.some(team => 
        team.name.toLowerCase() === newTeam.name.trim().toLowerCase()
      );

      if (nameExists) {
        toast({
          title: "Erreur",
          description: "Une équipe avec ce nom existe déjà",
          variant: "destructive"
        });
        return;
      }

      let logoUrl = null;
      
      // Simulation d'upload de logo
      if (newTeam.logo) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        // Créer une URL temporaire pour le preview
        logoUrl = URL.createObjectURL(newTeam.logo);
      }

      // Création de la nouvelle équipe
      const newTeamData: Team = {
        id: `team-${Date.now()}`,
        name: newTeam.name.trim(),
        logo_url: logoUrl,
        created_at: new Date().toISOString()
      };

      // Simulation de log admin
      console.log('Admin action logged:', {
        action_text: 'Créé une nouvelle équipe',
        details_json: { name: newTeam.name }
      });

      setTeams(prev => [...prev, newTeamData]);
      
      toast({ title: "Succès", description: "Équipe créée avec succès" });
      setNewTeam({ name: '', logo: null });
      setLogoPreview(null);
      
    } catch (error) {
      console.error('Error creating team:', error);
      toast({
        title: "Erreur",
        description: "Impossible de créer l'équipe",
        variant: "destructive"
      });
    }
  };

  const updateTeam = async (teamId: string, updates: Partial<Team>) => {
    try {
      // Simulation de mise à jour
      await new Promise(resolve => setTimeout(resolve, 500));

      setTeams(prev => prev.map(team => 
        team.id === teamId ? { ...team, ...updates } : team
      ));

      // Simulation de log admin
      console.log('Admin action logged:', {
        action_text: 'Mis à jour une équipe',
        details_json: { team_id: teamId, updates }
      });

      toast({ title: "Succès", description: "Équipe mise à jour" });
      setEditingTeam(null);
      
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
      // Vérifier si l'équipe est utilisée dans des matchs
      const teamInMatches = matches.some(match => 
        match.home_team_id === teamId || match.away_team_id === teamId
      );

      if (teamInMatches) {
        toast({
          title: "Erreur",
          description: "Impossible de supprimer une équipe utilisée dans des matchs",
          variant: "destructive"
        });
        return;
      }

      // Simulation de suppression
      await new Promise(resolve => setTimeout(resolve, 500));

      setTeams(prev => prev.filter(team => team.id !== teamId));

      // Simulation de log admin
      console.log('Admin action logged:', {
        action_text: 'Supprimé une équipe',
        details_json: { team_id: teamId }
      });

      toast({ title: "Succès", description: "Équipe supprimée" });
      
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
      
      // Créer un aperçu
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-2">Chargement des équipes...</p>
      </div>
    );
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
                      {logoPreview && (
                        <div className="flex items-center space-x-2">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={logoPreview} alt={newTeam.name} />
                            <AvatarFallback>{newTeam.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <p className="text-sm text-muted-foreground">
                            Aperçu du logo
                          </p>
                        </div>
                      )}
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
                          <AvatarImage src={team.logo_url || undefined} alt={team.name} />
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
                  onChange={(e) => setEditingTeam(prev => 
                    prev ? { ...prev, name: e.target.value } : null
                  )}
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