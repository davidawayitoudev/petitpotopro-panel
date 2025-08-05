


import React, { useState, useEffect } from 'react';
import { formatTogoLocalDateTime } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Clock, Target, Trash2, Wifi, WifiOff } from 'lucide-react';
import AdminMatchEvents from './AdminMatchEvents';
import { RealtimeChannel } from '@supabase/supabase-js';
import { useRealtimeMatches } from '@/hooks/useRealtimeMatches';

interface AdminMatchesProps {
  onStatsUpdate: () => void;
}

export const AdminMatches: React.FC<AdminMatchesProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  // const [matches, setMatches] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [initialMatches, setInitialMatches] = useState<any[]>([]);
  // const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // const { matches, setMatches } = useRealtimeMatches(initialMatches);
  const [editingMatch, setEditingMatch] = useState<any>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const [selectedMatchForEvents, setSelectedMatchForEvents] = useState<any>(null);
  const [setRealtimeConnected] = useState(false);
  const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);
  
  

  // Utiliser le hook WebSocket
  const { 
    matches, 
    setMatches, 
    realtimeConnected, 
    reconnectAttempts, 
    reconnectToRealtime,
    cleanup 
  } = useRealtimeMatches(initialMatches);
  
  const [newMatch, setNewMatch] = useState({
    home_team: '',
    away_team: '',
    home_team_id: '',
    away_team_id: '',
    start_time: '',
    status: 'upcoming',
    odds_home: '',
    odds_draw: '',
    odds_away: '',
    home_score: 0,
    away_score: 0
  });

  // useEffect(() => {
  //   loadData();
  //   setupRealtimeSubscription();

  //   return () => {
  //     if (realtimeChannel) {
  //       supabase.removeChannel(realtimeChannel);
  //     }
  //   };
  // }, []);

  // Chargement initial des données
  useEffect(() => {
    loadInitialData();
    
    // Nettoyage lors du démontage
    return cleanup;
  }, [cleanup]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [matchesResult, teamsResult] = await Promise.all([
        supabase.from('matches').select(`
          *,
          home_team_rel:teams!matches_home_team_id_fkey(name),
          away_team_rel:teams!matches_away_team_id_fkey(name)
        `).order('start_time', { ascending: false }),
        supabase.from('teams').select('*').order('name')
      ]);

      if (matchesResult.error) throw matchesResult.error;
      if (teamsResult.error) throw teamsResult.error;

      const matchesData = matchesResult.data || [];
      setInitialMatches(matchesData);
      setTeams(teamsResult.data || []);
    } catch (error) {
      console.error('Error loading matches:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les matchs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour rafraîchir manuellement les données
  const refreshData = async () => {
    await loadInitialData();
    toast({
      title: "Données rafraîchies",
      description: "Les matchs ont été rechargés"
    });
  };

  // Les autres fonctions restent identiques, mais supprimez les appels à loadData()
  const createMatch = async () => {
    try {
      const selectedHomeTeam = teams.find(t => t.id === newMatch.home_team_id);
      const selectedAwayTeam = teams.find(t => t.id === newMatch.away_team_id);

      const localDate = new Date(newMatch.start_time);
      const matchData = {
        home_team: selectedHomeTeam?.name || newMatch.home_team,
        away_team: selectedAwayTeam?.name || newMatch.away_team,
        home_team_id: newMatch.home_team_id || null,
        away_team_id: newMatch.away_team_id || null,
        start_time: localDate.toISOString(),
        status: newMatch.status,
        odds_home: newMatch.odds_home ? parseFloat(newMatch.odds_home) : null,
        odds_draw: newMatch.odds_draw ? parseFloat(newMatch.odds_draw) : null,
        odds_away: newMatch.odds_away ? parseFloat(newMatch.odds_away) : null,
        home_score: parseInt(newMatch.home_score.toString()) || 0,
        away_score: parseInt(newMatch.away_score.toString()) || 0
      };

      const { error } = await supabase.from('matches').insert([matchData]);
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Créé un nouveau match',
        details_json: matchData
      });

      toast({ title: "Succès", description: "Match créé avec succès" });
      setNewMatch({
        home_team: '',
        away_team: '',
        home_team_id: '',
        away_team_id: '',
        start_time: '',
        status: 'upcoming',
        odds_home: '',
        odds_draw: '',
        odds_away: '',
        home_score: 0,
        away_score: 0
      });
      // Ne pas appeler loadData() - le WebSocket se charge de la mise à jour
      onStatsUpdate();
    } catch (error) {
      console.error('Error creating match:', error);
      toast({
        title: "Erreur",
        description: "Impossible de créer le match",
        variant: "destructive"
      });
    }
  };

  const updateMatch = async (matchId: string, updates: any) => {
    try {
      const { error } = await supabase
        .from('matches')
        .update(updates)
        .eq('id', matchId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Mis à jour un match',
        details_json: { match_id: matchId, updates }
      });

      toast({ title: "Succès", description: "Match mis à jour" });
      // Ne pas appeler loadData() - le WebSocket se charge de la mise à jour
      onStatsUpdate();
    } catch (error) {
      console.error('Error updating match:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le match",
        variant: "destructive"
      });
    }
  };


  const handleEditMatch = (match: any) => {
    setEditingMatch(match);
    // Convert the UTC time to local time for the datetime-local input
    const matchDate = new Date(match.start_time);
    const localDateTime = new Date(matchDate.getTime() - matchDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    
    setEditFormData({
      start_time: localDateTime,
      status: match.status,
      odds_home: match.odds_home || '',
      odds_draw: match.odds_draw || '',
      odds_away: match.odds_away || '',
      home_score: match.home_score || 0,
      away_score: match.away_score || 0
    });
  };

  const saveMatchEdit = async () => {
    if (!editingMatch) return;
    
    try {
      // Convert the local datetime-local input back to proper timezone
      const localDate = new Date(editFormData.start_time);
      const updates = {
        start_time: localDate.toISOString(),
        status: editFormData.status,
        odds_home: editFormData.odds_home ? parseFloat(editFormData.odds_home) : null,
        odds_draw: editFormData.odds_draw ? parseFloat(editFormData.odds_draw) : null,
        odds_away: editFormData.odds_away ? parseFloat(editFormData.odds_away) : null,
        home_score: parseInt(editFormData.home_score.toString()) || 0,
        away_score: parseInt(editFormData.away_score.toString()) || 0
      };

      await updateMatch(editingMatch.id, updates);
      setEditingMatch(null);
      setEditFormData({});
    } catch (error) {
      console.error('Error saving match edit:', error);
    }
  };

  const deleteMatch = async (matchId: string, matchName: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer le match "${matchName}" ? Cette action est irréversible.`)) {
      return;
    }

    try {
      // Supprimer d'abord les dépendances liées au match
      const { error: eventsError } = await supabase
        .from('match_events')
        .delete()
        .eq('match_id', matchId);

      if (eventsError) {
        console.warn('Erreur lors de la suppression des événements:', eventsError);
      }

      const { error: votesError } = await supabase
        .from('match_votes')
        .delete()
        .eq('match_id', matchId);

      if (votesError) {
        console.warn('Erreur lors de la suppression des votes:', votesError);
      }

      const { error: favoritesError } = await supabase
        .from('favorite_matches')
        .delete()
        .eq('match_id', matchId);

      if (favoritesError) {
        console.warn('Erreur lors de la suppression des favoris:', favoritesError);
      }

      // Enfin, supprimer le match
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', matchId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Supprimé un match',
        details_json: { match_id: matchId, match_name: matchName }
      });

      toast({ title: "Succès", description: "Match supprimé avec succès" });
      onStatsUpdate();
    } catch (error) {
      console.error('Error deleting match:', error);
      toast({
        title: "Erreur",
        description: `Impossible de supprimer le match: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'live': return 'default';
      case 'finished': return 'secondary';
      case 'upcoming': return 'outline';
      default: return 'outline';
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des matchs...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Indicateur de connexion WebSocket */}
      {/* <div className="flex items-center gap-2 text-sm">
        <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
        {isConnected ? 'Connecté en temps réel' : 'Déconnecté'}
      </div> */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              Gestion des Matchs
              <div className="flex items-center gap-1 text-sm">
                {realtimeConnected ? (
                  <><Wifi className="h-4 w-4 text-green-600" /><span className="text-green-600">Temps réel actif</span></>
                ) : (
                  <><WifiOff className="h-4 w-4 text-red-600" /><span className="text-red-600">Hors ligne</span></>
                )}
              </div>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouveau Match
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Créer un Nouveau Match</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Équipe Domicile</Label>
                    <Select
                      value={newMatch.home_team_id}
                      onValueChange={(value) => setNewMatch(prev => ({ ...prev, home_team_id: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir une équipe" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map(team => (
                          <SelectItem key={team.id} value={team.id}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Ou saisir manuellement"
                      value={newMatch.home_team}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, home_team: e.target.value }))}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Équipe Extérieur</Label>
                    <Select
                      value={newMatch.away_team_id}
                      onValueChange={(value) => setNewMatch(prev => ({ ...prev, away_team_id: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir une équipe" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map(team => (
                          <SelectItem key={team.id} value={team.id}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Ou saisir manuellement"
                      value={newMatch.away_team}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, away_team: e.target.value }))}
                      className="mt-2"
                    />
                  </div>
                  <div>
                    <Label>Date et Heure</Label>
                    <Input
                      type="datetime-local"
                      value={newMatch.start_time}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, start_time: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Statut</Label>
                    <Select
                      value={newMatch.status}
                      onValueChange={(value) => setNewMatch(prev => ({ ...prev, status: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="upcoming">À venir</SelectItem>
                        <SelectItem value="live">En direct</SelectItem>
                        <SelectItem value="finished">Terminé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Cote Domicile</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={newMatch.odds_home}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, odds_home: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Cote Match Nul</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={newMatch.odds_draw}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, odds_draw: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Cote Extérieur</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={newMatch.odds_away}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, odds_away: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Score Domicile</Label>
                    <Input
                      type="number"
                      value={newMatch.home_score}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, home_score: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <Label>Score Extérieur</Label>
                    <Input
                      type="number"
                      value={newMatch.away_score}
                      onChange={(e) => setNewMatch(prev => ({ ...prev, away_score: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                </div>
                <Button onClick={createMatch} className="w-full mt-4">
                  Créer le Match
                </Button>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Match</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Cotes</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.map((match) => (
                <TableRow key={match.id}>
                  <TableCell>
                    {match.home_team_rel?.name || match.home_team} vs {match.away_team_rel?.name || match.away_team}
                  </TableCell>
                  <TableCell>{formatTogoLocalDateTime(match.start_time)}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(match.status)}>
                      {match.status === 'upcoming' ? 'À venir' : 
                       match.status === 'live' ? 'En direct' : 'Terminé'}
                    </Badge>
                  </TableCell>
                  <TableCell>{match.home_score} - {match.away_score}</TableCell>
                  <TableCell>
                    {match.odds_home && `Dom: ${match.odds_home}`}
                    {match.odds_draw && ` | Nul: ${match.odds_draw}`}
                    {match.odds_away && ` | Ext: ${match.odds_away}`}
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditMatch(match)}
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Modifier
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedMatchForEvents(match)}
                        disabled={!match.home_team_id || !match.away_team_id}
                      >
                        <Target className="h-3 w-3 mr-1" />
                        Événements
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteMatch(match.id, `${match.home_team_rel?.name || match.home_team} vs ${match.away_team_rel?.name || match.away_team}`)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Edit Match Dialog */}
      {editingMatch && (
        <Dialog open={!!editingMatch} onOpenChange={() => setEditingMatch(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Modifier le Match: {editingMatch.home_team_rel?.name || editingMatch.home_team} vs {editingMatch.away_team_rel?.name || editingMatch.away_team}
              </DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Date et Heure</Label>
                <Input
                  type="datetime-local"
                  value={editFormData.start_time}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, start_time: e.target.value }))}
                />
              </div>
              <div>
                <Label>Statut</Label>
                <Select
                  value={editFormData.status}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upcoming">À venir</SelectItem>
                    <SelectItem value="live">En direct</SelectItem>
                    <SelectItem value="finished">Terminé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div></div>
              <div>
                <Label>Cote Domicile</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editFormData.odds_home}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, odds_home: e.target.value }))}
                />
              </div>
              <div>
                <Label>Cote Match Nul</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editFormData.odds_draw}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, odds_draw: e.target.value }))}
                />
              </div>
              <div>
                <Label>Cote Extérieur</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editFormData.odds_away}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, odds_away: e.target.value }))}
                />
              </div>
              <div>
                <Label>Score Domicile</Label>
                <Input
                  type="number"
                  value={editFormData.home_score}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, home_score: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label>Score Extérieur</Label>
                <Input
                  type="number"
                  value={editFormData.away_score}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, away_score: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 mt-4">
              <Button variant="outline" onClick={() => setEditingMatch(null)}>
                Annuler
              </Button>
              <Button onClick={saveMatchEdit}>
                Sauvegarder
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Match Events Dialog */}
      {selectedMatchForEvents && (
        <Dialog open={!!selectedMatchForEvents} onOpenChange={() => setSelectedMatchForEvents(null)}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Événements: {selectedMatchForEvents.home_team_rel?.name || selectedMatchForEvents.home_team} vs {selectedMatchForEvents.away_team_rel?.name || selectedMatchForEvents.away_team}
              </DialogTitle>
            </DialogHeader>
            <AdminMatchEvents
              matchId={selectedMatchForEvents.id}
              homeTeamId={selectedMatchForEvents.home_team_id}
              awayTeamId={selectedMatchForEvents.away_team_id}
              onEventAdded={onStatsUpdate}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AdminMatches;






// import React, { useState, useEffect } from 'react';
// import { formatTogoLocalDateTime } from '@/lib/dateUtils';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
// import { Badge } from '@/components/ui/badge';
// import { Checkbox } from '@/components/ui/checkbox';
// import { Plus, Edit, Clock, Target, Trash2, Wifi, WifiOff } from 'lucide-react';
// import AdminMatchEvents from './AdminMatchEvents';
// import { RealtimeChannel } from '@supabase/supabase-js';
// import { useRealtimeMatches } from '@/hooks/useRealtimeMatches';

// interface AdminMatchesProps {
//   onStatsUpdate: () => void;
// }

// export const AdminMatches: React.FC<AdminMatchesProps> = ({ onStatsUpdate }) => {
//   const { toast } = useToast();
//   const [teams, setTeams] = useState<any[]>([]);
//   const [initialMatches, setInitialMatches] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [editingMatch, setEditingMatch] = useState<any>(null);
//   const [editFormData, setEditFormData] = useState<any>({});
//   const [selectedMatchForEvents, setSelectedMatchForEvents] = useState<any>(null);
//   const [setRealtimeConnected] = useState(false);
//   const [realtimeChannel, setRealtimeChannel] = useState<RealtimeChannel | null>(null);

//   // Utiliser le hook WebSocket
//   const { 
//     matches, 
//     setMatches, 
//     realtimeConnected, 
//     reconnectAttempts, 
//     reconnectToRealtime,
//     cleanup 
//   } = useRealtimeMatches(initialMatches);
  
//   const [newMatch, setNewMatch] = useState({
//     home_team: '',
//     away_team: '',
//     home_team_id: '',
//     away_team_id: '',
//     start_time: '',
//     status: 'upcoming',
//     odds_home: '',
//     odds_draw: '',
//     odds_away: '',
//     home_score: 0,
//     away_score: 0,
//     isPenaltyKick: false,
//     home_penaltyKick: '',
//     away_penaltyKick: ''
//   });

//   // Chargement initial des données
//   useEffect(() => {
//     loadInitialData();
    
//     // Nettoyage lors du démontage
//     return cleanup;
//   }, [cleanup]);

//   const loadInitialData = async () => {
//     try {
//       setLoading(true);
//       const [matchesResult, teamsResult] = await Promise.all([
//         supabase.from('matches').select(`
//           *,
//           home_team_rel:teams!matches_home_team_id_fkey(name),
//           away_team_rel:teams!matches_away_team_id_fkey(name)
//         `).order('start_time', { ascending: false }),
//         supabase.from('teams').select('*').order('name')
//       ]);

//       if (matchesResult.error) throw matchesResult.error;
//       if (teamsResult.error) throw teamsResult.error;

//       const matchesData = matchesResult.data || [];
//       setInitialMatches(matchesData);
//       setTeams(teamsResult.data || []);
//     } catch (error) {
//       console.error('Error loading matches:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les matchs",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Fonction pour rafraîchir manuellement les données
//   const refreshData = async () => {
//     await loadInitialData();
//     toast({
//       title: "Données rafraîchies",
//       description: "Les matchs ont été rechargés"
//     });
//   };

//   const createMatch = async () => {
//     try {
//       const selectedHomeTeam = teams.find(t => t.id === newMatch.home_team_id);
//       const selectedAwayTeam = teams.find(t => t.id === newMatch.away_team_id);

//       const localDate = new Date(newMatch.start_time);
//       const matchData = {
//         home_team: selectedHomeTeam?.name || newMatch.home_team,
//         away_team: selectedAwayTeam?.name || newMatch.away_team,
//         home_team_id: newMatch.home_team_id || null,
//         away_team_id: newMatch.away_team_id || null,
//         start_time: localDate.toISOString(),
//         status: newMatch.status,
//         odds_home: newMatch.odds_home ? parseFloat(newMatch.odds_home) : null,
//         odds_draw: newMatch.odds_draw ? parseFloat(newMatch.odds_draw) : null,
//         odds_away: newMatch.odds_away ? parseFloat(newMatch.odds_away) : null,
//         home_score: parseInt(newMatch.home_score.toString()) || 0,
//         away_score: parseInt(newMatch.away_score.toString()) || 0,
//         isPenaltyKick: newMatch.isPenaltyKick,
//         home_penaltyKick: newMatch.home_penaltyKick ? parseInt(newMatch.home_penaltyKick.toString()) : null,
//         away_penaltyKick: newMatch.away_penaltyKick ? parseInt(newMatch.away_penaltyKick.toString()) : null
//       };

//       const { error } = await supabase.from('matches').insert([matchData]);
//       if (error) throw error;

//       await supabase.rpc('log_admin_action', {
//         action_text: 'Créé un nouveau match',
//         details_json: matchData
//       });

//       toast({ title: "Succès", description: "Match créé avec succès" });
//       setNewMatch({
//         home_team: '',
//         away_team: '',
//         home_team_id: '',
//         away_team_id: '',
//         start_time: '',
//         status: 'upcoming',
//         odds_home: '',
//         odds_draw: '',
//         odds_away: '',
//         home_score: 0,
//         away_score: 0,
//         isPenaltyKick: false,
//         home_penaltyKick: '',
//         away_penaltyKick: ''
//       });
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error creating match:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de créer le match",
//         variant: "destructive"
//       });
//     }
//   };

//   const updateMatch = async (matchId: string, updates: any) => {
//     try {
//       const { error } = await supabase
//         .from('matches')
//         .update(updates)
//         .eq('id', matchId);
      
//       if (error) throw error;

//       await supabase.rpc('log_admin_action', {
//         action_text: 'Mis à jour un match',
//         details_json: { match_id: matchId, updates }
//       });

//       toast({ title: "Succès", description: "Match mis à jour" });
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error updating match:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de mettre à jour le match",
//         variant: "destructive"
//       });
//     }
//   };

//   const handleEditMatch = (match: any) => {
//     setEditingMatch(match);
//     // Convert the UTC time to local time for the datetime-local input
//     const matchDate = new Date(match.start_time);
//     const localDateTime = new Date(matchDate.getTime() - matchDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    
//     setEditFormData({
//       start_time: localDateTime,
//       status: match.status,
//       odds_home: match.odds_home || '',
//       odds_draw: match.odds_draw || '',
//       odds_away: match.odds_away || '',
//       home_score: match.home_score || 0,
//       away_score: match.away_score || 0,
//       isPenaltyKick: match.isPenaltyKick || false,
//       home_penaltyKick: match.home_penaltyKick || '',
//       away_penaltyKick: match.away_penaltyKick || ''
//     });
//   };

//   const saveMatchEdit = async () => {
//     if (!editingMatch) return;
    
//     try {
//       // Convert the local datetime-local input back to proper timezone
//       const localDate = new Date(editFormData.start_time);
//       const updates = {
//         start_time: localDate.toISOString(),
//         status: editFormData.status,
//         odds_home: editFormData.odds_home ? parseFloat(editFormData.odds_home) : null,
//         odds_draw: editFormData.odds_draw ? parseFloat(editFormData.odds_draw) : null,
//         odds_away: editFormData.odds_away ? parseFloat(editFormData.odds_away) : null,
//         home_score: parseInt(editFormData.home_score.toString()) || 0,
//         away_score: parseInt(editFormData.away_score.toString()) || 0,
//         isPenaltyKick: editFormData.isPenaltyKick,
//         home_penaltyKick: editFormData.home_penaltyKick ? parseInt(editFormData.home_penaltyKick.toString()) : null,
//         away_penaltyKick: editFormData.away_penaltyKick ? parseInt(editFormData.away_penaltyKick.toString()) : null
//       };

//       await updateMatch(editingMatch.id, updates);
//       setEditingMatch(null);
//       setEditFormData({});
//     } catch (error) {
//       console.error('Error saving match edit:', error);
//     }
//   };

//   const deleteMatch = async (matchId: string, matchName: string) => {
//     if (!confirm(`Êtes-vous sûr de vouloir supprimer le match "${matchName}" ? Cette action est irréversible.`)) {
//       return;
//     }

//     try {
//       // Supprimer d'abord les dépendances liées au match
//       const { error: eventsError } = await supabase
//         .from('match_events')
//         .delete()
//         .eq('match_id', matchId);

//       if (eventsError) {
//         console.warn('Erreur lors de la suppression des événements:', eventsError);
//       }

//       const { error: votesError } = await supabase
//         .from('match_votes')
//         .delete()
//         .eq('match_id', matchId);

//       if (votesError) {
//         console.warn('Erreur lors de la suppression des votes:', votesError);
//       }

//       const { error: favoritesError } = await supabase
//         .from('favorite_matches')
//         .delete()
//         .eq('match_id', matchId);

//       if (favoritesError) {
//         console.warn('Erreur lors de la suppression des favoris:', favoritesError);
//       }

//       // Enfin, supprimer le match
//       const { error } = await supabase
//         .from('matches')
//         .delete()
//         .eq('id', matchId);
      
//       if (error) throw error;

//       await supabase.rpc('log_admin_action', {
//         action_text: 'Supprimé un match',
//         details_json: { match_id: matchId, match_name: matchName }
//       });

//       toast({ title: "Succès", description: "Match supprimé avec succès" });
//       onStatsUpdate();
//     } catch (error) {
//       console.error('Error deleting match:', error);
//       toast({
//         title: "Erreur",
//         description: `Impossible de supprimer le match: ${error.message}`,
//         variant: "destructive"
//       });
//     }
//   };

//   const getStatusBadgeVariant = (status: string) => {
//     switch (status) {
//       case 'live': return 'default';
//       case 'finished': return 'secondary';
//       case 'upcoming': return 'outline';
//       default: return 'outline';
//     }
//   };

//   if (loading) {
//     return <div className="p-6 text-center">Chargement des matchs...</div>;
//   }

//   return (
//     <div className="space-y-6">
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center justify-between">
//             <div className="flex items-center gap-2">
//               Gestion des Matchs
//               <div className="flex items-center gap-1 text-sm">
//                 {realtimeConnected ? (
//                   <><Wifi className="h-4 w-4 text-green-600" /><span className="text-green-600">Temps réel actif</span></>
//                 ) : (
//                   <><WifiOff className="h-4 w-4 text-red-600" /><span className="text-red-600">Hors ligne</span></>
//                 )}
//               </div>
//             </div>
//             <Dialog>
//               <DialogTrigger asChild>
//                 <Button>
//                   <Plus className="h-4 w-4 mr-2" />
//                   Nouveau Match
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
//                 <DialogHeader>
//                   <DialogTitle>Créer un Nouveau Match</DialogTitle>
//                 </DialogHeader>
//                 <div className="grid grid-cols-2 gap-4">
//                   <div>
//                     <Label>Équipe Domicile</Label>
//                     <Select
//                       value={newMatch.home_team_id}
//                       onValueChange={(value) => setNewMatch(prev => ({ ...prev, home_team_id: value }))}
//                     >
//                       <SelectTrigger>
//                         <SelectValue placeholder="Choisir une équipe" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {teams.map(team => (
//                           <SelectItem key={team.id} value={team.id}>
//                             {team.name}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                     <Input
//                       placeholder="Ou saisir manuellement"
//                       value={newMatch.home_team}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, home_team: e.target.value }))}
//                       className="mt-2"
//                     />
//                   </div>
//                   <div>
//                     <Label>Équipe Extérieur</Label>
//                     <Select
//                       value={newMatch.away_team_id}
//                       onValueChange={(value) => setNewMatch(prev => ({ ...prev, away_team_id: value }))}
//                     >
//                       <SelectTrigger>
//                         <SelectValue placeholder="Choisir une équipe" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {teams.map(team => (
//                           <SelectItem key={team.id} value={team.id}>
//                             {team.name}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                     <Input
//                       placeholder="Ou saisir manuellement"
//                       value={newMatch.away_team}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, away_team: e.target.value }))}
//                       className="mt-2"
//                     />
//                   </div>
//                   <div>
//                     <Label>Date et Heure</Label>
//                     <Input
//                       type="datetime-local"
//                       value={newMatch.start_time}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, start_time: e.target.value }))}
//                     />
//                   </div>
//                   <div>
//                     <Label>Statut</Label>
//                     <Select
//                       value={newMatch.status}
//                       onValueChange={(value) => setNewMatch(prev => ({ ...prev, status: value }))}
//                     >
//                       <SelectTrigger>
//                         <SelectValue />
//                       </SelectTrigger>
//                       <SelectContent>
//                         <SelectItem value="upcoming">À venir</SelectItem>
//                         <SelectItem value="live">En direct</SelectItem>
//                         <SelectItem value="finished">Terminé</SelectItem>
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   <div>
//                     <Label>Cote Domicile</Label>
//                     <Input
//                       type="number"
//                       step="0.01"
//                       value={newMatch.odds_home}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, odds_home: e.target.value }))}
//                     />
//                   </div>
//                   <div>
//                     <Label>Cote Match Nul</Label>
//                     <Input
//                       type="number"
//                       step="0.01"
//                       value={newMatch.odds_draw}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, odds_draw: e.target.value }))}
//                     />
//                   </div>
//                   <div>
//                     <Label>Cote Extérieur</Label>
//                     <Input
//                       type="number"
//                       step="0.01"
//                       value={newMatch.odds_away}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, odds_away: e.target.value }))}
//                     />
//                   </div>
//                   <div></div>
//                   <div>
//                     <Label>Score Domicile</Label>
//                     <Input
//                       type="number"
//                       value={newMatch.home_score}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, home_score: parseInt(e.target.value) || 0 }))}
//                     />
//                   </div>
//                   <div>
//                     <Label>Score Extérieur</Label>
//                     <Input
//                       type="number"
//                       value={newMatch.away_score}
//                       onChange={(e) => setNewMatch(prev => ({ ...prev, away_score: parseInt(e.target.value) || 0 }))}
//                     />
//                   </div>
                  
//                   {/* Section Penalty */}
//                   <div className="col-span-2">
//                     <div className="flex items-center space-x-2 mb-4">
//                       <Checkbox
//                         id="isPenaltyKick"
//                         checked={newMatch.isPenaltyKick}
//                         onCheckedChange={(checked) => setNewMatch(prev => ({ ...prev, isPenaltyKick: checked as boolean }))}
//                       />
//                       <Label htmlFor="isPenaltyKick" className="text-sm font-medium">
//                         Match décidé aux tirs au but
//                       </Label>
//                     </div>
//                   </div>
                  
//                   {newMatch.isPenaltyKick && (
//                     <>
//                       <div>
//                         <Label>Penalties Domicile</Label>
//                         <Input
//                           type="number"
//                           min="0"
//                           value={newMatch.home_penaltyKick}
//                           onChange={(e) => setNewMatch(prev => ({ ...prev, home_penaltyKick: e.target.value }))}
//                           placeholder="Score aux penalties"
//                         />
//                       </div>
//                       <div>
//                         <Label>Penalties Extérieur</Label>
//                         <Input
//                           type="number"
//                           min="0"
//                           value={newMatch.away_penaltyKick}
//                           onChange={(e) => setNewMatch(prev => ({ ...prev, away_penaltyKick: e.target.value }))}
//                           placeholder="Score aux penalties"
//                         />
//                       </div>
//                     </>
//                   )}
//                 </div>
//                 <Button onClick={createMatch} className="w-full mt-4">
//                   Créer le Match
//                 </Button>
//               </DialogContent>
//             </Dialog>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           <Table>
//             <TableHeader>
//               <TableRow>
//                 <TableHead>Match</TableHead>
//                 <TableHead>Date</TableHead>
//                 <TableHead>Statut</TableHead>
//                 <TableHead>Score</TableHead>
//                 <TableHead>Cotes</TableHead>
//                 <TableHead>Actions</TableHead>
//               </TableRow>
//             </TableHeader>
//             <TableBody>
//               {matches.map((match) => (
//                 <TableRow key={match.id}>
//                   <TableCell>
//                     {match.home_team_rel?.name || match.home_team} vs {match.away_team_rel?.name || match.away_team}
//                   </TableCell>
//                   <TableCell>{formatTogoLocalDateTime(match.start_time)}</TableCell>
//                   <TableCell>
//                     <Badge variant={getStatusBadgeVariant(match.status)}>
//                       {match.status === 'upcoming' ? 'À venir' : 
//                        match.status === 'live' ? 'En direct' : 'Terminé'}
//                     </Badge>
//                   </TableCell>
//                   <TableCell>
//                     <div>
//                       {match.home_score} - {match.away_score}
//                       {match.isPenaltyKick && match.home_penaltyKick !== null && match.away_penaltyKick !== null && (
//                         <div className="text-xs text-gray-500">
//                           TAB: {match.home_penaltyKick} - {match.away_penaltyKick}
//                         </div>
//                       )}
//                     </div>
//                   </TableCell>
//                   <TableCell>
//                     {match.odds_home && `Dom: ${match.odds_home}`}
//                     {match.odds_draw && ` | Nul: ${match.odds_draw}`}
//                     {match.odds_away && ` | Ext: ${match.odds_away}`}
//                   </TableCell>
//                   <TableCell>
//                     <div className="flex space-x-2">
//                       <Button
//                         size="sm"
//                         variant="outline"
//                         onClick={() => handleEditMatch(match)}
//                       >
//                         <Edit className="h-3 w-3 mr-1" />
//                         Modifier
//                       </Button>
//                       <Button
//                         size="sm"
//                         variant="outline"
//                         onClick={() => setSelectedMatchForEvents(match)}
//                         disabled={!match.home_team_id || !match.away_team_id}
//                       >
//                         <Target className="h-3 w-3 mr-1" />
//                         Événements
//                       </Button>
//                       <Button
//                         size="sm"
//                         variant="destructive"
//                         onClick={() => deleteMatch(match.id, `${match.home_team_rel?.name || match.home_team} vs ${match.away_team_rel?.name || match.away_team}`)}
//                       >
//                         <Trash2 className="h-3 w-3 mr-1" />
//                         Supprimer
//                       </Button>
//                     </div>
//                   </TableCell>
//                 </TableRow>
//               ))}
//             </TableBody>
//           </Table>
//         </CardContent>
//       </Card>

//       {/* Edit Match Dialog */}
//       {editingMatch && (
//         <Dialog open={!!editingMatch} onOpenChange={() => setEditingMatch(null)}>
//           <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
//             <DialogHeader>
//               <DialogTitle>
//                 Modifier le Match: {editingMatch.home_team_rel?.name || editingMatch.home_team} vs {editingMatch.away_team_rel?.name || editingMatch.away_team}
//               </DialogTitle>
//             </DialogHeader>
//             <div className="grid grid-cols-2 gap-4">
//               <div className="col-span-2">
//                 <Label>Date et Heure</Label>
//                 <Input
//                   type="datetime-local"
//                   value={editFormData.start_time}
//                   onChange={(e) => setEditFormData(prev => ({ ...prev, start_time: e.target.value }))}
//                 />
//               </div>
//               <div>
//                 <Label>Statut</Label>
//                 <Select
//                   value={editFormData.status}
//                   onValueChange={(value) => setEditFormData(prev => ({ ...prev, status: value }))}
//                 >
//                   <SelectTrigger>
//                     <SelectValue />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="upcoming">À venir</SelectItem>
//                     <SelectItem value="live">En direct</SelectItem>
//                     <SelectItem value="finished">Terminé</SelectItem>
//                   </SelectContent>
//                 </Select>
//               </div>
//               <div></div>
//               <div>
//                 <Label>Cote Domicile</Label>
//                 <Input
//                   type="number"
//                   step="0.01"
//                   value={editFormData.odds_home}
//                   onChange={(e) => setEditFormData(prev => ({ ...prev, odds_home: e.target.value }))}
//                 />
//               </div>
//               <div>
//                 <Label>Cote Match Nul</Label>
//                 <Input
//                   type="number"
//                   step="0.01"
//                   value={editFormData.odds_draw}
//                   onChange={(e) => setEditFormData(prev => ({ ...prev, odds_draw: e.target.value }))}
//                 />
//               </div>
//               <div>
//                 <Label>Cote Extérieur</Label>
//                 <Input
//                   type="number"
//                   step="0.01"
//                   value={editFormData.odds_away}
//                   onChange={(e) => setEditFormData(prev => ({ ...prev, odds_away: e.target.value }))}
//                 />
//               </div>
//               <div></div>
//               <div>
//                 <Label>Score Domicile</Label>
//                 <Input
//                   type="number"
//                   value={editFormData.home_score}
//                   onChange={(e) => setEditFormData(prev => ({ ...prev, home_score: parseInt(e.target.value) || 0 }))}
//                 />
//               </div>
//               <div>
//                 <Label>Score Extérieur</Label>
//                 <Input
//                   type="number"
//                   value={editFormData.away_score}
//                   onChange={(e) => setEditFormData(prev => ({ ...prev, away_score: parseInt(e.target.value) || 0 }))}
//                 />
//               </div>
              
//               {/* Section Penalty pour l'édition */}
//               <div className="col-span-2">
//                 <div className="flex items-center space-x-2 mb-4">
//                   <Checkbox
//                     id="editIsPenaltyKick"
//                     checked={editFormData.isPenaltyKick}
//                     onCheckedChange={(checked) => setEditFormData(prev => ({ ...prev, isPenaltyKick: checked as boolean }))}
//                   />
//                   <Label htmlFor="editIsPenaltyKick" className="text-sm font-medium">
//                     Match décidé aux tirs au but
//                   </Label>
//                 </div>
//               </div>
              
//               {editFormData.isPenaltyKick && (
//                 <>
//                   <div>
//                     <Label>Penalties Domicile</Label>
//                     <Input
//                       type="number"
//                       min="0"
//                       value={editFormData.home_penaltyKick}
//                       onChange={(e) => setEditFormData(prev => ({ ...prev, home_penaltyKick: e.target.value }))}
//                       placeholder="Score aux penalties"
//                     />
//                   </div>
//                   <div>
//                     <Label>Penalties Extérieur</Label>
//                     <Input
//                       type="number"
//                       min="0"
//                       value={editFormData.away_penaltyKick}
//                       onChange={(e) => setEditFormData(prev => ({ ...prev, away_penaltyKick: e.target.value }))}
//                       placeholder="Score aux penalties"
//                     />
//                   </div>
//                 </>
//               )}
//             </div>
//             <div className="flex justify-end space-x-2 mt-4">
//               <Button variant="outline" onClick={() => setEditingMatch(null)}>
//                 Annuler
//               </Button>
//               <Button onClick={saveMatchEdit}>
//                 Sauvegarder
//               </Button>
//             </div>
//           </DialogContent>
//         </Dialog>
//       )}

//       {/* Match Events Dialog */}
//       {selectedMatchForEvents && (
//         <Dialog open={!!selectedMatchForEvents} onOpenChange={() => setSelectedMatchForEvents(null)}>
//           <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
//             <DialogHeader>
//               <DialogTitle>
//                 Événements: {selectedMatchForEvents.home_team_rel?.name || selectedMatchForEvents.home_team} vs {selectedMatchForEvents.away_team_rel?.name || selectedMatchForEvents.away_team}
//               </DialogTitle>
//             </DialogHeader>
//             <AdminMatchEvents
//               matchId={selectedMatchForEvents.id}
//               homeTeamId={selectedMatchForEvents.home_team_id}
//               awayTeamId={selectedMatchForEvents.away_team_id}
//               onEventAdded={onStatsUpdate}
//             />
//           </DialogContent>
//         </Dialog>
//       )}
//     </div>
//   );
// };

// export default AdminMatches;