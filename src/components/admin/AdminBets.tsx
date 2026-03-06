import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Filter } from 'lucide-react';
import { formatTogoLocalDate } from '@/lib/dateUtils';

interface AdminBetsProps {
  onStatsUpdate: () => void;
}

export const AdminBets: React.FC<AdminBetsProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [comboBets, setComboBets] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    status: 'all',
    user_id: 'all',
  });

  useEffect(() => {
    loadData();
  }, []);

  // Chargement des données - uniquement paris combinés
  const loadData = async () => {
    try {
      setLoading(true);

      const [comboBetsResult, usersResult] = await Promise.all([
        api.get('/coupon-bets'),
        api.get('/users')
      ]);

      if (comboBetsResult.status !== 200) throw new Error('Failed to load combo bets');
      if (usersResult.status !== 200) throw new Error('Failed to load users');

      setComboBets(comboBetsResult.data || []);
      setUsers(usersResult.data || []);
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
    return <div className="p-6 text-center">Chargement des paris combinés...</div>;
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
                    <span className="font-medium">{bet.amount} FCFA</span>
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
                  <TableCell>{formatTogoLocalDate(bet.created_at)}</TableCell>
                  <TableCell>
                    {bet.status !== 'pending' && (
                      <Badge variant={bet.auto_validated ? 'secondary' : 'outline'} className="text-xs">
                        {bet.auto_validated ? 'Auto' : 'Manuel'}
                      </Badge>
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