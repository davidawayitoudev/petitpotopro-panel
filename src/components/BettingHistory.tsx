import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Filter, ChevronRight, Clock, ArrowDownLeft, Ticket, 
  Receipt, History, Info, CheckCircle2, XCircle, Layers
} from 'lucide-react';
import MatchEvents from '@/components/MatchEvents';
import { Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

// 👈 NOUVEAU : On reçoit les coupons depuis Bets.tsx
export function BettingHistory({ coupons = [], loading = false, allPlayers = [], allTeams = [] }: { coupons?: any[], loading?: boolean, allPlayers?: any[], allTeams?: any[] }) {
  const [filter, setFilter] = useState<'all' | 'won' | 'lost' | 'pending'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBet, setSelectedBet] = useState<any | null>(null);
  const [viewMatchEvents, setViewMatchEvents] = useState<string | null>(null);
  const [deletedBetIds, setDeletedBetIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  // Normalisation des données pour l'affichage avec la structure de David
  const allBets = coupons.map((coupon: any) => {
    const isCombo = coupon.couponBets?.length > 1;
    
    const backendEtat = coupon.etat?.toUpperCase() || 'PENDING';
    let status = 'pending';
    if (backendEtat === 'GAGNER' || backendEtat === 'WON') status = 'won';
    if (backendEtat === 'PERDU' || backendEtat === 'LOST') status = 'lost';

    return {
      id: coupon.id,
      type: isCombo ? 'combo' : 'simple',
      amount: Number(coupon.amount) || 0,
      totalOdds: Number(coupon.totalOdds) || 1,
      potentialWin: Number(coupon.gains) || 0,
      status: status,
      placedAt: coupon.createdAt || new Date().toISOString(),
      isGoldenCard: coupon.isGoldenCard,
      selections: (coupon.couponBets || []).map((cb: any) => {
        
        // Trouver la prédiction (ex: "V1", "X")
        let options = cb.selectedOptions;
        if (typeof options === 'string') {
          try { options = JSON.parse(options); } catch(e) { options = {}; }
        }
        
        const predictionKey = (options ? Object.keys(options)[0] : null) || cb.type || 'N/A';
        const oddsValue = (options ? Object.values(options)[0] : null) || cb.odd || 1;
        const category = cb.bet?.category || cb.category;

        // Extraction des infos du match
        const matchData = cb.bet?.match || cb.match || {};
        const homeTeam = matchData.home?.name || 'Équipe 1';
        const awayTeam = matchData.away?.name || 'Équipe 2';
        const homeLogo = matchData.home?.logo;
        const awayLogo = matchData.away?.logo;
        
        let matchStatus = 'pending';
        if (matchData.etat === 'TERMINE' || matchData.etat === 'FINISHED') matchStatus = 'finished';
        else if (matchData.etat === 'EN_COURS' || matchData.etat === 'LIVE') matchStatus = 'live';

        return {
          matchId: matchData.id || cb.id,
          homeTeam: homeTeam,
          awayTeam: awayTeam,
          homeLogo: homeLogo,
          awayLogo: awayLogo,
          betType: predictionKey,
          category: category,
          odds: oddsValue,
          matchStatus: matchStatus,
          homeScore: matchData.scores?.home,
          awayScore: matchData.scores?.away,
          startTime: matchData.date || coupon.createdAt
        };
      })
    };
  }).sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime());

  const filteredBets = allBets.filter(bet => {
    if (deletedBetIds.has(bet.id)) return false;
    if (filter === 'all') return true;
    return bet.status === filter;
  });

  const handleDeleteBet = async (e: React.MouseEvent, id: string, isGoldenCard: boolean) => {
    e.stopPropagation();
    if (!window.confirm('Voulez-vous vraiment supprimer ce ticket de votre historique ?')) return;
    
    try {
      if (isGoldenCard) {
        await api.delete(`/tournoi-coupons/${id}`);
      } else {
        await api.delete(`/coupons/${id}`);
      }
      setDeletedBetIds(prev => new Set(prev).add(id));
      toast({ title: "Succès", description: "Le ticket a été supprimé." });
    } catch (error) {
      toast({ title: "Erreur", description: "Impossible de supprimer ce ticket.", variant: "destructive" });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'won': return 'text-green-600 bg-green-50 border-green-100';
      case 'lost': return 'text-red-600 bg-red-50 border-red-100';
      case 'pending': return 'text-orange-600 bg-orange-50 border-orange-100';
      default: return 'text-gray-600 bg-gray-50 border-gray-100';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'won': return 'Gagné';
      case 'lost': return 'Perdu';
      case 'pending': return 'En cours';
      default: return status;
    }
  };

  const getPredictionLabel = (prediction: string, category?: string) => {
    const player = allPlayers.find((p: any) => p.id === prediction || p._id === prediction);
    if (player) return `${player.firstname || ''} ${player.lastname || ''}`.trim();

    const team = allTeams.find((t: any) => t.id === prediction || t._id === prediction);
    if (team) return team.name;

    if (category === 'MATCH_GOAL_SCORER' || category === 'COMPETITION_TOP_SCORER') {
      return 'Joueur inconnu';
    }

    if (category === 'COMPETITION_WINNER' || category === 'MATCH_TEAM_QUALIFY') {
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(prediction)
        ? 'Équipe inconnue'
        : prediction;
    }

    switch (prediction) {
      case '1':
      case 'V1': return 'Victoire Domicile (1)';
      case '2':
      case 'V2': return 'Victoire Extérieur (2)';
      case 'X': return 'Match Nul (X)';
      default: return prediction;
    }
  };

  const getMatchResultIcon = (status: string | undefined, prediction: string, homeScore?: number, awayScore?: number) => {
    if (status !== 'finished' || homeScore === undefined || awayScore === undefined) return <Clock className="w-4 h-4 text-gray-400" />;
    
    let won = false;
    if (prediction === '1' && homeScore > awayScore) won = true;
    else if (prediction === '2' && awayScore > homeScore) won = true;
    else if (prediction === 'X' && homeScore === awayScore) won = true;

    return won ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />;
  };

  return (
    <div className="space-y-4">
      {/* Filter Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg">
            <History className="w-4 h-4 text-white" />
          </div>
          <h2 className="font-bold text-gray-900 text-lg">Historique</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className={`${showFilters ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:text-gray-900'}`}
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-4 h-4" />
          </Button>
          <div className="bg-white px-3 py-1 rounded-full text-xs font-bold text-gray-600 shadow-sm border border-gray-100">
            {filter === 'all' ? 'Tout voir' : getStatusLabel(filter)}
          </div>
        </div>
      </div>

      {/* Filters Row */}
      {showFilters && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2 no-scrollbar animate-in slide-in-from-top-2 duration-200">
          {['all', 'won', 'lost', 'pending'].map((f) => (
            <Badge 
              key={f}
              variant={filter === f ? 'default' : 'outline'} 
              className={`cursor-pointer whitespace-nowrap px-4 py-1.5 ${filter === f ? '' : 'hover:bg-gray-100'}`}
              onClick={() => setFilter(f as any)}
            >
              {f === 'all' ? 'Tout' : getStatusLabel(f)}
            </Badge>
          ))}
        </div>
      )}

      {/* Period Summary */}
      <div className="flex items-center justify-between text-xs text-gray-400 mb-2 px-1">
        <span>Résumé</span>
        <div className="flex items-center gap-1">
          <span>{filteredBets.length} paris</span>
          <ChevronRight className="w-3 h-3" />
        </div>
      </div>

      {/* Feed */}
      <div className="space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-40 bg-white rounded-2xl animate-pulse shadow-sm" />
            ))}
          </div>
        ) : filteredBets.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
            <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Aucun pari trouvé</p>
          </div>
        ) : (
          filteredBets.map((bet) => {
            const finishedCount = bet.selections.filter((line: any) => line.matchStatus === 'finished').length;
            const totalCount = bet.selections.length;

            return (
              <Card 
                key={bet.id} 
                className="border-none shadow-sm hover:shadow-md transition-shadow rounded-2xl overflow-hidden bg-white group cursor-pointer active:scale-[0.98] duration-200"
                onClick={() => setSelectedBet(bet)}
              >
                <CardContent className="p-0">
                  <div className="px-5 py-4 border-b border-gray-50 flex justify-between items-start">
                    <div className="flex gap-3">
                      <div className="bg-gray-100 p-2 rounded-xl h-fit">
                        {bet.type === 'combo' ? <Layers className="w-5 h-5 text-gray-600" /> : <Receipt className="w-5 h-5 text-gray-600" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-gray-900">{bet.type === 'combo' ? 'Combiné' : 'Simple'}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <Badge variant="secondary" className="mb-1 bg-yellow-100 text-yellow-700 hover:bg-yellow-100 border-none rounded-md text-[10px] px-2">
                        Zemoz
                      </Badge>
                      <p className="text-xs text-gray-400">
                        {new Date(bet.placedAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-4">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xs text-gray-500 font-medium">
                        {totalCount} événement{totalCount > 1 ? 's' : ''}
                      </span>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {finishedCount}/{totalCount} terminés
                      </span>
                    </div>
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <p className="text-xs text-gray-400 mb-0.5">Cote totale</p>
                        <p className="font-bold text-gray-900 text-lg">{bet.totalOdds.toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400 mb-0.5">Mise</p>
                        <p className="font-bold text-gray-900 text-lg">{bet.amount.toLocaleString()} F</p>
                      </div>
                    </div>

                    {bet.status !== 'lost' && (
                      <div className="flex justify-between items-center pt-3 border-t border-gray-50">
                        <p className="text-xs font-medium text-gray-500">
                          {bet.status === 'won' ? 'Gain' : 'Gain potentiel'}
                        </p>
                        <p className={`font-bold text-lg ${bet.status === 'won' ? 'text-green-600' : 'text-gray-900'}`}>
                          {(bet.potentialWin).toLocaleString()} F
                        </p>
                      </div>
                    )}

                    <div className="mt-4 pt-3 border-t border-gray-50 flex justify-center">
                       <Badge className={`w-full justify-center py-1 ${getStatusColor(bet.status)}`}>
                        {getStatusLabel(bet.status)}
                      </Badge>
                    </div>
                  </div>

                  {bet.status === 'lost' && (
                    <div className="bg-blue-50 px-5 py-3 flex items-center justify-between cursor-pointer hover:bg-blue-100 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="bg-blue-100 p-1.5 rounded-full">
                          <ArrowDownLeft className="w-3 h-3 text-blue-600" />
                        </div>
                        <p className="text-xs font-bold text-blue-700">
                          Pas de chance ? Récupérez votre argent
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-blue-400" />
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Detailed Ticket Dialog */}
      <Dialog open={!!selectedBet} onOpenChange={(open) => !open && setSelectedBet(null)}>
        <DialogContent className="max-w-md rounded-3xl p-0 overflow-hidden bg-background border-none max-h-[90vh] overflow-y-auto">
          {selectedBet && (
            <div className="flex flex-col">
              <div className="bg-white p-6 pb-8 rounded-b-[2rem] shadow-sm relative z-10">
                <DialogHeader className="mb-6">
                  <DialogTitle className="flex items-center justify-between">
                    <span className="text-xl font-bold">Détails du Ticket</span>
                    <Badge className={getStatusColor(selectedBet.status)}>{getStatusLabel(selectedBet.status)}</Badge>
                  </DialogTitle>
                  <p className="text-xs text-gray-400">
                    Placé le {new Date(selectedBet.placedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <p className="text-xs text-gray-400 mb-1">Mise totale</p>
                    <p className="font-bold text-lg text-gray-900">{selectedBet.amount.toLocaleString()} F</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-2xl">
                    <p className="text-xs text-gray-400 mb-1">Cote totale</p>
                    <p className="font-bold text-lg text-gray-900">{selectedBet.totalOdds.toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-green-50 rounded-2xl border border-green-100">
                  <span className="text-sm font-medium text-green-800">Gain Potentiel</span>
                  <span className="text-xl font-bold text-green-700">{(selectedBet.potentialWin).toLocaleString()} F</span>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <Ticket className="w-4 h-4" />
                  Sélections ({selectedBet.selections.length})
                </h3>
                
                 {selectedBet.selections.map((line: any, idx: number) => {
                let isWinner = line.category === 'COMPETITION_WINNER';
                let isScorer = line.category === 'COMPETITION_TOP_SCORER';
                
                if (!line.category && selectedBet.isGoldenCard) {
                  const isPlayer = allPlayers.some((p: any) => p.id === line.betType || p._id === line.betType);
                  if (isPlayer) isScorer = true;
                  else isWinner = true;
                }

                return selectedBet.isGoldenCard ? (
                  <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm border border-emerald-100 relative overflow-hidden mb-3">
                    <div className="absolute -right-4 -top-4 opacity-5 text-6xl">
                      {isWinner ? '🏆' : '⚽'}
                    </div>
                    <div className="flex justify-between items-center mb-3 relative z-10">
                      <div className="flex items-center gap-3 font-bold text-sm text-gray-900">
                        <div className="bg-emerald-50 w-10 h-10 rounded-full flex items-center justify-center text-emerald-600 text-lg shadow-inner">
                          {isWinner ? '🏆' : '⚽'}
                        </div>
                        <span className="text-base">{isWinner ? 'Vainqueur du Tournoi' : 'Meilleur Buteur'}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-sm p-4 bg-gray-50 rounded-xl border border-gray-100 relative z-10">
                      <span className="text-gray-500 font-medium">Votre choix :</span>
                      <div className="flex items-center gap-3">
                        <span className="font-black text-gray-900 text-base uppercase text-right">{getPredictionLabel(line.betType, line.category)}</span>
                        <Badge className="font-mono bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-none text-sm px-2 py-0.5 shadow-sm">{Number(line.odds).toFixed(2)}</Badge>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-50 flex justify-between items-center text-[11px] font-bold text-gray-400 uppercase tracking-widest relative z-10">
                      <span>{line.matchStatus === 'finished' ? 'Tournoi Terminé' : 'En Attente du résultat'}</span>
                    </div>
                  </div>
                ) : (
                  <div key={idx} className="bg-white p-4 rounded-2xl shadow-sm mb-3">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2 font-bold text-sm text-gray-900 flex-1">
                        {line.homeLogo ? (
                          <img src={line.homeLogo} alt={line.homeTeam} className="w-5 h-5 rounded-full object-contain bg-gray-50" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">{line.homeTeam?.charAt(0)}</div>
                        )}
                        <span className="truncate max-w-[100px]">{line.homeTeam}</span>
                        <span className="text-gray-400 font-black text-xs mx-1">VS</span>
                        <span className="truncate max-w-[100px]">{line.awayTeam}</span>
                        {line.awayLogo ? (
                          <img src={line.awayLogo} alt={line.awayTeam} className="w-5 h-5 rounded-full object-contain bg-gray-50" />
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[8px]">{line.awayTeam?.charAt(0)}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {(line.matchStatus === 'live' || line.matchStatus === 'finished') && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                            onClick={() => setViewMatchEvents(line.matchId)}
                          >
                            <Info className="w-4 h-4" />
                          </Button>
                        )}
                        {getMatchResultIcon(line.matchStatus || '', line.betType, line.homeScore, line.awayScore)}
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">Votre choix: <span className="font-bold text-gray-900">{getPredictionLabel(line.betType, line.category)}</span></span>
                      <Badge variant="secondary" className="font-mono">{line.odds}</Badge>
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-50 flex justify-between items-center text-[10px] text-gray-400">
                      <span>{line.matchStatus === 'finished' ? 'Terminé' : 'À venir'}</span>
                      {line.homeScore !== undefined && (
                        <span className="font-bold text-gray-900">Score: {line.homeScore} - {line.awayScore}</span>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Match Events Dialog */}
      <Dialog open={!!viewMatchEvents} onOpenChange={(open) => !open && setViewMatchEvents(null)}>
        <DialogContent className="max-w-md rounded-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Événements du match</DialogTitle>
          </DialogHeader>
          {viewMatchEvents && <MatchEvents matchId={viewMatchEvents} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}