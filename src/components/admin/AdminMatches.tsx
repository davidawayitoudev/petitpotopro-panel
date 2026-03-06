import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import AdminMatchEvents from './AdminMatchEvents';
import { Plus, Edit, Target, Trash2, Check, RefreshCcw } from 'lucide-react';

interface AdminMatchesProps {
  onStatsUpdate: () => void;
}

export const AdminMatches: React.FC<AdminMatchesProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [matches, setMatches] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [arbitresList, setArbitresList] = useState<any[]>([]);
  const [pouleList, setPouleList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArbitres, setSelectedArbitres] = useState<string[]>([]);
  const [selectedMatchForEvents, setSelectedMatchForEvents] = useState<any>(null);
  const [filter, setFilter] = useState({ status: 'all' });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<any>(null);

  const [newMatch, setNewMatch] = useState({
    lieu: 'Stade Municipal',
    type: 'PHASE DE POULE',
    home_team_id: '',
    away_team_id: '',
    start_time: '',
    status: 'A_VENIR',
    journee: 1,
    odds_home: 1.0,
    odds_draw: 1.0,
    odds_away: 1.0,
    home_score: 0,
    away_score: 0,
    poule: '',
    events: '', 
    isProlongation: false,
    teamQualify: ''
  });

  const filteredMatches = matches.filter(match => {
    if (filter.status !== 'all' && match.etat !== filter.status) return false;
    return true;
  });

  useEffect(() => { loadInitialData(); }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [matchesResult, teamsResult, arbitresResult, poulesResult] = await Promise.all([
        api.get('/matchs'), api.get('/teams'), api.get('/arbitres'), api.get('/poules')
      ]);
      setMatches(matchesResult.data || []);
      setTeams(teamsResult.data || []);
      setArbitresList(arbitresResult.data || []);
      setPouleList(poulesResult.data || []);
    } catch (error: any) {
      toast({ title: "Erreur", description: "Impossible de charger les données", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const toggleArbitre = (id: string) => {
    setSelectedArbitres(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  };

  const createMatch = async () => {
    try {
      if (!newMatch.home_team_id || !newMatch.away_team_id || !newMatch.start_time) {
        toast({ title: "Erreur", description: "Veuillez remplir tous les champs obligatoires", variant: "destructive" });
        return;
      }

      const startDate = new Date(newMatch.start_time);
      if (isNaN(startDate.getTime())) {
        toast({ title: "Erreur", description: "Date invalide", variant: "destructive" });
        return;
      }

      let eventsParsed = [];
      if (newMatch.events) {
        try {
          eventsParsed = JSON.parse(newMatch.events);
        } catch {
          toast({ title: "Erreur", description: "Événements JSON invalide", variant: "destructive" });
          return;
        }
      }

      // Payload ultra-sécurisé
      const base = {
        lieu: newMatch.lieu,
        type: newMatch.type,
        etat: newMatch.status,
        journee: Number(newMatch.journee),
        date: startDate.toISOString(),
        arbitres: Array.isArray(selectedArbitres) 
          ? selectedArbitres
              .map((a: any) => typeof a === 'object' ? a?.id : String(a))
              .filter(Boolean)
          : [],
        home: newMatch.home_team_id,
        away: newMatch.away_team_id,
        poule: newMatch.poule || null,
        scores: { home: Number(newMatch.home_score), away: Number(newMatch.away_score) },
        odds: { V1: Number(newMatch.odds_home), X: Number(newMatch.odds_draw), V2: Number(newMatch.odds_away) },
        events: eventsParsed,
        isProlongation: Boolean(newMatch.isProlongation),
        teamQualify: newMatch.teamQualify === 'none' ? null : newMatch.teamQualify || null
      };

      if (editingMatch) {
        const updatePayload = {
          ...base,
          id: editingMatch.id // L'ID va DANS le payload pour la route PATCH /matchs
        };
        console.log('Envoi de la mise à jour :', updatePayload);
        const response = await api.patch('/matchs', updatePayload); 
        console.log('Update response:', response);
        toast({ title: "Succès", description: "Match mis à jour avec succès" });
      } else {
        await api.post('/matchs', base);
        toast({ title: "Succès", description: "Match créé" });
      }
      
      setIsDialogOpen(false);
      setEditingMatch(null);
      await loadInitialData();
      onStatsUpdate();
    } catch (error: any) { 
      console.error('Erreur API :', error.response?.data || error.message);
      const errorMessage = error.response?.data?.message || "Une erreur est survenue.";
      toast({ 
        title: "Erreur", 
        description: Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage,
        variant: "destructive" 
      }); 
    }
  };

  const deleteMatch = async (matchId: string) => {
    if (!confirm("Supprimer ce match ?")) return;
    try {
      await api.delete(`/matchs/${matchId}`);
      loadInitialData();
    } catch (error) { toast({ title: "Erreur", variant: "destructive" }); }
  };

  if (loading) return <div className="p-10 text-center flex justify-center items-center gap-2"><RefreshCcw className="animate-spin" /> Chargement...</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span>Gestion des Matchs</span>
              <Select value={filter.status} onValueChange={v => setFilter({ status: v })}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="A_VENIR">À venir</SelectItem>
                  <SelectItem value="EN_COURS">En direct</SelectItem>
                  <SelectItem value="TERMINER">Terminé</SelectItem> {/* CORRECTION ICI */}
                </SelectContent>
              </Select>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) { setEditingMatch(null); setSelectedArbitres([]); } }}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingMatch(null);
                  setNewMatch({
                    lieu: 'Stade Municipal', type: 'PHASE DE POULE', home_team_id: '', away_team_id: '',
                    start_time: '', status: 'A_VENIR', journee: 1, odds_home: 1.0, odds_draw: 1.0,
                    odds_away: 1.0, home_score: 0, away_score: 0, poule: '', events: '',
                    isProlongation: false, teamQualify: ''
                  });
                  setSelectedArbitres([]);
                }}>
                  <Plus className="h-4 w-4 mr-2" /> Nouveau Match
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{editingMatch ? 'Modifier le Match' : 'Créer un Match'}</DialogTitle></DialogHeader>
                <div className="grid grid-cols-2 gap-4 p-1">
                  <div><Label>Équipe Domicile</Label>
                    <Select value={newMatch.home_team_id} onValueChange={(v) => setNewMatch(p => ({...p, home_team_id: v}))}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                      <SelectContent>{teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Équipe Extérieur</Label>
                    <Select value={newMatch.away_team_id} onValueChange={(v) => setNewMatch(p => ({...p, away_team_id: v}))}>
                      <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                      <SelectContent>{teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label>État</Label>
                    <Select value={newMatch.status} onValueChange={(v) => setNewMatch(p => ({...p, status: v}))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A_VENIR">À venir</SelectItem>
                        <SelectItem value="EN_COURS">En direct</SelectItem>
                        <SelectItem value="TERMINER">Terminé</SelectItem> {/* CORRECTION ICI */}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2"><Label>Arbitres</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2 border rounded-md p-2 max-h-32 overflow-y-auto">
                      {arbitresList.map(a => (
                        <div key={a.id} onClick={() => toggleArbitre(a.id)} className={`flex items-center justify-between p-2 rounded cursor-pointer border text-xs ${selectedArbitres.includes(a.id) ? 'bg-primary/10 border-primary' : ''}`}>
                          {a.name || a.nom} {selectedArbitres.includes(a.id) && <Check className="h-3 w-3" />}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div><Label>Lieu</Label><Input value={newMatch.lieu} onChange={e => setNewMatch(p => ({...p, lieu: e.target.value}))} /></div>
                  <div><Label>Date</Label><Input type="datetime-local" value={newMatch.start_time} onChange={e => setNewMatch(p => ({...p, start_time: e.target.value}))} /></div>
                  <div><Label>Journée</Label><Input type="number" value={newMatch.journee} onChange={e => setNewMatch(p => ({...p, journee: e.target.value === '' ? 1 : parseInt(e.target.value) || 1}))} /></div>
                  <div><Label>Poule</Label>
                    <Select value={newMatch.poule} onValueChange={(v) => setNewMatch(p => ({...p, poule: v}))}>
                      <SelectTrigger><SelectValue placeholder="Optionnel" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucune</SelectItem>
                        {pouleList.map(p => <SelectItem key={p.id} value={p.id}>{p.name || p.nom}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label>Score Dom</Label><Input type="number" value={newMatch.home_score} onChange={e => setNewMatch(p => ({...p, home_score: e.target.value === '' ? 0 : parseInt(e.target.value) || 0}))} /></div>
                  <div><Label>Score Ext</Label><Input type="number" value={newMatch.away_score} onChange={e => setNewMatch(p => ({...p, away_score: e.target.value === '' ? 0 : parseInt(e.target.value) || 0}))} /></div>
                  
                  <div className="col-span-2 border-t pt-4 grid grid-cols-3 gap-2">
                    <div><Label>Cote V1</Label><Input type="number" step="0.01" value={newMatch.odds_home} onChange={e => setNewMatch(p => ({...p, odds_home: e.target.value === '' ? 1.0 : parseFloat(e.target.value) || 1.0}))} /></div>
                    <div><Label>Cote Nul</Label><Input type="number" step="0.01" value={newMatch.odds_draw} onChange={e => setNewMatch(p => ({...p, odds_draw: e.target.value === '' ? 1.0 : parseFloat(e.target.value) || 1.0}))} /></div>
                    <div><Label>Cote V2</Label><Input type="number" step="0.01" value={newMatch.odds_away} onChange={e => setNewMatch(p => ({...p, odds_away: e.target.value === '' ? 1.0 : parseFloat(e.target.value) || 1.0}))} /></div>
                  </div>
                  <div className="col-span-2">
                    <Label>Événements (JSON)</Label>
                    <Input value={newMatch.events} onChange={e => setNewMatch(p => ({...p, events: e.target.value}))} placeholder='[]' />
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox id="prolong" checked={newMatch.isProlongation} onCheckedChange={(checked) => setNewMatch(p => ({...p, isProlongation: !!checked}))} />
                    <Label htmlFor="prolong">Prolongation ?</Label>
                  </div>
                  <div>
                    <Label>Équipe qualifiée</Label>
                    <Select value={newMatch.teamQualify} onValueChange={v => setNewMatch(p => ({...p, teamQualify: v}))}>
                      <SelectTrigger><SelectValue placeholder="Aucune" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucune</SelectItem>
                        {teams.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button onClick={createMatch} className="w-full mt-4">{editingMatch ? 'Enregistrer les modifications' : 'Créer'}</Button>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Match</TableHead><TableHead>Statut</TableHead><TableHead>Score</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {filteredMatches.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">{m.home?.name} vs {m.away?.name}</TableCell>
                  <TableCell><Badge>{m.etat}</Badge></TableCell>
                  <TableCell><Badge>{m.scores?.home} - {m.scores?.away}</Badge></TableCell>
                  <TableCell className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => {
                          setEditingMatch(m);
                          
                          const homeId = typeof m.home === 'string' ? m.home : m.home?.id || '';
                          const awayId = typeof m.away === 'string' ? m.away : m.away?.id || '';
                          const pouleId = typeof m.poule === 'string' ? m.poule : m.poule?.id || '';
                          
                          const arbitresIds = m.arbitres?.map((a: any) => typeof a === 'string' ? a : a.id).filter(Boolean) || [];

                          setNewMatch({
                            lieu: m.lieu || '',
                            type: m.type || '',
                            home_team_id: homeId,
                            away_team_id: awayId,
                            start_time: m.date ? new Date(m.date).toISOString().slice(0,16) : '',
                            status: m.etat || 'A_VENIR',
                            journee: m.journee || 1,
                            odds_home: Number(m.odds?.V1) || 1.0,
                            odds_draw: Number(m.odds?.X) || 1.0,
                            odds_away: Number(m.odds?.V2) || 1.0,
                            home_score: m.scores?.home || 0,
                            away_score: m.scores?.away || 0,
                            poule: pouleId,
                            events: JSON.stringify(m.events || []),
                            isProlongation: m.isProlongation || false,
                            teamQualify: m.teamQualify || ''
                          });
                          setSelectedArbitres(arbitresIds);
                          setIsDialogOpen(true);
                        }}><Edit className="h-4 w-4" /></Button>
                    <Button size="sm" variant="outline" onClick={() => setSelectedMatchForEvents(m)}><Target className="h-4 w-4" /></Button>
                    <Button size="sm" variant="destructive" onClick={() => deleteMatch(m.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {/* BOÎTE DE DIALOGUE POUR LES ÉVÉNEMENTS DU MATCH */}
      <Dialog 
        open={!!selectedMatchForEvents} 
        onOpenChange={(open) => !open && setSelectedMatchForEvents(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Gestion des événements : {selectedMatchForEvents?.home?.name || 'Domicile'} vs {selectedMatchForEvents?.away?.name || 'Extérieur'}
            </DialogTitle>
          </DialogHeader>
          
          {selectedMatchForEvents && (
            <AdminMatchEvents 
              matchId={selectedMatchForEvents.id}
              // Sécurité pour récupérer l'ID de l'équipe qu'il soit sous forme d'objet ou de string
              homeTeamId={typeof selectedMatchForEvents.home === 'string' ? selectedMatchForEvents.home : selectedMatchForEvents.home?.id}
              awayTeamId={typeof selectedMatchForEvents.away === 'string' ? selectedMatchForEvents.away : selectedMatchForEvents.away?.id}
              onEventAdded={() => {
                loadInitialData(); // Recharge la liste des matchs si on ajoute un événement
                onStatsUpdate();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminMatches;