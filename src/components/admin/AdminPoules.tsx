import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Edit, Trash2, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const AdminPoules: React.FC = () => {
  const { toast } = useToast();
  const [poules, setPoules] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPoule, setNewPoule] = useState({
    nom: '',
    selectedTeams: [] as string[]
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [pResult, tResult] = await Promise.all([
        api.get('/poules'),
        api.get('/teams')
      ]);
      setPoules(pResult.data || []);
      setTeams(tResult.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({ title: 'Erreur', description: "Impossible de charger les données", variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const createPoule = async () => {
    try {
      if (!newPoule.nom.trim()) {
        toast({ title: 'Erreur', description: "Le nom de la poule est requis", variant: 'destructive' });
        return;
      }
      if (newPoule.selectedTeams.length === 0) {
        toast({ title: 'Erreur', description: "Sélectionnez au moins une équipe", variant: 'destructive' });
        return;
      }

      // On prépare l'objet avec 'name' car c'est ce que ton erreur réclame
      const payload = {
        "name": String(newPoule.nom.trim()), // On force en string
        "nom de la poule": String(newPoule.nom.trim()), // On garde l'autre au cas où
        "equipes": newPoule.selectedTeams 
      };

      console.log("Payload envoyé :", payload);

      const response = await api.post('/poules', payload);

      if (response.status === 201 || response.status === 200) {
        toast({ title: 'Succès', description: 'Poule créée avec succès' });
        setNewPoule({ nom: '', selectedTeams: [] });
        loadData();
      }
    } catch (error: any) {
      console.error('Détails erreur backend:', error.response?.data);
      
      // Extraction du message d'erreur pour l'utilisateur
      const serverMessage = error.response?.data?.message;
      const displayMessage = Array.isArray(serverMessage) ? serverMessage[0] : serverMessage;

      toast({ 
        title: 'Erreur de validation', 
        description: displayMessage || "Vérifiez le champ 'name'", 
        variant: 'destructive' 
      });
    }
  };

  const deletePoule = async (id: string) => {
    if (!confirm("Supprimer cette poule ?")) return;
    try {
      await api.delete(`/poules/${id}`);
      toast({ title: 'Succès', description: 'Poule supprimée' });
      loadData();
    } catch (error) {
      toast({ title: 'Erreur', description: "Impossible de supprimer", variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Gestion des Poules
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Nouvelle Poule
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Configuration de la Poule</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="grid gap-2">
                    <Label htmlFor="pouleName">Nom de la poule (ex: POULE A)</Label>
                    <Input
                      id="pouleName"
                      value={newPoule.nom}
                      onChange={e => setNewPoule(prev => ({ ...prev, nom: e.target.value }))}
                      placeholder="Entrez le nom..."
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label>Sélectionner les équipes ({newPoule.selectedTeams.length})</Label>
                    <div className="grid grid-cols-1 gap-2 max-h-[250px] overflow-y-auto p-2 border rounded-md">
                      {teams.map((team) => {
                        const isSelected = newPoule.selectedTeams.includes(team.id);
                        return (
                          <div 
                            key={team.id}
                            onClick={() => toggleTeam(team.id)}
                            className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                              isSelected ? 'bg-primary/10 border border-primary' : 'bg-secondary/50 border border-transparent hover:bg-secondary'
                            }`}
                          >
                            <span className="text-sm font-medium">{team.name}</span>
                            {isSelected && <Check className="h-4 w-4 text-primary" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <Button onClick={createPoule} className="w-full">
                    Enregistrer la Poule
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
                <TableHead>Nom de la Poule</TableHead>
                <TableHead>Nombre d'équipes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {poules.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-bold">{p['nom de la poule'] || p.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {Array.isArray(p.equipes) ? p.equipes.length : 0} équipes
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end space-x-2">
                      <Button size="icon" variant="destructive" onClick={() => deletePoule(p.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};