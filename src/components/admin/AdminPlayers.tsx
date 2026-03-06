import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, Users, CheckCircle2, XCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface Player {
  id: string;
  firstname: string;
  lastname: string;
  phone: string;
  team: string; // ID de l'équipe
  avatar?: string;
  isActivated?: boolean;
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
  const [editingPlayer, setEditingPlayer] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    phone: '',
    country: 'Togo',
    team: teamId || ''
  });

  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, [teamId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [teamsRes, playersRes] = await Promise.all([
        api.get('/teams'),
        api.get('/players')
      ]);

      if (teamsRes.data) setTeams(teamsRes.data);
      
      // On récupère les données brutes
      const rawPlayers = playersRes.data || [];
      
      // Filtrage si on est dans une équipe spécifique
      let filtered = rawPlayers;
      if (teamId) {
        filtered = rawPlayers.filter((p: any) => p.team === teamId);
      }
      
      setPlayers(filtered);
    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const form = new FormData();
      form.append('firstname', formData.firstname);
      form.append('lastname', formData.lastname);
      form.append('phone', formData.phone);
      form.append('team', formData.team);
      form.append('country', formData.country);

      if (selectedFile) form.append('avatar', selectedFile);

      if (editingPlayer) {
        form.append('id', editingPlayer.id);
        await api.patch('/players', form);
        toast({ title: "Succès", description: "Joueur mis à jour" });
      } else {
        if (!selectedFile) {
          toast({ title: "Erreur", description: "L'avatar est obligatoire", variant: "destructive" });
          return;
        }
        await api.post('/players', form);
        toast({ title: "Succès", description: "Joueur créé avec succès" });
      }

      setDialogOpen(false);
      resetForm();
      loadData();
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.response?.data?.message || "Une erreur est survenue",
        variant: "destructive"
      });
    }
  };

  const resetForm = () => {
    setEditingPlayer(null);
    setSelectedFile(null);
    setFormData({
      firstname: '',
      lastname: '',
      phone: '',
      country: 'Togo',
      team: teamId || ''
    });
  };

  const getTeamName = (id: string) => {
    return teams.find(t => t.id === id)?.name || "Sans équipe";
  };

  if (loading) return <div className="p-10 text-center text-muted-foreground animate-pulse">Chargement de l'effectif...</div>;

  return (
    <Card className="border-none shadow-none">
      <CardHeader className="flex flex-row items-center justify-between px-0">
        <CardTitle className="text-xl font-bold flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" /> 
          {teamId ? `Joueurs de l'équipe` : "Tous les Joueurs"}
        </CardTitle>
        <Dialog open={dialogOpen} onOpenChange={(open) => { if(!open) resetForm(); setDialogOpen(open); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-primary">
              <Plus className="h-4 w-4 mr-1" /> Ajouter
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{editingPlayer ? 'Modifier le joueur' : 'Nouveau Joueur'}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Prénom</Label>
                  <Input value={formData.firstname} onChange={e => setFormData({...formData, firstname: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Nom</Label>
                  <Input value={formData.lastname} onChange={e => setFormData({...formData, lastname: e.target.value})} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Numéro de téléphone</Label>
                <Input type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required />
              </div>
              {!teamId && (
                <div className="space-y-2">
                  <Label>Équipe</Label>
                  <Select value={formData.team} onValueChange={val => setFormData({...formData, team: val})}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                    <SelectContent>
                      {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="space-y-2">
                <Label>Photo (Avatar)</Label>
                <Input type="file" accept="image/*" onChange={e => setSelectedFile(e.target.files?.[0] || null)} required={!editingPlayer} />
              </div>
              <Button type="submit" className="w-full mt-4">Confirmer</Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      
      <CardContent className="px-0">
        <div className="rounded-md border">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Joueur</TableHead>
                <TableHead>Équipe</TableHead>
                <TableHead>Numéro</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {players.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    Aucun joueur trouvé dans la base de données.
                  </TableCell>
                </TableRow>
              ) : (
                players.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9 border">
                          <AvatarImage src={p.avatar} />
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            {p.firstname[0]}{p.lastname[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="capitalize">{p.firstname} {p.lastname}</span>
                          <span className="text-[10px] text-muted-foreground">{p.id.slice(0,8)}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {getTeamName(p.team)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.phone}
                    </TableCell>
                    <TableCell>
                      {p.isActivated !== false ? (
                        <div className="flex items-center gap-1 text-green-600 text-xs">
                          <CheckCircle2 className="h-3 w-3" /> Actif
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-red-500 text-xs">
                          <XCircle className="h-3 w-3" /> Inactif
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                          setEditingPlayer(p);
                          setFormData({
                            firstname: p.firstname,
                            lastname: p.lastname,
                            phone: p.phone,
                            country: 'Togo',
                            team: p.team
                          });
                          setDialogOpen(true);
                        }}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={async () => {
                          if(confirm("Supprimer ce joueur ?")) {
                            await api.delete(`/players/${p.id}`);
                            loadData();
                          }
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminPlayers;