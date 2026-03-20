// components/admin/coupons/ViewCouponDialog.tsx
import React from 'react';
import { 
  Award, User, DollarSign, TrendingUp, Calendar,
  XCircle, CheckCircle, Clock 
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { CouponDisplay, CouponState } from '@/data/models/Coupon';
import { BetStatus } from '@/data/models/CouponBet';

// ============================================
// SOUS-COMPOSANTS
// ============================================

const StatusBadge = ({ status }: { status: CouponState }) => {
  const config = {
    [CouponState.PENDING]: { 
      label: 'En attente', 
      icon: Clock, 
      className: 'bg-yellow-100 text-yellow-700 border-yellow-200' 
    },
    [CouponState.WIN]: { 
      label: 'Gagné', 
      icon: CheckCircle, 
      className: 'bg-green-100 text-green-700 border-green-200' 
    },
    [CouponState.LOOSE]: { 
      label: 'Perdu', 
      icon: XCircle, 
      className: 'bg-red-100 text-red-700 border-red-200' 
    }
  };
  
  const cfg = config[status] || config[CouponState.PENDING];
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
  
  return (
    <div className="flex items-center gap-1.5">
      {team.logo ? (
        <img 
          src={team.logo} 
          alt={team.name} 
          className={`${dim.container} rounded-full object-contain bg-muted/20`}
        />
      ) : (
        <div className={`${dim.container} rounded-full bg-primary/10 flex items-center justify-center`}>
          <span className={`${dim.text} font-bold text-primary`}>
            {team.name?.charAt(0) || '?'}
          </span>
        </div>
      )}
      <span className="text-xs font-medium">{team.name}</span>
    </div>
  );
};

// Composant pour afficher un match avec les deux équipes
const MatchDisplay = ({ match }: { match: any }) => {
  if (!match) return null;
  
  const homeTeam = match.home;
  const awayTeam = match.away;
  
  return (
    <div className="flex items-center gap-3 bg-muted/10 rounded-lg px-3 py-2">
      <TeamLogo team={homeTeam} size="xs" />
      <span className="text-xs font-semibold text-muted-foreground">VS</span>
      <TeamLogo team={awayTeam} size="xs" />
    </div>
  );
};

// Fonction pour trouver un joueur par son ID dans les équipes
const findPlayerById = (match: any, playerId: string) => {
  if (!match) return null;
  
  // Chercher dans l'équipe domicile
  const homePlayer = match.home?.joueurs?.find((p: any) => p.id === playerId);
  if (homePlayer) return homePlayer;
  
  // Chercher dans l'équipe extérieur
  const awayPlayer = match.away?.joueurs?.find((p: any) => p.id === playerId);
  if (awayPlayer) return awayPlayer;
  
  return null;
};

// Composant pour afficher les options sélectionnées
const SelectedOptionsDisplay = ({ bet }: { bet: any }) => {
  return (
    <div className="space-y-1">
      {bet.selectedOptionsList.map((opt: any) => {
        // Pour MATCH_GOAL_SCORER, on cherche le joueur dans les équipes
        if (bet.bet?.category === 'MATCH_GOAL_SCORER') {
          const player = findPlayerById(bet.bet.match, opt.key);
          if (player) {
            return (
              <div key={opt.key} className="flex items-center justify-between bg-muted/10 rounded px-2 py-1">
                <span className="font-medium">
                  {player.firstname} {player.lastname}
                </span>
                <span className="text-primary font-semibold">{opt.value.toFixed(2)}</span>
              </div>
            );
          }
        }
        
        // Pour les autres catégories, on utilise le label standard
        const labels: Record<string, string> = {
          'V1': 'Domicile',
          'V2': 'Extérieur',
          'X': 'Nul',
          'OUI': 'Oui',
          'NON': 'Non',
          'home': 'Domicile',
          'away': 'Extérieur',
          'over_0.5': 'Oui (plus de 0.5)',
          'under_0.5': 'Non (moins de 0.5)'
        };
        
        return (
          <div key={opt.key} className="flex items-center justify-between bg-muted/10 rounded px-2 py-1">
            <span className="font-medium">{labels[opt.key] || opt.key}</span>
            <span className="text-primary font-semibold">{opt.value.toFixed(2)}</span>
          </div>
        );
      })}
    </div>
  );
};

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

interface ViewCouponDialogProps {
  isOpen: boolean;
  onClose: () => void;
  coupon: CouponDisplay | null;
}

const ViewCouponDialog = ({ isOpen, onClose, coupon }: ViewCouponDialogProps) => {
  if (!coupon) return null;

  const categoryLabels: Record<string, string> = {
    'MATCH_RESULT': 'Résultat match',
    'BOTH_TEAMS_SCORE': 'Les deux équipes marquent',
    'MATCH_GOAL_SCORER': 'Buteur',
    'MATCH_TEAM_QUALIFY': 'Équipe qualifiée',
    'FIRST_HALF_RESULT': 'Résultat 1ère mi-temps',
    'SECOND_HALF_RESULT': 'Résultat 2ème mi-temps'
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-primary" />
            Détails du coupon #{coupon.id.slice(0, 8)}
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
              Paris sélectionnés ({coupon.couponBets.length})
            </h3>

            <div className="space-y-3">
              {coupon.couponBets.map((bet, index) => {
                const match = bet.bet?.match;

                return (
                  <div key={bet.id} className="border border-border rounded-lg overflow-hidden">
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
                          <span className="text-muted-foreground min-w-24">Match:</span>
                          <MatchDisplay match={match} />
                        </div>
                      )}

                      {/* Catégorie */}
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-muted-foreground min-w-24">Catégorie:</span>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                          {categoryLabels[bet.bet?.category] || bet.bet?.category}
                        </Badge>
                      </div>

                      {/* Options sélectionnées */}
                      <div className="flex items-start gap-2 text-sm">
                        <span className="text-muted-foreground min-w-24">Sélections:</span>
                        <div className="flex-1">
                          <SelectedOptionsDisplay bet={bet} />
                        </div>
                      </div>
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

export default ViewCouponDialog;