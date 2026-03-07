import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useWallet } from '@/contexts/WalletContext';
import { History, TrendingUp, TrendingDown, Clock, Layers } from 'lucide-react';

export function BettingHistory() {
  const { bets, combo_bets } = useWallet();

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
        return bet.homeTeam || 'Équipe domicile';
      case 'X':
        return 'Match nul';
      case '2':
        return bet.awayTeam || 'Équipe extérieure';
      default:
        return 'Inconnu';
    }
  };

  // Combiner et trier tous les paris par date
  const allBets = [
    ...bets.map(bet => ({ ...bet, type: 'simple' })),
    ...(combo_bets || []).map(combo => ({ ...combo, type: 'combo' }))
  ].sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());

  if (allBets.length === 0) {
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

  const renderSimpleBet = (bet: any) => (
    <div
      key={`simple-${bet.id}`}
      className="border rounded-lg p-3 bg-secondary/10"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <p className="font-medium text-sm">
            {bet.homeTeam || 'Équipe A'} vs {bet.awayTeam || 'Équipe B'}
          </p>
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
            Mise: {bet.amount?.toLocaleString() || 0} FCFA
          </span>
          <span className="text-muted-foreground">
            Gain potentiel: {Math.round(bet.potentialWin || 0).toLocaleString()} FCFA
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {bet.placedAt?.toLocaleDateString?.('fr-FR') || 'Date inconnue'}
        </span>
      </div>
    </div>
  );

  const renderComboBet = (combo: any) => (
    <div
      key={`combo-${combo.id}`}
      className="border rounded-lg p-3 bg-blue-50/50 dark:bg-blue-950/20"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Layers className="h-4 w-4 text-blue-600" />
            <p className="font-medium text-sm text-blue-700 dark:text-blue-300">
              Paris Combiné ({combo.selections?.length || 0} sélections)
            </p>
          </div>
          <div className="space-y-1">
            {combo.selections?.map((selection: any, index: number) => (
              <p key={index} className="text-xs text-muted-foreground ml-6">
                {selection.homeTeam || 'Équipe A'} vs {selection.awayTeam || 'Équipe B'} - {getBetTypeText(selection)} (Cote: {selection.odds})
              </p>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-1 ml-6">
            Cote totale: {combo.totalOdds?.toFixed(2)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {getStatusIcon(combo.status)}
          {getStatusBadge(combo.status)}
        </div>
      </div>
      
      <div className="flex justify-between items-center text-sm">
        <div className="flex gap-4">
          <span className="text-muted-foreground">
            Mise: {combo.amount?.toLocaleString() || 0} FCFA
          </span>
          <span className="text-muted-foreground">
            Gain potentiel: {Math.round(combo.potentialWin || 0).toLocaleString()} FCFA
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {combo.placedAt?.toLocaleDateString?.('fr-FR') || 'Date inconnue'}
        </span>
      </div>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Historique des paris
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {allBets.map((bet) => 
          bet.type === 'combo' ? renderComboBet(bet) : renderSimpleBet(bet)
        )}
      </CardContent>
    </Card>
  );
}