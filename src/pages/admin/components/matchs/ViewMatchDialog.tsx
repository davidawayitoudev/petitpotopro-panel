// components/admin/matchs/ViewMatchDialog.tsx
import React from 'react';
import { 
  Calendar, MapPin, Trophy, Clock,
  Users, Activity, Award,
  Shield, Target, Ticket
} from 'lucide-react';
import { MatchDisplay, EventType, MatchState, HalfPauseState } from '@/data/models/Match';
import { getCategoryLabel, getOrderedBetOdds } from '@/data/models/Bet';
import { AppDialog } from '@/components/ui/AppDialog';

interface ViewMatchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  match: MatchDisplay;
}

const ViewMatchDialog: React.FC<ViewMatchDialogProps> = ({ isOpen, onClose, match }) => {
  if (!isOpen) return null;

  const getStatusBadge = () => {
    const config = {
      [MatchState.EN_COURS]: { label: 'En cours', color: 'bg-green-100 text-green-700 border-green-200' },
      [MatchState.TERMINER]: { label: 'Terminé', color: 'bg-gray-100 text-gray-700 border-gray-200' },
      [MatchState.A_VENIR]: { label: 'À venir', color: 'bg-blue-100 text-blue-700 border-blue-200' }
    };
    const status = match.etat || MatchState.A_VENIR;
    return config[status];
  };

  const getHalfPauseLabel = (state?: HalfPauseState) => {
    const labels = {
      [HalfPauseState.FIRST_HALF]: '1ère période',
      [HalfPauseState.HALF_TIME]: 'Mi-temps',
      [HalfPauseState.SECOND_HALF]: '2ème période'
    };
    return state ? labels[state] : '-';
  };

  const statusBadge = getStatusBadge();
  const associatedBets = (match.bets ?? match.availableBets ?? []).map((bet) => ({
    ...bet,
    oddsList: getOrderedBetOdds(bet.category, bet.odds),
  }));

  return (
    <AppDialog
      open={isOpen}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title="Détails du match"
      description={`${match.homeName} contre ${match.awayName}`}
      className="max-h-[90vh] max-w-3xl overflow-y-auto"
      footer={(
        <button
          onClick={onClose}
          className="rounded-lg bg-gray-100 px-6 py-2 text-gray-700 transition-colors hover:bg-gray-200"
        >
          Fermer
        </button>
      )}
    >
        <div className="space-y-6">
          {/* Statut et informations générales */}
          <div className="flex items-center justify-between">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${statusBadge.color}`}>
              <Clock className="w-4 h-4" />
              {statusBadge.label}
            </span>
            <span className="text-sm text-gray-500">
              {match.halfPauseState && `⏱️ ${getHalfPauseLabel(match.halfPauseState)}`}
            </span>
          </div>

          {/* Carte du score */}
          <div className="bg-gradient-to-br from-[hsl(var(--primary))]/5 to-[hsl(var(--primary-light))]/5 rounded-2xl p-6 border border-[hsl(var(--primary))]/10">
            <div className="flex items-center justify-between">
              {/* Équipe domicile */}
              <div className="text-center flex-1">
                <div className="w-24 h-24 mx-auto mb-3 rounded-full bg-white shadow-lg border-2 border-[hsl(var(--primary))]/20 flex items-center justify-center overflow-hidden">
                  {match.homeLogo ? (
                    <img src={match.homeLogo} alt={match.homeName} className="w-16 h-16 object-contain" />
                  ) : (
                    <span className="text-3xl font-bold text-[hsl(var(--primary))]">{match.homeName.charAt(0)}</span>
                  )}
                </div>
                <h3 className="font-bold text-[#1E293B] text-lg">{match.homeName}</h3>
                {match.isLive && <span className="text-xs text-green-600 font-medium">● En direct</span>}
              </div>

              {/* Score */}
              <div className="px-8">
                {match.etat !== MatchState.A_VENIR ? (
                  <>
                    <div className="text-5xl font-black text-[hsl(var(--primary))]">{match.scoreText}</div>
                    {match.scores?.halfTime && (
                      <div className="text-sm text-gray-400 mt-2 text-center">
                        Mi-temps: {match.scores.halfTime.home} - {match.scores.halfTime.away}
                      </div>
                    )}
                    {(match.homePenalty !== undefined || match.awayPenalty !== undefined) && (
                      <div className="text-sm text-purple-600 mt-1 text-center">
                        TAB: {match.homePenalty || 0} - {match.awayPenalty || 0}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-3xl font-bold text-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10 px-6 py-3 rounded-full">
                    VS
                  </div>
                )}
              </div>

              {/* Équipe extérieur */}
              <div className="text-center flex-1">
                <div className="w-24 h-24 mx-auto mb-3 rounded-full bg-white shadow-lg border-2 border-[hsl(var(--primary))]/20 flex items-center justify-center overflow-hidden">
                  {match.awayLogo ? (
                    <img src={match.awayLogo} alt={match.awayName} className="w-16 h-16 object-contain" />
                  ) : (
                    <span className="text-3xl font-bold text-[hsl(var(--primary))]">{match.awayName.charAt(0)}</span>
                  )}
                </div>
                <h3 className="font-bold text-[#1E293B] text-lg">{match.awayName}</h3>
                {match.isLive && <span className="text-xs text-green-600 font-medium">● En direct</span>}
              </div>
            </div>

            {/* Vainqueur */}
            {match.winner && match.etat === MatchState.TERMINER && (
              <div className="mt-4 text-center">
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
                  <Award className="w-4 h-4" />
                  Vainqueur: {match.winner}
                </span>
              </div>
            )}
          </div>
          {(match.isProlongation || match.isTirAuxButs) && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {match.isProlongation && (
                <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-medium text-orange-700">
                  Prolongations
                </span>
              )}
              {match.isTirAuxButs && (
                <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                  Tirs au but
                </span>
              )}
            </div>
          )}

          {/* Informations du match */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-xl p-3">
              <Calendar className="w-4 h-4 text-[hsl(var(--primary))] mb-1" />
              <p className="text-xs text-gray-500">Date</p>
              <p className="font-medium text-[#1E293B] text-sm">{match.dateFormatted}</p>
              <p className="text-xs text-gray-400">{match.timeFormatted}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <MapPin className="w-4 h-4 text-[hsl(var(--primary))] mb-1" />
              <p className="text-xs text-gray-500">Lieu</p>
              <p className="font-medium text-[#1E293B] text-sm">{match.lieu}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <Activity className="w-4 h-4 text-[hsl(var(--primary))] mb-1" />
              <p className="text-xs text-gray-500">Type</p>
              <p className="font-medium text-[#1E293B] text-sm">{match.typeLabel}</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-3">
              <Users className="w-4 h-4 text-[hsl(var(--primary))] mb-1" />
              <p className="text-xs text-gray-500">{match.pouleName ? 'Poule' : 'Journée'}</p>
              <p className="font-medium text-[#1E293B] text-sm">
                {match.pouleName || `Journée ${match.journee || '-'}`}
              </p>
            </div>
          </div>

          {/* Événements du match */}
          {match.events && match.events.length > 0 && (
            <div className="border border-gray-100 rounded-xl overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-100">
                <h4 className="font-semibold text-[#1E293B] flex items-center gap-2">
                  <Target className="w-4 h-4 text-[hsl(var(--primary))]" />
                  Événements du match ({match.events.length})
                </h4>
              </div>
              <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto">
                {match.events.map((event, index) => (
                  <div key={index} className="px-4 py-2 hover:bg-gray-50 flex items-center gap-3">
                    <span className="text-sm font-mono text-gray-400 w-12">{event.minute}'</span>
                    <span className={`w-2 h-2 rounded-full ${
                      event.type === EventType.BUT ? 'bg-green-500' : 'bg-yellow-500'
                    }`} />
                    <span className="flex-1 text-sm text-gray-700">
                      {event.player || 'Joueur inconnu'}
                    </span>
                    <span className="text-xs text-gray-400">
                      {event.team === match.home ? match.homeName : match.awayName}
                    </span>
                    {event.extraTime && (
                      <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded">
                        Prol.
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Arbitres */}
          {match.arbitresNames && match.arbitresNames.length > 0 && (
            <div className="border border-gray-100 rounded-xl overflow-hidden">
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-100">
                <h4 className="font-semibold text-[#1E293B] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[hsl(var(--primary))]" />
                  Arbitres
                </h4>
              </div>
              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  {match.arbitresNames.map((arbitre, index) => (
                    <span key={index} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
                      {arbitre}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Paris associés */}
          <div className="border border-gray-100 rounded-xl overflow-hidden">
            <div className="bg-gray-50 px-4 py-3 border-b border-gray-100">
              <h4 className="font-semibold text-[#1E293B] flex items-center gap-2">
                <Ticket className="w-4 h-4 text-[hsl(var(--primary))]" />
                Paris associés ({associatedBets.length})
              </h4>
            </div>
            {associatedBets.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {associatedBets.map((bet) => (
                  <div key={bet.id} className="px-4 py-3">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[#1E293B]">
                        {getCategoryLabel(bet.category)}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${bet.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {bet.isActive ? 'Actif' : 'Inactif'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {bet.oddsList.map(({ key, value }) => (
                        <span key={key} className="rounded-md bg-gray-50 px-2.5 py-1.5 text-sm text-gray-600">
                          {key}: <strong className="text-[#1E293B]">{value.toFixed(2)}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-4 py-5 text-sm text-gray-400">Aucun pari associé à ce match</p>
            )}
          </div>
        </div>

    </AppDialog>
  );
};

export default ViewMatchDialog;