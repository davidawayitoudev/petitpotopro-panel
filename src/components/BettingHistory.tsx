import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWallet } from '@/contexts/WalletContext';
import { History, TrendingUp, TrendingDown, Clock } from 'lucide-react';

export function BettingHistory() {
  const { bets } = useWallet();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'won':
        return <Badge className="bg-green-500/20 text-green-600 border-green-500/30">Gagné</Badge>;
      case 'lost':
        return <Badge variant="destructive">Perdu</Badge>;
      default:
        return <Badge variant="secondary">En attente</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'won':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'lost':
        return <TrendingDown className="h-4 w-4 text-destructive" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getBetTypeText = (bet: any) => {
    switch (bet.betType) {
      case '1':
        return bet.homeTeam;
      case 'X':
        return 'Match nul';
      case '2':
        return bet.awayTeam;
      default:
        return 'Inconnu';
    }
  };

  if (bets.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Historique des paris
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Aucun pari placé pour le moment</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Historique des paris
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {bets.map((bet) => (
          <div
            key={bet.id}
            className="border rounded-lg p-3 bg-secondary/10"
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <p className="font-medium text-sm">{bet.homeTeam} vs {bet.awayTeam}</p>
                <p className="text-xs text-muted-foreground">
                  Choix: {getBetTypeText(bet)} (Cote: {bet.odds})
                </p>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(bet.status)}
                {getStatusBadge(bet.status)}
              </div>
            </div>
            
            <div className="flex justify-between items-center text-sm">
              <div className="flex gap-4">
                <span className="text-muted-foreground">
                  Mise: {bet.amount.toLocaleString()} FCFA
                </span>
                <span className="text-muted-foreground">
                  Gain potentiel: {Math.round(bet.potentialWin).toLocaleString()} FCFA
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {bet.placedAt.toLocaleDateString('fr-FR')}
              </span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}