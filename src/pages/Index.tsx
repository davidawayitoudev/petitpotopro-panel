import React, { useState, useEffect } from "react";
import Header from "@/components/Header";
import MatchCard from "@/components/MatchCard";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { api } from '@/lib/api';
import { Loader2, Trophy, MonitorPlay, Ticket, Calendar, Network, History } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { GoldenCard } from "@/components/GoldenCard";
import { useWebSocket } from '@/contexts/WebSocketContext';

const Index = () => {
  const [initialMatches, setInitialMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());
  const { user } = useAuth();
  const navigate = useNavigate();
  const { matchesById, subscribeMatch, subscribeTournament } = useWebSocket();
  const matchSubscriptionKey = initialMatches
    .map((match) => (typeof match.id === 'string' ? match.id : ''))
    .filter(Boolean)
    .sort()
    .join('|');
  const tournamentSubscriptionKey = initialMatches
    .map((match) => {
      const tournoi = match.tournoi ?? match.tournament;
      if (typeof match.tournoiId === 'string') return match.tournoiId;
      if (typeof match.tournamentId === 'string') return match.tournamentId;
      if (typeof tournoi === 'string') return tournoi;
      return typeof tournoi?.id === 'string' ? tournoi.id : '';
    })
    .filter(Boolean)
    .sort()
    .join('|');

  // Parseur ultra-robuste pour gérer toutes les imbrications { odds: "{...}" } de l'API
  const parseOdds = (oddsData: any) => {
    if (!oddsData) return {};
    let parsed = oddsData;
    if (typeof parsed === 'string') {
      try { parsed = JSON.parse(parsed); } catch (e) { return {}; }
    }
    if (parsed?.odds) {
      parsed = parsed.odds;
      if (typeof parsed === 'string') {
        try { parsed = JSON.parse(parsed); } catch (e) { return {}; }
      }
    }
    return parsed;
  };

  const getOddValue = (oddsObj: any, keys: string[]) => {
    if (!oddsObj) return 0;
    for (const key of keys) {
      if (oddsObj[key] !== undefined && oddsObj[key] !== null) {
        const val = Number(oddsObj[key]);
        if (!isNaN(val) && val > 0) return val;
      }
    }
    return 0;
  };

  const transformMatch = (match: any): any => {
    const matchDate = new Date(match.date);
    let startTime = '';
    
    const statusMap: Record<string, "upcoming" | "live" | "finished"> = {
      'A_VENIR': 'upcoming',
      'EN_COURS': 'live',
      'MI_TEMPS': 'live',
      'PAUSE': 'live',
      'TERMINER': 'finished'
    };
    const status = statusMap[match.etat] || 'upcoming';

    let displayStatus = 'LIVE';
    let isPaused = false;
    const pauseState = match.halfPauseState || match.half_pause_state;
    
    if (status === 'live') {
      if (match.isTirAuxButs) displayStatus = 'Tirs au but';
      else if (match.isProlongation) displayStatus = 'Prolongation';
      else if (pauseState === 'SECOND_HALF') displayStatus = '2ème MT';
      else if (pauseState === 'HALF_TIME' || match.etat === 'MI_TEMPS' || match.etat === 'PAUSE') { displayStatus = 'Pause'; isPaused = true; }
      else displayStatus = '1ère MT'; // Remplacement du fallback par défaut
    } else if (status === 'finished') {
      displayStatus = 'Terminé';
    }

    if (status === 'upcoming') {
      startTime = matchDate.toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
      });
    } else if (status === 'finished') {
      startTime = matchDate.toLocaleDateString('fr-FR', {
        day: '2-digit', month: '2-digit'
      });
    } else {
      startTime = matchDate.toLocaleTimeString('fr-FR', {
        hour: '2-digit', minute: '2-digit'
      });
    }

    const computeMinute = () => {
      if (typeof match.minute === 'number' && match.minute > 0) return match.minute;
      if (status === 'live') {
        if (match.isTirAuxButs) return 120;
        if (isPaused) return 45;
        
        const start = new Date(match.date).getTime();
        const now = currentTime;
        let elapsed = Math.floor((now - start) / 60000);
        
        if (elapsed < 0) elapsed = 1; // Force 1' si l'admin démarre le match avant l'heure prévue
        
        if (pauseState === 'SECOND_HALF') {
          let est = elapsed - 15;
          if (est < 45) est = 46;
          if (!match.isProlongation && est > 90) return 90;
          if (match.isProlongation && est > 120) return 120;
          return est;
        }
        return elapsed > 45 ? 45 : elapsed;
      }
      return 0;
    };

    const normalizedBets = (match.bets || []).map((b: any) => ({ ...b, odds: parseOdds(b.odds) }));

    const mainBet = normalizedBets.find((b: any) => b.category === 'MATCH_RESULT');
    const rawOdds = mainBet ? mainBet.odds : parseOdds(match.odds);
    
    const homeOdd = getOddValue(rawOdds, ['V1', '1', 'home']) || getOddValue(parseOdds(match.odds), ['V1', '1', 'home']) || Number(match.odds_home) || 1.0;
    const drawOdd = getOddValue(rawOdds, ['X', 'draw', 'nul']) || getOddValue(parseOdds(match.odds), ['X', 'draw', 'nul']) || Number(match.odds_draw) || 1.0;
    const awayOdd = getOddValue(rawOdds, ['V2', '2', 'away']) || getOddValue(parseOdds(match.odds), ['V2', '2', 'away']) || Number(match.odds_away) || 1.0;

    return {
      id: match.id,
      homeTeam: match.home?.name || 'Équipe inconnue',
      awayTeam: match.away?.name || 'Équipe inconnue',
      homeTeamLogo: match.home?.logo,
      awayTeamLogo: match.away?.logo,
      homeScore: match.scores?.home || 0,
      awayScore: match.scores?.away || 0,
      status: status,
      displayStatus: displayStatus,
      isPaused: isPaused,
      startTime: startTime,
      minute: computeMinute(),
      leagueName: match.type || "Championnat National",
      odds: { home: homeOdd, draw: drawOdd, away: awayOdd },
      originalStartTime: match.date,
      sport: 'football',
      stats: match.stats,
      events: match.events,
      bets: normalizedBets,
      matchType: match.type,
      poule: match.poule?.name || match.poule?.['nom de la poule'] || match.poule?.nom || (typeof match.poule === 'string' ? match.poule : undefined),
      homeTeamId: match.home?.id || match.home,
      awayTeamId: match.away?.id || match.away,
      teamQualify: match.teamQualify,
      penalties: match.scores?.penalties || match.penalties || (match.scores?.penaltiesHome != null ? { home: match.scores.penaltiesHome, away: match.scores.penaltiesAway } : undefined)
    };
  };

  // Mettre à jour les matchs en temps réel à l'aide des WebSockets
  useEffect(() => {
    setInitialMatches((current) => current.map((match) => {
      const update = matchesById[String(match.id)];
      return update ? { ...match, ...update } : match;
    }));
  }, [matchesById]);

  useEffect(() => {
    const matchIds = matchSubscriptionKey ? matchSubscriptionKey.split('|') : [];
    const tournoiIds = tournamentSubscriptionKey ? tournamentSubscriptionKey.split('|') : [];
    const unsubscribeMatches = subscribeMatch(matchIds);
    const unsubscribeTournaments = subscribeTournament(tournoiIds);
    return () => {
      unsubscribeMatches();
      unsubscribeTournaments();
    };
  }, [matchSubscriptionKey, tournamentSubscriptionKey, subscribeMatch, subscribeTournament]);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get('/matchs');
        setInitialMatches(response.data || []);
      } catch (error) {
        // console.log('Erreur lors du chargement des matchs :', error);
        setError('Impossible de charger les matchs.');
      } finally {
        setLoading(false);
      }
    };
    fetchMatches();

    // Compteur local pour actualiser les minutes en temps réel sans recharger
    const timer = setInterval(() => setCurrentTime(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const matches = initialMatches.map(transformMatch).filter(match => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      match.homeTeam.toLowerCase().includes(query) ||
      match.awayTeam.toLowerCase().includes(query) ||
      match.leagueName.toLowerCase().includes(query)
    );
  });
  
  const liveMatches = matches.filter(m => m.status === 'live');
  const upcomingMatches = matches.filter(m => m.status === 'upcoming');

  // Grouper les matchs à venir par date
  const groupedUpcomingMatches = upcomingMatches
    .sort((a, b) => new Date(a.originalStartTime).getTime() - new Date(b.originalStartTime).getTime())
    .reduce((groups: Record<string, any[]>, match) => {
      if (!match.originalStartTime) return groups;
      const date = new Date(match.originalStartTime);
      const dateStr = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      // Mettre la première lettre de chaque mot en majuscule (ex: "samedi 14 mars" -> "Samedi 14 Mars")
      const formattedDate = dateStr.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
      
      if (!groups[formattedDate]) {
        groups[formattedDate] = [];
      }
      groups[formattedDate].push(match);
      return groups;
    }, {} as Record<string, any[]>);

  const twentyFourHoursAgo = new Date().getTime() - (24 * 60 * 60 * 1000);
  const recentFinishedMatches = matches
    .filter(m => 
      m.status === 'finished' && 
      m.originalStartTime && 
      new Date(m.originalStartTime).getTime() > twentyFourHoursAgo
    )
    .sort((a, b) => new Date(b.originalStartTime).getTime() - new Date(a.originalStartTime).getTime());

  const handleRetry = () => {
    setError(null);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-background pb-32 font-sans animate-in fade-in duration-500">
      <Header onSearch={user ? setSearchQuery : undefined} />

      <div className="container mx-auto max-w-md px-3 mt-4">
        {!user && (
          <div className="mb-4">
            <Button onClick={() => navigate('/auth')} className="w-full bg-[hsl(var(--primary))] hover:bg-[hsl(var(--primary))] text-white font-bold shadow-sm h-12 rounded-xl">
              Se connecter pour parier
            </Button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 mb-6">
          <button onClick={() => navigate('/informations')} className="flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-green-200 transition-all group text-center">
            <div className="p-2.5 bg-green-50 rounded-xl mb-2 text-green-600 group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <span className="font-bold text-[10px] uppercase text-gray-800 leading-tight">Le Hub<br/>Tournoi</span>
          </button>

          <button onClick={() => navigate('/bracket')} className="flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-blue-200 transition-all group text-center relative overflow-hidden">
            <div className="p-2.5 bg-blue-50 rounded-xl mb-2 text-blue-600 group-hover:scale-110 transition-transform">
              <Network className="w-6 h-6" />
            </div>
            <span className="font-bold text-[10px] uppercase text-gray-800 leading-tight">Arbre<br/>Phases</span>
          </button>

          <button onClick={() => navigate('/tickets')} className="flex flex-col items-center justify-center p-3 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-amber-200 transition-all group text-center">
            <div className="p-2.5 bg-amber-50 rounded-xl mb-2 text-amber-600 group-hover:scale-110 transition-transform">
              <Ticket className="w-6 h-6" />
            </div>
            <span className="font-bold text-[10px] uppercase text-gray-800 leading-tight">Acheter<br/>Ticket</span>
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center mb-4">
            <p className="text-red-600 mb-2 text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={handleRetry}>Réessayer</Button>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-4 pb-10">
            <GoldenCard />

            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                <h2 className="font-black text-gray-900 uppercase text-sm tracking-widest">En Direct</h2>
              </div>
            </div>

            {liveMatches.length > 0 ? (
              liveMatches.map(match => <MatchCard key={match.id} {...match} matchId={match.id} bets={match.bets} />)
            ) : (
              <div className="text-center py-8 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <MonitorPlay className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-bold text-gray-400">Aucun match en direct</p>
              </div>
            )}

            <div className="pt-4">
              <div className="flex items-center gap-2 px-1 mb-3">
                <Calendar className="w-4 h-4 text-primary" />
                <h2 className="font-black text-gray-900 uppercase text-sm tracking-widest">À Venir</h2>
              </div>
              {Object.keys(groupedUpcomingMatches).length > 0 ? (
                <div className="space-y-6">
                  {Object.entries(groupedUpcomingMatches).map(([dateLabel, dayMatches]: [string, any[]]) => (
                    <div key={dateLabel} className="space-y-3">
                      <h3 className="font-bold text-xs text-gray-500 uppercase tracking-widest px-1">
                        {dateLabel}
                      </h3>
                      {dayMatches.map((match: any) => (
                        <MatchCard key={match.id} {...match} matchId={match.id} bets={match.bets} />
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-400 text-sm font-bold">Plus aucun match programmé</div>
              )}
            </div>

            {/* NOUVEAU : Section des matchs terminés */}
            <div className="pt-4">
              <div className="flex items-center gap-2 px-1 mb-3">
                <History className="w-4 h-4 text-primary" />
                <h2 className="font-black text-gray-900 uppercase text-sm tracking-widest">Terminés Récemment</h2>
              </div>
              <div className="space-y-3">
                {recentFinishedMatches.length > 0 ? (
                  recentFinishedMatches.map(match => <MatchCard key={match.id} {...match} matchId={match.id} bets={match.bets} />)
                ) : (
                  <div className="text-center py-8 bg-white rounded-2xl border border-gray-100 shadow-sm">
                    <Trophy className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm font-bold text-gray-400">Aucun match terminé récemment</p>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};

export default Index;