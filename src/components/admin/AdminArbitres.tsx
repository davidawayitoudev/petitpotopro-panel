import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Plus, Upload, Edit, Trash2 } from 'lucide-react';

export const AdminArbitres: React.FC = () => {
  const { toast } = useToast();
  const [arbitres, setArbitres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [newArbitre, setNewArbitre] = useState({
    nom: '',
    phone: '',
    role: 'principal',
    avatar: null as File | null
  });

  useEffect(() => {
    loadArbitres();
  }, []);

  const loadArbitres = async () => {
    try {
      setLoading(true);
      const result = await api.get('/arbitres');
      // On accepte 200 (OK)
      if (result.status !== 200) throw new Error('Failed to fetch arbitres');
      setArbitres(result.data || []);
    } catch (error) {
      console.error('Error loading arbitres:', error);
      toast({ title: 'Erreur', description: "Impossible de charger les arbitres", variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

 const createArbitre = async () => {
    try {
      if (!newArbitre.nom.trim() || !newArbitre.phone.trim() || !newArbitre.avatar) {
        toast({ title: 'Champs manquants', description: "Veuillez remplir tous les champs", variant: 'destructive' });
        return;
      }

      const form = new FormData();
      
      // On envoie les deux variantes pour être sûr que le backend trouve son bonheur
      // La fonction String() force le type pour éviter l'erreur "must be a string"
      const nomString = String(newArbitre.nom.trim());
      
      form.append('nom de la Arbitre', nomString); 
      form.append('name', nomString); // Au cas où le backend attend 'name' finalement
      
      form.append('phone', String(newArbitre.phone.trim()));
      form.append('role', String(newArbitre.role));
      form.append('avatar', newArbitre.avatar); // Le fichier reste un objet File

      console.log("Envoi du nom:", nomString);

      const response = await api.post('/arbitres', form, {
        headers: { 
          'Content-Type': 'multipart/form-data' 
        }
      });

      if (response.status === 201 || response.status === 200) {
        toast({ title: 'Succès', description: 'Arbitre créé !' });
        setNewArbitre({ nom: '', phone: '', role: 'principal', avatar: null });
        loadArbitres();
      }
    } catch (error: any) {
      // Regarde bien ce log dans ta console F12
      console.error('Détails de l\'erreur backend:', error.response?.data);
      
      const messageErreur = error.response?.data?.message || "Erreur de validation";
      toast({ 
        title: 'Erreur Backend', 
        description: Array.isArray(messageErreur) ? messageErreur.join(', ') : messageErreur, 
        variant: 'destructive' 
      });
    }
  };

  const deleteArbitre = async (id: string) => {
    if (!confirm("Voulez-vous vraiment supprimer cet arbitre ?")) return;
    try {
      await api.delete(`/arbitres/${id}`);
      toast({ title: 'Succès', description: 'Arbitre supprimé' });
      loadArbitres();
    } catch (error) {
      console.error('Error deleting arbitre:', error);
      toast({ title: 'Erreur', description: "Impossible de supprimer" , variant: 'destructive'});
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'Erreur', description: 'Image trop volumineuse (max 5MB)', variant: 'destructive' });
      return;
    }
    setNewArbitre(prev => ({ ...prev, avatar: file }));
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des arbitres en cours...</div>;
  }

  return (
    <div className="space-y-6 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Gestion des Arbitres
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvel Arbitre
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Créer un nouvel Arbitre</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="grid gap-2">
                    <Label htmlFor="nom">Nom complet (AKAKPO Bertin)</Label>
                    <Input
                      id="nom"
                      value={newArbitre.nom}
                      onChange={e => setNewArbitre(prev => ({ ...prev, nom: e.target.value }))}
                      placeholder="Nom de l'arbitre"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="phone">Téléphone</Label>
                    <Input
                      id="phone"
                      value={newArbitre.phone}
                      onChange={e => setNewArbitre(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="+228 90 00 00 00"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="role">Rôle</Label>
                    <Input
                      id="role"
                      value={newArbitre.role}
                      onChange={e => setNewArbitre(prev => ({ ...prev, role: e.target.value }))}
                      placeholder="principal, assistant, etc."
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Photo / Avatar</Label>
                    <div className="flex items-center space-x-2">
                      <Input type="file" accept="image/*" onChange={handleAvatarChange} />
                      <Upload className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                  <Button onClick={createArbitre} className="w-full mt-4">
                    Enregistrer l'arbitre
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
                <TableHead w-12>Avatar</TableHead>
                <TableHead>Nom</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {arbitres.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    Aucun arbitre trouvé.
                  </TableCell>
                </TableRow>
              ) : (
                arbitres.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <Avatar>
                        <AvatarImage src={a.avatar} alt={a['nom de la Arbitre']} />
                        <AvatarFallback>{(a['nom de la Arbitre'] || 'A').charAt(0)}</AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium">
                      {a['nom de la Arbitre'] || a.nom || "Sans nom"}
                    </TableCell>
                    <TableCell>{a.phone || '-'}</TableCell>
                    <TableCell className="capitalize">{a.role || 'principal'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button size="icon" variant="outline" onClick={() => setEditing(a)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="destructive" onClick={() => deleteArbitre(a.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};