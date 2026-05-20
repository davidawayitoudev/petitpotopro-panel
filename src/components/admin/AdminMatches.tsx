import React, { useState, useEffect } from 'react';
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
import { Plus, Edit, Target, Trash2, Wifi, WifiOff } from 'lucide-react';
import { LoadingData } from '@/components/ui/LoadingData';
import AdminMatchEvents from './AdminMatchEvents';
// import { addAdminLog } from './AdminLogs';

// Types
interface Team {
  id: string;
  name: string;
  logo?: string;
}

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  home_team_id: string | null;
  away_team_id: string | null;
  start_time: string;
  status: 'upcoming' | 'live' | 'finished';
  odds_home: number | null;
  odds_draw: number | null;
  odds_away: number | null;
  home_score: number;
  away_score: number;
  isPenaltyKick?: boolean;
  home_penaltyKick?: number | null;
  away_penaltyKick?: number | null;
  home_team_rel?: Team;
  away_team_rel?: Team;
}

interface AdminMatchesProps {
  onStatsUpdate: () => void;
}

// Clé pour le stockage local
const MATCHES_STORAGE_KEY = 'admin_matches';
const TEAMS_STORAGE_KEY = 'admin_teams';

// Données par défaut pour les équipes
const DEFAULT_TEAMS: Team[] = [
  { id: 'team1', name: 'Paris Saint-Germain' },
  { id: 'team2', name: 'Olympique de Marseille' },
  { id: 'team3', name: 'Olympique Lyonnais' },
  { id: 'team4', name: 'AS Monaco' },
  { id: 'team5', name: 'LOSC Lille' },
  { id: 'team6', name: 'FC Nantes' }
];

// Données par défaut pour les matchs
const DEFAULT_MATCHES: Match[] = [
  {
    id: 'match1',
    home_team: 'PSG',
    away_team: 'OM',
    home_team_id: 'team1',
    away_team_id: 'team2',
    start_time: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString(), // Dans 2 jours
    status: 'upcoming',
    odds_home: 1.85,
    odds_draw: 3.40,
    odds_away: 4.20,
    home_score: 0,
    away_score: 0,
    home_team_rel: DEFAULT_TEAMS[0],
    away_team_rel: DEFAULT_TEAMS[1]
  },
  {
    id: 'match2',
    home_team: 'Lyon',
    away_team: 'Monaco',
    home_team_id: 'team3',
    away_team_id: 'team4',
    start_time: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(), // Dans 1 jour
    status: 'upcoming',
    odds_home: 2.10,
    odds_draw: 3.20,
    odds_away: 3.50,
    home_score: 0,
    away_score: 0,
    home_team_rel: DEFAULT_TEAMS[2],
    away_team_rel: DEFAULT_TEAMS[3]
  },
  {
    id: 'match3',
    home_team: 'Lille',
    away_team: 'Nantes',
    home_team_id: 'team5',
    away_team_id: 'team6',
    start_time: new Date().toISOString(), // Maintenant
    status: 'live',
    odds_home: 1.95,
    odds_draw: 3.30,
    odds_away: 3.80,
    home_score: 1,
    away_score: 0,
    home_team_rel: DEFAULT_TEAMS[4],
    away_team_rel: DEFAULT_TEAMS[5]
  },
  {
    id: 'match4',
    home_team: 'OM',
    away_team: 'Lyon',
    home_team_id: 'team2',
    away_team_id: 'team3',
    start_time: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // Il y a 3 heures
    status: 'finished',
    odds_home: 2.30,
    odds_draw: 3.10,
    odds_away: 3.20,
    home_score: 2,
    away_score: 1,
    home_team_rel: DEFAULT_TEAMS[1],
    away_team_rel: DEFAULT_TEAMS[2]
  },
  {
    id: 'match5',
    home_team: 'Monaco',
    away_team: 'PSG',
    home_team_id: 'team4',
    away_team_id: 'team1',
    start_time: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // Hier
    status: 'finished',
    odds_home: 3.50,
    odds_draw: 3.60,
    odds_away: 1.95,
    home_score: 1,
    away_score: 1,
    isPenaltyKick: true,
    home_penaltyKick: 4,
    away_penaltyKick: 3,
    home_team_rel: DEFAULT_TEAMS[3],
    away_team_rel: DEFAULT_TEAMS[0]
  }
];

export const AdminMatches: React.FC<AdminMatchesProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const [selectedMatchForEvents, setSelectedMatchForEvents] = useState<Match | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  
  const [newMatch, setNewMatch] = useState({
    home_team: '',
    away_team: '',
    home_team_id: '',
    away_team_id: '',
    start_time: '',
    status: 'upcoming' as const,
    odds_home: '',
    odds_draw: '',
    odds_away: '',
    home_score: 0,
    away_score: 0,
    isPenaltyKick: false,
    home_penaltyKick: '',
    away_penaltyKick: ''
  });

  // Chargement initial des données
  useEffect(() => {
    loadInitialData();
    
    // Simuler une connexion WebSocket
    const timer = setTimeout(() => {
      setRealtimeConnected(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const loadInitialData = () => {
    try {
      setLoading(true);
      
      // Charger les équipes
      const storedTeams = getStoredTeams();
      setTeams(storedTeams);
      
      // Charger les matchs
      const storedMatches = getStoredMatches(storedTeams);
      setMatches(storedMatches);
      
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

  const getStoredTeams = (): Team[] => {
    try {
      const stored = localStorage.getItem(TEAMS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      localStorage.setItem(TEAMS_STORAGE_KEY, JSON.stringify(DEFAULT_TEAMS));
      return DEFAULT_TEAMS;
    } catch (error) {
      console.error('Error reading teams:', error);
      return DEFAULT_TEAMS;
    }
  };

  const getStoredMatches = (teamsList: Team[]): Match[] => {
    try {
      const stored = localStorage.getItem(MATCHES_STORAGE_KEY);
      if (stored) {
        const parsedMatches = JSON.parse(stored);
        // Re-attacher les relations d'équipe
        return parsedMatches.map((match: any) => ({
          ...match,
          home_team_rel: teamsList.find(t => t.id === match.home_team_id),
          away_team_rel: teamsList.find(t => t.id === match.away_team_id)
        }));
      }
      
      // Ajouter les relations aux matchs par défaut
      const matchesWithRelations = DEFAULT_MATCHES.map(match => ({
        ...match,
        home_team_rel: teamsList.find(t => t.id === match.home_team_id),
        away_team_rel: teamsList.find(t => t.id === match.away_team_id)
      }));
      
      localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(matchesWithRelations));
      return matchesWithRelations;
    } catch (error) {
      console.error('Error reading matches:', error);
      return DEFAULT_MATCHES;
    }
  };

  const saveMatches = (updatedMatches: Match[]) => {
    try {
      localStorage.setItem(MATCHES_STORAGE_KEY, JSON.stringify(updatedMatches));
      setMatches(updatedMatches);
    } catch (error) {
      console.error('Error saving matches:', error);
      throw error;
    }
  };

  const createMatch = async () => {
    try {
      const selectedHomeTeam = teams.find(t => t.id === newMatch.home_team_id);
      const selectedAwayTeam = teams.find(t => t.id === newMatch.away_team_id);

      const matchData: Match = {
        id: `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        home_team: selectedHomeTeam?.name || newMatch.home_team,
        away_team: selectedAwayTeam?.name || newMatch.away_team,
        home_team_id: newMatch.home_team_id || null,
        away_team_id: newMatch.away_team_id || null,
        start_time: newMatch.start_time ? new Date(newMatch.start_time).toISOString() : new Date().toISOString(),
        status: newMatch.status,
        odds_home: newMatch.odds_home ? parseFloat(newMatch.odds_home) : null,
        odds_draw: newMatch.odds_draw ? parseFloat(newMatch.odds_draw) : null,
        odds_away: newMatch.odds_away ? parseFloat(newMatch.odds_away) : null,
        home_score: newMatch.home_score,
        away_score: newMatch.away_score,
        isPenaltyKick: newMatch.isPenaltyKick,
        home_penaltyKick: newMatch.home_penaltyKick ? parseInt(newMatch.home_penaltyKick.toString()) : null,
        away_penaltyKick: newMatch.away_penaltyKick ? parseInt(newMatch.away_penaltyKick.toString()) : null,
        home_team_rel: selectedHomeTeam,
        away_team_rel: selectedAwayTeam
      };

      const updatedMatches = [matchData, ...matches];
      saveMatches(updatedMatches);

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Création match',
      //   details: matchData
      // });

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
        away_score: 0,
        isPenaltyKick: false,
        home_penaltyKick: '',
        away_penaltyKick: ''
      });
      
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
      const updatedMatches = matches.map(match => 
        match.id === matchId 
          ? { 
              ...match, 
              ...updates,
              home_team_rel: updates.home_team_id ? teams.find(t => t.id === updates.home_team_id) : match.home_team_rel,
              away_team_rel: updates.away_team_id ? teams.find(t => t.id === updates.away_team_id) : match.away_team_rel
            }
          : match
      );

      saveMatches(updatedMatches);

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Modification match',
      //   details: { match_id: matchId, updates }
      // });

      toast({ title: "Succès", description: "Match mis à jour" });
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

  const handleEditMatch = (match: Match) => {
    setEditingMatch(match);
    
    const matchDate = new Date(match.start_time);
    const localDateTime = new Date(matchDate.getTime() - matchDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    
    setEditFormData({
      start_time: localDateTime,
      status: match.status,
      odds_home: match.odds_home || '',
      odds_draw: match.odds_draw || '',
      odds_away: match.odds_away || '',
      home_score: match.home_score || 0,
      away_score: match.away_score || 0,
      isPenaltyKick: match.isPenaltyKick || false,
      home_penaltyKick: match.home_penaltyKick || '',
      away_penaltyKick: match.away_penaltyKick || ''
    });
  };

  const saveMatchEdit = async () => {
    if (!editingMatch) return;
    
    try {
      const localDate = new Date(editFormData.start_time);
      const updates = {
        start_time: localDate.toISOString(),
        status: editFormData.status,
        odds_home: editFormData.odds_home ? parseFloat(editFormData.odds_home) : null,
        odds_draw: editFormData.odds_draw ? parseFloat(editFormData.odds_draw) : null,
        odds_away: editFormData.odds_away ? parseFloat(editFormData.odds_away) : null,
        home_score: parseInt(editFormData.home_score.toString()) || 0,
        away_score: parseInt(editFormData.away_score.toString()) || 0,
        isPenaltyKick: editFormData.isPenaltyKick,
        home_penaltyKick: editFormData.home_penaltyKick ? parseInt(editFormData.home_penaltyKick.toString()) : null,
        away_penaltyKick: editFormData.away_penaltyKick ? parseInt(editFormData.away_penaltyKick.toString()) : null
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
      const updatedMatches = matches.filter(m => m.id !== matchId);
      saveMatches(updatedMatches);

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Suppression match',
      //   details: { match_id: matchId, match_name: matchName }
      // });

      toast({ title: "Succès", description: "Match supprimé avec succès" });
      onStatsUpdate();
    } catch (error) {
      console.error('Error deleting match:', error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le match",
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

  const formatLocalDateTime = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Date invalide';
    }
  };

  if (loading) {
    return <LoadingData message="Chargement des matchs..." />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              Gestion des Matchs
              <div className="flex items-center gap-1 text-sm">
                {realtimeConnected ? (
                  <><Wifi className="h-4 w-4 text-green-600" /><span className="text-green-600">Simulation temps réel</span></>
                ) : (
                  <><WifiOff className="h-4 w-4 text-red-600" /><span className="text-red-600">Connexion...</span></>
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
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
                      // onValueChange={(value: 'upcoming' | 'live' | 'finished') => setNewMatch(prev => ({ ...prev, status: value }))}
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
                  <div></div>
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
                  
                  {/* Section Penalty */}
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2 mb-4">
                      <Checkbox
                        id="isPenaltyKick"
                        checked={newMatch.isPenaltyKick}
                        onCheckedChange={(checked) => setNewMatch(prev => ({ ...prev, isPenaltyKick: checked as boolean }))}
                      />
                      <Label htmlFor="isPenaltyKick" className="text-sm font-medium">
                        Match décidé aux tirs au but
                      </Label>
                    </div>
                  </div>
                  
                  {newMatch.isPenaltyKick && (
                    <>
                      <div>
                        <Label>Penalties Domicile</Label>
                        <Input
                          type="number"
                          min="0"
                          value={newMatch.home_penaltyKick}
                          onChange={(e) => setNewMatch(prev => ({ ...prev, home_penaltyKick: e.target.value }))}
                          placeholder="Score aux penalties"
                        />
                      </div>
                      <div>
                        <Label>Penalties Extérieur</Label>
                        <Input
                          type="number"
                          min="0"
                          value={newMatch.away_penaltyKick}
                          onChange={(e) => setNewMatch(prev => ({ ...prev, away_penaltyKick: e.target.value }))}
                          placeholder="Score aux penalties"
                        />
                      </div>
                    </>
                  )}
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
                  <TableCell>{formatLocalDateTime(match.start_time)}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(match.status)}>
                      {match.status === 'upcoming' ? 'À venir' : 
                       match.status === 'live' ? 'En direct' : 'Terminé'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div>
                      {match.home_score} - {match.away_score}
                      {match.isPenaltyKick && match.home_penaltyKick !== null && match.away_penaltyKick !== null && (
                        <div className="text-xs text-gray-500">
                          TAB: {match.home_penaltyKick} - {match.away_penaltyKick}
                        </div>
                      )}
                    </div>
                  </TableCell>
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
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
              <div></div>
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
              
              {/* Section Penalty pour l'édition */}
              <div className="col-span-2">
                <div className="flex items-center space-x-2 mb-4">
                  <Checkbox
                    id="editIsPenaltyKick"
                    checked={editFormData.isPenaltyKick}
                    onCheckedChange={(checked) => setEditFormData(prev => ({ ...prev, isPenaltyKick: checked as boolean }))}
                  />
                  <Label htmlFor="editIsPenaltyKick" className="text-sm font-medium">
                    Match décidé aux tirs au but
                  </Label>
                </div>
              </div>
              
              {editFormData.isPenaltyKick && (
                <>
                  <div>
                    <Label>Penalties Domicile</Label>
                    <Input
                      type="number"
                      min="0"
                      value={editFormData.home_penaltyKick}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, home_penaltyKick: e.target.value }))}
                      placeholder="Score aux penalties"
                    />
                  </div>
                  <div>
                    <Label>Penalties Extérieur</Label>
                    <Input
                      type="number"
                      min="0"
                      value={editFormData.away_penaltyKick}
                      onChange={(e) => setEditFormData(prev => ({ ...prev, away_penaltyKick: e.target.value }))}
                      placeholder="Score aux penalties"
                    />
                  </div>
                </>
              )}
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
              homeTeamId={selectedMatchForEvents.home_team_id || ''}
              awayTeamId={selectedMatchForEvents.away_team_id || ''}
              onEventAdded={onStatsUpdate}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default AdminMatches;