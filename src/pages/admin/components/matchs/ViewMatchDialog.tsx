// components/admin/matchs/ViewMatchDialog.tsx
import React from 'react';
import { 
  X, Calendar, MapPin, Trophy, Clock, 
  Users, Activity, Award, AlertCircle,
  Shield, Target, PenTool, Eye
} from 'lucide-react';
import { MatchDisplay, EventType, MatchState, HalfPauseState } from '@/data/models/Match';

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

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* En-tête */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#1E293B]">Détails du match</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-6">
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

          {/* Statistiques supplémentaires */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <PenTool className="w-4 h-4 text-[hsl(var(--primary))]" />
                <span className="text-sm font-medium text-[#1E293B]">Possession</span>
              </div>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{match.homeName}</span>
                    <span>52%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div className="bg-[hsl(var(--primary))] h-1.5 rounded-full" style={{ width: '52%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{match.awayName}</span>
                    <span>48%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div className="bg-[hsl(var(--primary))] h-1.5 rounded-full" style={{ width: '48%' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-[hsl(var(--primary))]" />
                <span className="text-sm font-medium text-[#1E293B]">Tirs</span>
              </div>
              <div className="flex justify-between items-center">
                <div className="text-center">
                  <p className="text-2xl font-bold text-[#1E293B]">12</p>
                  <p className="text-xs text-gray-500">{match.homeName}</p>
                </div>
                <span className="text-sm text-gray-400">vs</span>
                <div className="text-center">
                  <p className="text-2xl font-bold text-[#1E293B]">8</p>
                  <p className="text-xs text-gray-500">{match.awayName}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pied */}
        <div className="border-t border-gray-100 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewMatchDialog;