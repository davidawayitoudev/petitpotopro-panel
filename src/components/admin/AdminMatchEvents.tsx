import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Goal, Clock, AlertTriangle } from 'lucide-react';

// Interfaces alignées sur ton API
interface Player {
  id: string;
  firstname: string; // Changé de first_name à firstname
  lastname: string;  // Changé de last_name à lastname
  team: string;      // Changé de team_id à team
}

interface AdminMatchEventsProps {
  matchId: string;
  homeTeamId: string;
  awayTeamId: string;
  onEventAdded?: () => void;
}

const AdminMatchEvents: React.FC<AdminMatchEventsProps> = ({
  matchId,
  homeTeamId,
  awayTeamId,
  onEventAdded
}) => {
  const [events, setEvents] = useState<any[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    type: '',
    team: '',
    player: '',
    minute: ''
  });
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, [matchId]);

  const loadData = async () => {
    try {
      setLoading(true);
      // 1. Charger le match
      const matchRes = await api.get(`/matchs/${matchId}`);
      setEvents(matchRes.data.events || []);

      // 2. Charger les joueurs des deux équipes
      // On utilise le endpoint général et on filtre pour être plus sûr
      const playersRes = await api.get(`/players`);
      const allPlayers = playersRes.data || [];
      
      const filteredPlayers = allPlayers.filter((p: any) => 
        p.team === homeTeamId || p.team === awayTeamId
      );

      setPlayers(filteredPlayers);

    } catch (error) {
      console.error('Erreur chargement événements:', error);
      toast({
        title: "Erreur",
        description: "Impossible de récupérer les données du match",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Préparation de l'événement au format attendu par ton JSON
      const newEvent = {
        type: formData.type,
        team: formData.team,
        player: formData.player || null,
        minute: formData.minute ? parseInt(formData.minute) : 0,
        id: crypto.randomUUID() // Générer un ID si le backend ne le fait pas auto
      };

      // Récupérer le match complet pour ne rien écraser
      const matchRes = await api.get(`/matchs/${matchId}`);
      const currentMatch = matchRes.data;
      
      // On ajoute l'événement au tableau existant
      const updatedEvents = [...(currentMatch.events || []), newEvent];

      // Mise à jour du match par PATCH
      await api.patch(`/matchs/${matchId}`, { 
        ...currentMatch, // On renvoie tout l'objet pour éviter l'erreur 400
        events: updatedEvents 
      });

      toast({ title: "Succès", description: "Événement enregistré" });
      setDialogOpen(false);
      setFormData({ type: '', team: '', player: '', minute: '' });
      loadData();
      onEventAdded?.();
    } catch (error: any) {
      console.error('Erreur ajout:', error.response?.data);
      toast({
        title: "Erreur d'ajout",
        description: "Le serveur a refusé la mise à jour du match",
        variant: "destructive"
      });
    }
  };

  // Helper pour trouver le nom du joueur dans la liste chargée
  const getPlayerName = (playerId: string) => {
    const p = players.find(player => player.id === playerId);
    return p ? `${p.firstname} ${p.lastname}` : "Joueur inconnu";
  };

  if (loading) return <div className="p-4 text-center">Chargement des événements...</div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Clock className="h-5 w-5" /> Chronologie du match
        </CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Événement</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nouvel événement</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Type</Label>
                <Select onValueChange={(v) => setFormData({...formData, type: v})} required>
                  <SelectTrigger><SelectValue placeholder="Type d'action" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="goal">⚽ But</SelectItem>
                    <SelectItem value="card">🟨 Carton</SelectItem>
                    <SelectItem value="substitution">🔄 Remplacement</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Équipe</Label>
                <Select onValueChange={(v) => setFormData({...formData, team: v, player: ''})} required>
                  <SelectTrigger><SelectValue placeholder="Choisir l'équipe" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={homeTeamId}>Domicile</SelectItem>
                    <SelectItem value={awayTeamId}>Extérieur</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.team && (
                <div>
                  <Label>Joueur</Label>
                  <Select onValueChange={(v) => setFormData({...formData, player: v})}>
                    <SelectTrigger><SelectValue placeholder="Choisir le joueur" /></SelectTrigger>
                    <SelectContent>
                      {players.filter(p => p.team === formData.team).map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.firstname} {p.lastname}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label>Minute</Label>
                <Input type="number" placeholder="Ex: 12" onChange={e => setFormData({...formData, minute: e.target.value})} />
              </div>

              <Button type="submit" className="w-full">Enregistrer</Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {events.length === 0 ? (
            <p className="text-sm text-center text-muted-foreground py-4">Aucun fait de jeu</p>
          ) : (
            events.map((ev, idx) => (
              <div key={idx} className="flex items-center justify-between p-2 border-b last:border-0">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-sm w-8">{ev.minute}'</span>
                  {ev.type === 'goal' && <Goal className="h-4 w-4 text-green-600" />}
                  {ev.type === 'card' && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{getPlayerName(ev.player)}</span>
                    <span className="text-[10px] uppercase text-muted-foreground">
                       {ev.type}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminMatchEvents;