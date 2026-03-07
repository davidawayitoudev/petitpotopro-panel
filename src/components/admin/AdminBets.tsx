import React, { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Filter } from 'lucide-react';

// Types
interface Match {
  home_team: string;
  away_team: string;
}

interface ComboBetLine {
  id: string;
  match_id: string;
  prediction: string;
  odds: number;
  matches?: Match;
}

interface ComboBet {
  id: string;
  user_id: string;
  amount: number;
  total_odds: number;
  potential_win: number;
  status: 'pending' | 'won' | 'lost';
  created_at: string;
  auto_validated?: boolean;
  combo_bet_lines?: ComboBetLine[];
}

interface UserProfile {
  user_id: string;
  phone: string;
}

interface AdminBetsProps {
  onStatsUpdate: () => void;
}

// Données constantes pour les paris combinés
const MOCK_COMBO_BETS: ComboBet[] = [
  {
    id: 'cb1',
    user_id: 'user1',
    amount: 5000,
    total_odds: 3.5,
    potential_win: 17500,
    status: 'won',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 heures
    auto_validated: true,
    combo_bet_lines: [
      {
        id: 'line1',
        match_id: 'm1',
        prediction: '1',
        odds: 1.8,
        matches: { home_team: 'PSG', away_team: 'OM' }
      },
      {
        id: 'line2',
        match_id: 'm2',
        prediction: 'X',
        odds: 2.1,
        matches: { home_team: 'Lyon', away_team: 'Lille' }
      }
    ]
  },
  {
    id: 'cb2',
    user_id: 'user2',
    amount: 3000,
    total_odds: 4.2,
    potential_win: 12600,
    status: 'pending',
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes
    combo_bet_lines: [
      {
        id: 'line3',
        match_id: 'm3',
        prediction: '2',
        odds: 2.5,
        matches: { home_team: 'Monaco', away_team: 'Nice' }
      },
      {
        id: 'line4',
        match_id: 'm4',
        prediction: '1',
        odds: 1.9,
        matches: { home_team: 'Rennes', away_team: 'Nantes' }
      }
    ]
  },
  {
    id: 'cb3',
    user_id: 'user1',
    amount: 10000,
    total_odds: 2.8,
    potential_win: 28000,
    status: 'lost',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 jour
    auto_validated: true,
    combo_bet_lines: [
      {
        id: 'line5',
        match_id: 'm5',
        prediction: 'X',
        odds: 3.2,
        matches: { home_team: 'Lens', away_team: 'Brest' }
      },
      {
        id: 'line6',
        match_id: 'm6',
        prediction: '1',
        odds: 1.5,
        matches: { home_team: 'Marseille', away_team: 'Toulouse' }
      },
      {
        id: 'line7',
        match_id: 'm7',
        prediction: '2',
        odds: 2.1,
        matches: { home_team: 'Angers', away_team: 'Reims' }
      }
    ]
  },
  {
    id: 'cb4',
    user_id: 'user3',
    amount: 2000,
    total_odds: 5.0,
    potential_win: 10000,
    status: 'pending',
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 minutes
    combo_bet_lines: [
      {
        id: 'line8',
        match_id: 'm8',
        prediction: '1',
        odds: 2.2,
        matches: { home_team: 'Bordeaux', away_team: 'Metz' }
      },
      {
        id: 'line9',
        match_id: 'm9',
        prediction: 'X',
        odds: 3.0,
        matches: { home_team: 'Strasbourg', away_team: 'Clermont' }
      }
    ]
  },
  {
    id: 'cb5',
    user_id: 'user2',
    amount: 15000,
    total_odds: 2.1,
    potential_win: 31500,
    status: 'won',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 jours
    auto_validated: false,
    combo_bet_lines: [
      {
        id: 'line10',
        match_id: 'm10',
        prediction: '1',
        odds: 1.4,
        matches: { home_team: 'PSG', away_team: 'Lorient' }
      },
      {
        id: 'line11',
        match_id: 'm11',
        prediction: '2',
        odds: 2.3,
        matches: { home_team: 'Lyon', away_team: 'Rennes' }
      }
    ]
  }
];

// Données constantes pour les utilisateurs
const MOCK_USERS: UserProfile[] = [
  { user_id: 'user1', phone: '+228 90 00 00 01' },
  { user_id: 'user2', phone: '+228 90 00 00 02' },
  { user_id: 'user3', phone: '+228 90 00 00 03' },
  { user_id: 'user4', phone: '+228 90 00 00 04' },
  { user_id: 'user5', phone: '+228 90 00 00 05' }
];

// Clé pour le stockage local
const COMBO_BETS_STORAGE_KEY = 'admin_combo_bets';

export const AdminBets: React.FC<AdminBetsProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [comboBets, setComboBets] = useState<ComboBet[]>([]);
  const [users] = useState<UserProfile[]>(MOCK_USERS);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    status: 'all',
    user_id: 'all',
  });

  useEffect(() => {
    loadData();
  }, []);

  // Fonction pour récupérer les paris depuis le localStorage
  const getStoredComboBets = (): ComboBet[] => {
    try {
      const stored = localStorage.getItem(COMBO_BETS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      // Si pas de données stockées, utiliser les données mockées
      localStorage.setItem(COMBO_BETS_STORAGE_KEY, JSON.stringify(MOCK_COMBO_BETS));
      return MOCK_COMBO_BETS;
    } catch (error) {
      console.error('Error reading combo bets from localStorage:', error);
      return MOCK_COMBO_BETS;
    }
  };

  // Fonction pour sauvegarder les paris dans le localStorage
  const saveComboBets = (bets: ComboBet[]) => {
    try {
      localStorage.setItem(COMBO_BETS_STORAGE_KEY, JSON.stringify(bets));
    } catch (error) {
      console.error('Error saving combo bets to localStorage:', error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Simuler un délai de chargement
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const storedBets = getStoredComboBets();
      setComboBets(storedBets);
      
      // Notifier le parent que les stats sont mises à jour
      onStatsUpdate();
      
    } catch (error) {
      console.error('Error loading combo bets data:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données des paris combinés',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour mettre à jour le statut d'un pari (simulation admin)
  const updateBetStatus = (betId: string, newStatus: 'pending' | 'won' | 'lost') => {
    const updatedBets = comboBets.map(bet => 
      bet.id === betId ? { ...bet, status: newStatus, auto_validated: false } : bet
    );
    
    setComboBets(updatedBets);
    saveComboBets(updatedBets);
    
    toast({
      title: 'Statut mis à jour',
      description: `Le pari ${betId} est maintenant ${getBetResultText(newStatus)}`,
    });
    
    onStatsUpdate();
  };

  const getUserPhone = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user?.phone || 'N/A';
  };

  const getBetResultBadgeVariant = (result: string) => {
    switch (result) {
      case 'won': return 'default';
      case 'lost': return 'destructive';
      case 'pending': return 'secondary';
      default: return 'outline';
    }
  };

  const getBetResultText = (result: string) => {
    switch (result) {
      case 'won': return 'Gagné';
      case 'lost': return 'Perdu';
      case 'pending': return 'En attente';
      default: return result;
    }
  };

  const formatLocalDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  // Filtrage des paris combinés
  const filteredComboBets = comboBets.filter(bet => {
    if (filter.status !== 'all' && bet.status !== filter.status) return false;
    if (filter.user_id !== 'all' && bet.user_id !== filter.user_id) return false;
    return true;
  });

  // Statistiques des paris combinés
  const stats = {
    total: comboBets.length,
    pending: comboBets.filter(b => b.status === 'pending').length,
    won: comboBets.filter(b => b.status === 'won').length,
    lost: comboBets.filter(b => b.status === 'lost').length,
  };

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-pulse text-muted-foreground">
          Chargement des paris combinés...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistiques des paris combinés */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-sm text-muted-foreground">Total des paris combinés</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <p className="text-sm text-muted-foreground">En attente</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{stats.won}</div>
            <p className="text-sm text-muted-foreground">Gagnés</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">{stats.lost}</div>
            <p className="text-sm text-muted-foreground">Perdus</p>
          </CardContent>
        </Card>
      </div>

      {/* Gestion des paris combinés */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Gestion des Paris Combinés</span>
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4" />
              <span className="text-sm">Filtres:</span>
              <Select
                value={filter.status}
                onValueChange={value => setFilter(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="won">Gagnés</SelectItem>
                  <SelectItem value="lost">Perdus</SelectItem>
                </SelectContent>
              </Select>
              
              <Select
                value={filter.user_id}
                onValueChange={value => setFilter(prev => ({ ...prev, user_id: value }))}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Utilisateur" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les utilisateurs</SelectItem>
                  {users.map(user => (
                    <SelectItem key={user.user_id} value={user.user_id}>
                      {user.phone || user.user_id.slice(0, 8)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Matchs & Prédictions</TableHead>
                <TableHead>Mise</TableHead>
                <TableHead>Cote Totale</TableHead>
                <TableHead>Gain Potentiel</TableHead>
                <TableHead>Résultat</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Type Validation</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredComboBets.map(bet => (
                <TableRow key={bet.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span>{getUserPhone(bet.user_id)}</span>
                      <span className="text-sm text-muted-foreground">{bet.user_id.slice(0, 8)}...</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {bet.combo_bet_lines?.map((line: any, idx: number) => (
                        <div key={idx} className="text-sm p-2 bg-gray-50 rounded">
                          <div className="font-medium">
                            {line.matches?.home_team} vs {line.matches?.away_team}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {line.prediction === '1'
                              ? 'Victoire Domicile'
                              : line.prediction === '2'
                              ? 'Victoire Extérieur'
                              : line.prediction === 'X'
                              ? 'Match Nul'
                              : line.prediction} - Cote: {line.odds}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{bet.amount.toLocaleString()} FCFA</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{bet.total_odds?.toFixed(2)}</span>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium text-green-600">
                      {(bet.potential_win || (bet.amount * bet.total_odds)).toFixed(0)} FCFA
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getBetResultBadgeVariant(bet.status)}>
                      {getBetResultText(bet.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatLocalDate(bet.created_at)}</TableCell>
                  <TableCell>
                    {bet.status !== 'pending' && (
                      <Badge variant={bet.auto_validated ? 'secondary' : 'outline'} className="text-xs">
                        {bet.auto_validated ? 'Auto' : 'Manuel'}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {bet.status === 'pending' && (
                      <div className="flex gap-1">
                        <button
                          onClick={() => updateBetStatus(bet.id, 'won')}
                          className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => updateBetStatus(bet.id, 'lost')}
                          className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                        >
                          ✗
                        </button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {filteredComboBets.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Aucun pari combiné trouvé avec les filtres actuels
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};