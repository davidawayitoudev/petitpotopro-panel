// components/admin/tournoiCoupons/ViewTournoiCouponDialog.tsx
import React, { useState, useEffect } from 'react';
import { 
  Award, User, DollarSign, TrendingUp, Calendar,
  XCircle, CheckCircle, Clock, Trophy, Users, Target, Shield
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { TournoiCouponDisplay, TournoiCouponState } from '@/data/models/TournoiCoupon';
import { BetStatus } from '@/data/models/TournoiCouponBet';
import playerService from '@/api/services/playerService';
import teamService from '@/api/services/teamService';

// ============================================
// SOUS-COMPOSANTS
// ============================================

const StatusBadge = ({ status }: { status: TournoiCouponState }) => {
  const config = {
    [TournoiCouponState.PENDING]: { 
      label: 'En attente', 
      icon: Clock, 
      className: 'bg-yellow-100 text-yellow-700 border-yellow-200' 
    },
    [TournoiCouponState.WIN]: { 
      label: 'GAGNER', 
      icon: CheckCircle, 
      className: 'bg-green-100 text-green-700 border-green-200' 
    },
    [TournoiCouponState.LOOSE]: { 
      label: 'PERDU', 
      icon: XCircle, 
      className: 'bg-red-100 text-red-700 border-red-200' 
    }
  };
  
  const cfg = config[status] || config[TournoiCouponState.PENDING];
  const Icon = cfg.icon;
  
  return (
    <Badge variant="outline" className={`gap-1.5 px-3 py-1 ${cfg.className}`}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </Badge>
  );
};

const BetStatusBadge = ({ status }: { status: BetStatus }) => {
  const config = {
    [BetStatus.PENDING]: { 
      label: 'En attente', 
      className: 'bg-yellow-100 text-yellow-700 border-yellow-200' 
    },
    [BetStatus.GAGNE]: { 
      label: 'Gagné', 
      className: 'bg-green-100 text-green-700 border-green-200' 
    },
    [BetStatus.PERDU]: { 
      label: 'Perdu', 
      className: 'bg-red-100 text-red-700 border-red-200' 
    }
  };
  
  const cfg = config[status] || config[BetStatus.PENDING];
  
  return (
    <Badge variant="outline" className={`text-xs px-2 py-0.5 ${cfg.className}`}>
      {cfg.label}
    </Badge>
  );
};

// Composant pour afficher une équipe avec son logo
const TeamLogo = ({ team, size = "sm" }: { team: any; size?: "sm" | "xs" }) => {
  if (!team) return null;
  
  const dims = {
    xs: { container: "w-5 h-5", text: "text-[8px]" },
    sm: { container: "w-6 h-6", text: "text-[10px]" }
  };
  
  const dim = dims[size];
  
  const teamName = typeof team === 'object' ? team.name : team;
  const teamLogo = typeof team === 'object' ? team.logo : null;
  
  return (
    <div className="flex items-center gap-1.5">
      {teamLogo ? (
        <img 
          src={teamLogo} 
          alt={teamName} 
          className={`${dim.container} rounded-full object-contain bg-muted/20`}
        />
      ) : (
        <div className={`${dim.container} rounded-full bg-primary/10 flex items-center justify-center`}>
          <span className={`${dim.text} font-bold text-primary`}>
            {teamName?.charAt(0) || '?'}
          </span>
        </div>
      )}
      <span className="text-xs font-medium">{teamName}</span>
    </div>
  );
};

// Composant pour afficher un match avec les deux équipes
const MatchDisplay = ({ match, teamNames }: { match: any; teamNames: Record<string, string> }) => {
  if (!match) return null;
  
  const homeTeam = match.home;
  const awayTeam = match.away;
  
  const homeTeamDisplay = typeof homeTeam === 'object' 
    ? homeTeam 
    : { id: homeTeam, name: teamNames[homeTeam] || homeTeam };
    
  const awayTeamDisplay = typeof awayTeam === 'object' 
    ? awayTeam 
    : { id: awayTeam, name: teamNames[awayTeam] || awayTeam };
  
  return (
    <div className="flex items-center gap-3 bg-muted/10 rounded-lg px-3 py-2">
      <TeamLogo team={homeTeamDisplay} size="xs" />
      <span className="text-xs font-semibold text-muted-foreground">VS</span>
      <TeamLogo team={awayTeamDisplay} size="xs" />
    </div>
  );
};

// Composant pour afficher les options sélectionnées avec les noms des joueurs/équipes
const SelectedOptionsDisplay = ({ bet, teamNames, playerNames }: { 
  bet: any; 
  teamNames: Record<string, string>;
  playerNames: Record<string, string>;
}) => {
  const isUUID = (key: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);

  const getOptionLabel = (key: string, betItem: any): string => {
    const category: string = betItem.bet?.category || '';

    if (isUUID(key)) {
      // Catégories joueur → résoudre dans playerNames
      if (
        category === 'COMPETITION_TOP_SCORER' ||
        category === 'COMPETITION_TOP_ASSIST' ||
        category === 'MATCH_GOAL_SCORER'
      ) {
        return playerNames[key] || key;
      }

      // Catégorie vainqueur compétition → résoudre dans teamNames
      if (category === 'COMPETITION_WINNER') {
        return teamNames[key] || key;
      }

      // Équipe qualifiée → chercher d'abord dans le match, puis le cache
      if (category === 'MATCH_TEAM_QUALIFY') {
        if (betItem.bet?.match) {
          if (key === betItem.bet.match.home?.id) return betItem.bet.match.home?.name || 'Domicile';
          if (key === betItem.bet.match.away?.id) return betItem.bet.match.away?.name || 'Extérieur';
        }
        return teamNames[key] || key;
      }

      // Fallback générique : joueur d'abord, équipe ensuite
      return playerNames[key] || teamNames[key] || key;
    }

    // Labels standards (non-UUID)
    const standardLabels: Record<string, string> = {
      '1': 'Domicile',
      'X': 'Nul',
      '2': 'Extérieur',
      'yes': 'Oui',
      'no': 'Non',
      'home': 'Domicile',
      'away': 'Extérieur',
      'over_0.5': 'Oui (plus de 0.5)',
      'under_0.5': 'Non (moins de 0.5)',
      'V1': 'Domicile',
      'V2': 'Extérieur',
      'N': 'Nul'
    };

    return standardLabels[key] ?? teamNames[key] ?? key;
  };

  return (
    <div className="space-y-1">
      {bet.selectedOptionsList.map((opt: any) => (
        <div key={opt.key} className="flex items-center justify-between bg-muted/10 rounded px-2 py-1">
          <span className="font-medium">
            {getOptionLabel(opt.key, bet)}
          </span>
          <span className="text-primary font-semibold">{opt.value.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
};

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

interface ViewTournoiCouponDialogProps {
  isOpen: boolean;
  onClose: () => void;
  coupon: TournoiCouponDisplay | null;
}

const ViewTournoiCouponDialog = ({ isOpen, onClose, coupon }: ViewTournoiCouponDialogProps) => {
  const [teamNames, setTeamNames] = useState<Record<string, string>>({});
  const [playerNames, setPlayerNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (coupon && isOpen) {
      loadEntityNames();
    }
  }, [coupon, isOpen]);

  const loadEntityNames = async () => {
    if (!coupon) return;
    
    setLoading(true);
    const teamIds = new Set<string>();
    const playerIds = new Set<string>();

    try {
      coupon.tournoiCouponBets?.forEach(tcBet => {
        const bet = tcBet.bet;
        const category: string = bet?.category || '';
        
        // Collecter les IDs des équipes depuis le match
        if (bet?.match) {
          if (bet.match.home?.id) teamIds.add(bet.match.home.id);
          else if (typeof bet.match.home === 'string') teamIds.add(bet.match.home);
          
          if (bet.match.away?.id) teamIds.add(bet.match.away.id);
          else if (typeof bet.match.away === 'string') teamIds.add(bet.match.away);
        }

        // Collecter les IDs depuis les options sélectionnées selon la catégorie
        Object.keys(tcBet.selectedOptions).forEach(key => {
          if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) return;

          if (
            category === 'COMPETITION_TOP_SCORER' ||
            category === 'COMPETITION_TOP_ASSIST' ||
            category === 'MATCH_GOAL_SCORER'
          ) {
            // UUID dans ces catégories = joueur
            playerIds.add(key);
          } else if (category === 'COMPETITION_WINNER') {
            // UUID dans cette catégorie = équipe
            teamIds.add(key);
          } else {
            // Cas ambigus (MATCH_TEAM_QUALIFY, etc.) : tenter les deux
            teamIds.add(key);
            playerIds.add(key);
          }
        });

        // Joueurs listés dans le match (MATCH_GOAL_SCORER)
        if (category === 'MATCH_GOAL_SCORER') {
          bet.match?.home?.joueurs?.forEach((j: any) => { if (j.id) playerIds.add(j.id); });
          bet.match?.away?.joueurs?.forEach((j: any) => { if (j.id) playerIds.add(j.id); });
        }
      });

      console.log('Team IDs to load:', Array.from(teamIds));
      console.log('Player IDs to load:', Array.from(playerIds));

      // Charger les équipes
      const teamNamesMap: Record<string, string> = {};
      await Promise.all(
        Array.from(teamIds).map(async (id) => {
          try {
            const team = await teamService.getTeamById(id);
            teamNamesMap[id] = team.name || id;
          } catch {
            teamNamesMap[id] = id;
          }
        })
      );
      setTeamNames(teamNamesMap);

      // Charger les joueurs
      const playerNamesMap: Record<string, string> = {};
      await Promise.all(
        Array.from(playerIds).map(async (id) => {
          try {
            const player = await playerService.getPlayerById(id);
            playerNamesMap[id] = `${player.firstname} ${player.lastname}`.trim() || id;
          } catch {
            playerNamesMap[id] = id;
          }
        })
      );
      setPlayerNames(playerNamesMap);
    } catch (error) {
      console.error('Erreur lors du chargement des noms:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!coupon) return null;

  const categoryLabels: Record<string, string> = {
    'MATCH_RESULT': 'Résultat match',
    'BOTH_TEAMS_SCORE': 'Les deux équipes marquent',
    'MATCH_GOAL_SCORER': 'Buteur',
    'MATCH_TEAM_QUALIFY': 'Équipe qualifiée',
    'FIRST_HALF_RESULT': 'Résultat 1ère mi-temps',
    'SECOND_HALF_RESULT': 'Résultat 2ème mi-temps',
    'COMPETITION_WINNER': 'Vainqueur compétition',
    'COMPETITION_TOP_SCORER': 'Meilleur buteur',
    'COMPETITION_TOP_ASSIST': 'Meilleur passeur',
    'YELLOW_CARD': 'Carton jaune',
    'RED_CARD': 'Carton rouge'
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-primary" />
            Détails du coupon tournoi #{coupon.id.slice(0, 8)}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 pt-4">
          {/* Informations générales */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <User className="w-3.5 h-3.5" />
                Utilisateur
              </div>
              <p className="font-semibold text-foreground">{coupon.userName}</p>
              <p className="text-xs text-muted-foreground">{coupon.userPhone}</p>
            </div>

            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <DollarSign className="w-3.5 h-3.5" />
                Mise
              </div>
              <p className="font-semibold text-foreground">{coupon.amountFormatted}</p>
            </div>

            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <TrendingUp className="w-3.5 h-3.5" />
                Cote totale
              </div>
              <p className="font-semibold text-foreground">{coupon.totalOddsFormatted}</p>
            </div>

            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Award className="w-3.5 h-3.5" />
                Gains
              </div>
              <p className="font-semibold text-foreground">{coupon.gainsFormatted}</p>
              {coupon.isPaid && (
                <Badge variant="outline" className="mt-1 bg-green-50 text-green-700 text-[10px]">
                  Payé
                </Badge>
              )}
            </div>
          </div>

          {/* Statut et date */}
          <div className="flex items-center justify-between bg-muted/20 rounded-lg p-3">
            <div className="flex items-center gap-3">
              <StatusBadge status={coupon.etat} />
              {coupon.isPaid && (
                <Badge variant="outline" className="bg-green-100 text-green-700">
                  Payé
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              {coupon.dateFormatted}
            </div>
          </div>

          {/* Liste des paris */}
          <div>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <span className="w-1 h-5 bg-primary rounded-full" />
              Paris sélectionnés ({coupon.tournoiCouponBets.length})
              {loading && <span className="text-xs text-muted-foreground">(Chargement des noms...)</span>}
            </h3>

            <div className="space-y-3">
              {coupon.tournoiCouponBets.map((bet, index) => {
                const match = bet.bet?.match;

                return (
                  <div key={bet.id || index} className="border border-border rounded-lg overflow-hidden">
                    {/* En-tête du bet */}
                    <div className="bg-muted/20 px-4 py-2 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-muted-foreground">#{index + 1}</span>
                        <BetStatusBadge status={bet.status} />
                      </div>
                      <span className="text-sm font-semibold text-primary">
                        Cote: {bet.selectedOdds.toFixed(2)}
                      </span>
                    </div>

                    {/* Détails du bet */}
                    <div className="p-4 space-y-3">
                      {/* Match avec logos */}
                      {match && (
                        <div className="flex items-start gap-2 text-sm">
                          <span className="text-muted-foreground min-w-24 flex items-center gap-1">
                            <Trophy className="w-3.5 h-3.5" />
                            Match:
                          </span>
                          <MatchDisplay match={match} teamNames={teamNames} />
                        </div>
                      )}

                      {/* Catégorie */}
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-muted-foreground min-w-24 flex items-center gap-1">
                          <Target className="w-3.5 h-3.5" />
                          Catégorie:
                        </span>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                          {categoryLabels[bet.bet?.category] || bet.bet?.category}
                        </Badge>
                      </div>

                      {/* Options sélectionnées avec noms */}
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-muted-foreground min-w-24 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          Sélections:
                        </span>
                        <div className="flex-1">
                          <SelectedOptionsDisplay 
                            bet={bet} 
                            teamNames={teamNames}
                            playerNames={playerNames}
                          />
                        </div>
                      </div>

                      {/* Détails supplémentaires si disponibles */}
                      {bet.status !== BetStatus.PENDING && (
                        <div className="mt-2 pt-2 border-t border-border">
                          <span className="text-xs text-muted-foreground">
                            Statut du pari: {bet.statusLabel}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewTournoiCouponDialog;