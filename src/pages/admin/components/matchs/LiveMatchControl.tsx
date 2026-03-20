// components/admin/matchs/LiveMatchControl.tsx
import React, { useState, useEffect } from 'react';
import {
  Play, Square, Plus, Minus,
  Clock, Trophy, AlertCircle, RotateCcw,
  Maximize2, X, Wifi, WifiOff, Timer,
  ChevronDown, Check, Zap
} from 'lucide-react';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { Match, MatchState, HalfPauseState } from '@/data/models/Match';
import { toast } from 'sonner';

interface LiveMatchControlProps {
  match: Match;
  onClose?: () => void;
  onMatchUpdate?: (updatedMatch: Match) => void;
}

interface ApiPlayer {
  id: string;
  firstname: string;
  lastname: string;
  age: number;
  buts: number;
  passes: number;
  phone: string;
  avatar?: string;
}

interface TeamWithPlayers {
  id: string;
  name: string;
  logo?: string;
  joueurs?: ApiPlayer[];
}

/* ─── petit badge animé "LIVE" ─── */
const LivePulse = () => (
  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest text-red-500 uppercase">
    <span className="relative flex h-2 w-2">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
    </span>
    Live
  </span>
);

/* ─── score flash sur but ─── */
const ScoreFlash = ({ score, flash }: { score: number; flash: boolean }) => (
  <span
    className={`tabular-nums transition-all duration-300 ${
      flash ? 'text-[#00C86F] scale-110' : 'text-[#0F172A]'
    }`}
    style={{ fontFamily: "'DM Mono', 'Fira Code', monospace", fontSize: 52, fontWeight: 700, lineHeight: 1, display: 'inline-block', transform: flash ? 'scale(1.15)' : 'scale(1)' }}
  >
    {score}
  </span>
);

const LiveMatchControl: React.FC<LiveMatchControlProps> = ({
  match,
  onClose,
  onMatchUpdate,
}) => {
  const {
    isConnected,
    addGoal,
    updatePenaltyScore,
    startMatch,
    finishMatch,
    pauseMatch,
  } = useWebSocket();

  const [selectedTeam, setSelectedTeam] = useState<'home' | 'away'>('home');
  const [selectedPlayer, setSelectedPlayer] = useState('');
  const [minute, setMinute] = useState<number | ''>('');
  const [showEventForm, setShowEventForm] = useState(false);
  const [showPenaltyForm, setShowPenaltyForm] = useState(false);
  const [homePenalty, setHomePenalty] = useState(match.homePenalty || 0);
  const [awayPenalty, setAwayPenalty] = useState(match.awayPenalty || 0);
  const [homeScore, setHomeScore] = useState(match.scores?.home || 0);
  const [awayScore, setAwayScore] = useState(match.scores?.away || 0);
  const [homeFlash, setHomeFlash] = useState(false);
  const [awayFlash, setAwayFlash] = useState(false);
  const [goalLog, setGoalLog] = useState<{ team: string; player: string; minute: number; time: string }[]>([]);

  // Sync score si match change depuis l'extérieur
  useEffect(() => {
    setHomeScore(match.scores?.home || 0);
    setAwayScore(match.scores?.away || 0);
  }, [match.scores?.home, match.scores?.away]);

  const isTeamWithPlayers = (team: any): team is TeamWithPlayers =>
    typeof team === 'object' && team !== null && 'id' in team;

  const homeTeam = isTeamWithPlayers(match.home) ? match.home : null;
  const awayTeam = isTeamWithPlayers(match.away) ? match.away : null;
  const homeTeamName = homeTeam?.name || 'Domicile';
  const awayTeamName = awayTeam?.name || 'Extérieur';
  const homeTeamId = homeTeam?.id || (typeof match.home === 'string' ? match.home : '');
  const awayTeamId = awayTeam?.id || (typeof match.away === 'string' ? match.away : '');
  const homePlayers = homeTeam?.joueurs || [];
  const awayPlayers = awayTeam?.joueurs || [];

  const isMatchLive = match.etat === MatchState.EN_COURS;
  const isMatchFinished = match.etat === MatchState.TERMINER;
  const isMatchScheduled = match.etat === MatchState.A_VENIR;
  const hasPlayers = homePlayers.length > 0 || awayPlayers.length > 0;

  const flashScore = (team: 'home' | 'away') => {
    if (team === 'home') {
      setHomeFlash(true);
      setTimeout(() => setHomeFlash(false), 600);
    } else {
      setAwayFlash(true);
      setTimeout(() => setAwayFlash(false), 600);
    }
  };

  const handleStartMatch = () => {
    if (!isConnected) { toast.error('WebSocket non connecté'); return; }
    startMatch(match.id);
    toast.success('Match démarré');
  };

  const handlePauseMatch = (halfState: HalfPauseState) => {
    if (!isConnected) { toast.error('WebSocket non connecté'); return; }
    pauseMatch(match.id, halfState);
    const labels = {
      [HalfPauseState.HALF_TIME]: 'Mi-temps',
      [HalfPauseState.FIRST_HALF]: 'Pause 1ère période',
      [HalfPauseState.SECOND_HALF]: 'Pause 2ème période',
    };
    toast.success(labels[halfState] || 'Pause');
  };

  const handleFinishMatch = () => {
    if (!isConnected) { toast.error('WebSocket non connecté'); return; }
    finishMatch(match.id);
    toast.success('Match terminé');
  };

  const handleAddGoal = () => {
    if (!isConnected) { toast.error('WebSocket non connecté'); return; }
    if (!selectedPlayer) { toast.error('Sélectionnez un joueur'); return; }
    if (!minute || Number(minute) < 1 || Number(minute) > 120) { toast.error('Minute invalide (1-120)'); return; }

    const teamId = selectedTeam === 'home' ? homeTeamId : awayTeamId;
    if (!teamId) { toast.error('ID équipe manquant'); return; }

    const newHomeScore = selectedTeam === 'home' ? homeScore + 1 : homeScore;
    const newAwayScore = selectedTeam === 'away' ? awayScore + 1 : awayScore;

    const player = (selectedTeam === 'home' ? homePlayers : awayPlayers).find(p => p.id === selectedPlayer);
    const playerName = player ? `${player.firstname} ${player.lastname}`.trim() : 'Joueur';

    addGoal(match.id, teamId, selectedPlayer, Number(minute), newHomeScore, newAwayScore);

    // ✅ Mise à jour locale du score
    setHomeScore(newHomeScore);
    setAwayScore(newAwayScore);
    flashScore(selectedTeam);

    // ✅ Remonte au parent (AdminMatches) pour màj la liste
    if (onMatchUpdate) {
      onMatchUpdate({
        ...match,
        scores: { home: newHomeScore, away: newAwayScore },
      });
    }

    // Log du but
    setGoalLog(prev => [{
      team: selectedTeam === 'home' ? homeTeamName : awayTeamName,
      player: playerName,
      minute: Number(minute),
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    }, ...prev].slice(0, 10));

    setShowEventForm(false);
    setMinute('');
    setSelectedPlayer('');
    toast.success(`⚽ But ! ${playerName} — ${minute}'`);
  };

  const handleUpdatePenalty = () => {
    if (!isConnected) { toast.error('WebSocket non connecté'); return; }
    updatePenaltyScore({ id: match.id, homePenalty, awayPenalty });
    setShowPenaltyForm(false);
    toast.success('Tirs au but mis à jour');
  };

  if (!isMatchLive && !isMatchScheduled && !isMatchFinished) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-lg p-8 text-center">
        <AlertCircle className="w-12 h-12 text-amber-400 mx-auto mb-3" />
        <p className="font-semibold text-gray-700">Match non disponible</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm hover:bg-gray-200">Fermer</button>
      </div>
    );
  }

  const currentPlayers = selectedTeam === 'home' ? homePlayers : awayPlayers;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500;600&display=swap');
        .lmc-root { font-family: 'DM Sans', sans-serif; }
        .lmc-heading { font-family: 'Syne', sans-serif; }
        .lmc-mono { font-family: 'DM Mono', monospace; }
        .lmc-score-num { font-family: 'DM Mono', monospace; font-weight: 700; font-size: 56px; line-height: 1; transition: color 0.3s, transform 0.3s; display: inline-block; }
        .lmc-score-flash { color: #00C86F !important; transform: scale(1.18) !important; }
        .lmc-ctrl-btn { transition: background 0.15s, transform 0.1s; }
        .lmc-ctrl-btn:hover:not(:disabled) { transform: translateY(-1px); }
        .lmc-ctrl-btn:active:not(:disabled) { transform: scale(0.97); }
        .lmc-team-tab { transition: all 0.2s; }
        .lmc-player-select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; }
        @keyframes goalPop { 0%{transform:scale(1)} 30%{transform:scale(1.22)} 60%{transform:scale(0.95)} 100%{transform:scale(1)} }
        .lmc-goal-pop { animation: goalPop 0.5s cubic-bezier(.36,.07,.19,.97) both; }
        @keyframes slideIn { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        .lmc-slide-in { animation: slideIn 0.25s ease both; }
      `}</style>

      <div className="lmc-root bg-white rounded-2xl overflow-hidden shadow-xl border border-gray-100" style={{ maxWidth: 560, width: '100%' }}>

        {/* ── HEADER ── */}
        <div className="bg-[#0F172A] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1E293B] flex items-center justify-center">
              <Trophy className="w-4 h-4 text-[#00C86F]" />
            </div>
            <div>
              <p className="lmc-heading text-white text-sm font-700 leading-tight">Contrôle en direct</p>
              <p className="text-[#64748B] text-[11px] mt-0.5 truncate max-w-[200px]">
                {homeTeamName} · {awayTeamName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isMatchLive && <LivePulse />}
            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              isConnected ? 'bg-[#00C86F]/15 text-[#00C86F]' : 'bg-red-500/15 text-red-400'
            }`}>
              {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {isConnected ? 'Connecté' : 'Hors ligne'}
            </div>
            {onClose && (
              <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#1E293B] hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* ── SCOREBOARD ── */}
        <div className="bg-[#0F172A] px-6 pb-6">
          <div className="bg-[#1E293B] rounded-2xl p-5">
            <div className="flex items-center justify-between">
              {/* Home */}
              <div className="flex-1 flex flex-col items-center gap-2">
                <div className="w-14 h-14 rounded-2xl bg-[#0F172A] flex items-center justify-center overflow-hidden">
                  {homeTeam?.logo
                    ? <img src={homeTeam.logo} alt={homeTeamName} className="w-10 h-10 object-contain" />
                    : <span className="lmc-heading text-[#00C86F] text-lg font-800">{homeTeamName.slice(0,2).toUpperCase()}</span>
                  }
                </div>
                <span className="lmc-heading text-white text-sm font-600 text-center leading-tight max-w-[90px]">{homeTeamName}</span>
              </div>

              {/* Score */}
              <div className="px-4 flex flex-col items-center gap-1">
                <div className="flex items-center gap-3">
                  <span className={`lmc-score-num text-white ${homeFlash ? 'lmc-score-flash lmc-goal-pop' : ''}`}>
                    {homeScore}
                  </span>
                  <span className="lmc-mono text-[#334155] text-3xl font-500">–</span>
                  <span className={`lmc-score-num text-white ${awayFlash ? 'lmc-score-flash lmc-goal-pop' : ''}`}>
                    {awayScore}
                  </span>
                </div>
                {(match.homePenalty !== undefined || match.awayPenalty !== undefined) && (
                  <span className="lmc-mono text-[#64748B] text-[11px]">
                    ({homePenalty} tab {awayPenalty})
                  </span>
                )}
                <div className="mt-1">
                  {isMatchLive && (
                    <span className="lmc-mono text-[11px] text-[#00C86F] bg-[#00C86F]/10 px-2 py-0.5 rounded-full">En cours</span>
                  )}
                  {isMatchScheduled && (
                    <span className="lmc-mono text-[11px] text-[#64748B] bg-[#0F172A] px-2 py-0.5 rounded-full">À venir</span>
                  )}
                  {isMatchFinished && (
                    <span className="lmc-mono text-[11px] text-gray-400 bg-[#0F172A] px-2 py-0.5 rounded-full">Terminé</span>
                  )}
                </div>
              </div>

              {/* Away */}
              <div className="flex-1 flex flex-col items-center gap-2">
                <div className="w-14 h-14 rounded-2xl bg-[#0F172A] flex items-center justify-center overflow-hidden">
                  {awayTeam?.logo
                    ? <img src={awayTeam.logo} alt={awayTeamName} className="w-10 h-10 object-contain" />
                    : <span className="lmc-heading text-[#00C86F] text-lg font-800">{awayTeamName.slice(0,2).toUpperCase()}</span>
                  }
                </div>
                <span className="lmc-heading text-white text-sm font-600 text-center leading-tight max-w-[90px]">{awayTeamName}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── BODY ── */}
        <div className="p-5 space-y-4">

          {/* Contrôles d'état */}
          <div>
            <p className="lmc-heading text-[10px] font-700 text-gray-400 uppercase tracking-widest mb-2.5">État du match</p>
            <div className="flex flex-wrap gap-2">
              {isMatchScheduled && (
                <button
                  onClick={handleStartMatch}
                  disabled={!isConnected}
                  className="lmc-ctrl-btn flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00C86F] text-white text-sm font-600 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                  style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                >
                  <Play className="w-4 h-4 fill-white" /> Démarrer
                </button>
              )}

              {isMatchLive && (
                <>
                  <button
                    onClick={() => handlePauseMatch(HalfPauseState.HALF_TIME)}
                    disabled={!isConnected}
                    className="lmc-ctrl-btn flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-sm font-600 disabled:opacity-40"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                  >
                    <Timer className="w-4 h-4" /> Mi-temps
                  </button>
                  <button
                    onClick={() => handlePauseMatch(HalfPauseState.FIRST_HALF)}
                    disabled={!isConnected}
                    className="lmc-ctrl-btn flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-sm font-600 disabled:opacity-40"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                  >
                    <Timer className="w-4 h-4" /> P1
                  </button>
                  <button
                    onClick={() => handlePauseMatch(HalfPauseState.SECOND_HALF)}
                    disabled={!isConnected}
                    className="lmc-ctrl-btn flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 text-sm font-600 disabled:opacity-40"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                  >
                    <Timer className="w-4 h-4" /> P2
                  </button>
                  <button
                    onClick={handleFinishMatch}
                    disabled={!isConnected}
                    className="lmc-ctrl-btn flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 text-gray-700 border border-gray-200 text-sm font-600 disabled:opacity-40"
                    style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                  >
                    <Square className="w-4 h-4" /> Terminer
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Ajouter un but */}
          {hasPlayers && isMatchLive && (
            <div>
              <p className="lmc-heading text-[10px] font-700 text-gray-400 uppercase tracking-widest mb-2.5">Enregistrer un but</p>

              {!showEventForm ? (
                <button
                  onClick={() => setShowEventForm(true)}
                  disabled={!isConnected}
                  className="lmc-ctrl-btn w-full py-3 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-[#00C86F] hover:text-[#00C86F] text-sm font-500 flex items-center justify-center gap-2 disabled:opacity-40 transition-colors"
                >
                  <Zap className="w-4 h-4" /> Nouveau but
                </button>
              ) : (
                <div className="lmc-slide-in bg-gray-50 rounded-2xl p-4 space-y-3 border border-gray-100">
                  {/* Sélection équipe */}
                  <div className="grid grid-cols-2 gap-2 bg-gray-100 p-1 rounded-xl">
                    <button
                      onClick={() => { setSelectedTeam('home'); setSelectedPlayer(''); }}
                      className={`lmc-team-tab py-2 rounded-lg text-sm font-600 ${
                        selectedTeam === 'home'
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                      style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                    >
                      {homeTeamName.length > 12 ? homeTeamName.slice(0, 12) + '…' : homeTeamName}
                    </button>
                    <button
                      onClick={() => { setSelectedTeam('away'); setSelectedPlayer(''); }}
                      className={`lmc-team-tab py-2 rounded-lg text-sm font-600 ${
                        selectedTeam === 'away'
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                      style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                    >
                      {awayTeamName.length > 12 ? awayTeamName.slice(0, 12) + '…' : awayTeamName}
                    </button>
                  </div>

                  {/* Joueur */}
                  <div className="relative">
                    <select
                      value={selectedPlayer}
                      onChange={e => setSelectedPlayer(e.target.value)}
                      className="lmc-player-select w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 focus:outline-none focus:border-[#00C86F] focus:ring-2 focus:ring-[#00C86F]/10 pr-8"
                    >
                      <option value="">— Sélectionner un joueur —</option>
                      {currentPlayers.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.firstname} {p.lastname}{p.buts ? ` · ${p.buts}⚽` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Minute */}
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <input
                      type="number"
                      placeholder="Minute (1 – 120)"
                      value={minute}
                      onChange={e => setMinute(e.target.value === '' ? '' : Number(e.target.value))}
                      min="1" max="120"
                      className="lmc-mono w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#00C86F] focus:ring-2 focus:ring-[#00C86F]/10"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={handleAddGoal}
                      disabled={!selectedPlayer || !minute}
                      className="lmc-ctrl-btn flex-1 py-2.5 rounded-xl bg-[#00C86F] text-white text-sm font-600 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                    >
                      <Check className="w-4 h-4" /> Valider le but
                    </button>
                    <button
                      onClick={() => { setShowEventForm(false); setSelectedPlayer(''); setMinute(''); }}
                      className="px-4 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm hover:bg-gray-200 transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pas de joueurs warning */}
          {!hasPlayers && isMatchLive && (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3.5">
              <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-amber-700">Aucun joueur trouvé pour ces équipes. Les buts ne peuvent pas être enregistrés.</p>
            </div>
          )}

          {/* Tirs au but */}
          {isMatchFinished && (
            <div>
              <p className="lmc-heading text-[10px] font-700 text-gray-400 uppercase tracking-widest mb-2.5">Tirs au but</p>
              {!showPenaltyForm ? (
                <button
                  onClick={() => setShowPenaltyForm(true)}
                  disabled={!isConnected}
                  className="lmc-ctrl-btn w-full py-3 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-violet-400 hover:text-violet-600 text-sm flex items-center justify-center gap-2 disabled:opacity-40 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Saisir les tirs au but
                </button>
              ) : (
                <div className="lmc-slide-in bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-gray-500 font-600 mb-1.5">{homeTeamName}</label>
                      <input
                        type="number" value={homePenalty} min="0"
                        onChange={e => setHomePenalty(Number(e.target.value))}
                        className="lmc-mono w-full p-2.5 rounded-xl border border-gray-200 bg-white text-center text-lg font-700 focus:outline-none focus:border-violet-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-500 font-600 mb-1.5">{awayTeamName}</label>
                      <input
                        type="number" value={awayPenalty} min="0"
                        onChange={e => setAwayPenalty(Number(e.target.value))}
                        className="lmc-mono w-full p-2.5 rounded-xl border border-gray-200 bg-white text-center text-lg font-700 focus:outline-none focus:border-violet-400"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleUpdatePenalty}
                      className="lmc-ctrl-btn flex-1 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-600"
                      style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}
                    >
                      Valider
                    </button>
                    <button onClick={() => setShowPenaltyForm(false)} className="px-4 py-2.5 rounded-xl bg-gray-100 text-gray-600 text-sm hover:bg-gray-200">
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Log des buts */}
          {goalLog.length > 0 && (
            <div>
              <p className="lmc-heading text-[10px] font-700 text-gray-400 uppercase tracking-widest mb-2.5">Buts enregistrés</p>
              <div className="space-y-1.5">
                {goalLog.map((g, i) => (
                  <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-100">
                    <span className="text-base">⚽</span>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-600 text-[#0F172A]">{g.player}</span>
                      <span className="text-xs text-gray-400 ml-1.5">· {g.team}</span>
                    </div>
                    <span className="lmc-mono text-xs text-[#00C86F] font-600 bg-[#00C86F]/10 px-2 py-0.5 rounded-full">{g.minute}'</span>
                    <span className="lmc-mono text-[11px] text-gray-300">{g.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default LiveMatchControl;