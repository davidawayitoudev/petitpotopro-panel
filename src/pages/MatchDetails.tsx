import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { api } from '@/lib/api';
import { Loader2, ArrowLeft, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useComboBet } from '@/contexts/ComboBetContext';
import { useToast } from '@/hooks/use-toast';

import { TeamAvatar } from '@/components/TeamAvatar';
import Countdown from '@/components/Countdown'; 
import Header from '@/components/Header';
import { MatchTimeline } from '@/components/MatchTimeline';
import { useWebSocket } from '@/contexts/WebSocketContext';

const MatchDetails = () => {
  const { matchId: paramSlugOrId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { addSelection, selections, removeSelectionById } = useComboBet();
  
  const { lastMatchUpdate } = useWebSocket();
  const [match, setMatch] = useState<any | null>(null);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [matchEvents, setMatchEvents] = useState<any[]>([]); // Nouvel état pour les événements

  // --- GESTION DES URLS PROPRES (SLUG) ---
  
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paramSlugOrId || '');
  const initialMatchId = isUUID ? paramSlugOrId : (location.state as any)?.matchId || null;
  
  const [matchId, setMatchId] = useState<string | null>(initialMatchId);
  const [loading, setLoading] = useState(true);
  const [activeMarket, setActiveMarket] = useState('temps-reglementaire');
  const [conflictDialog, setConflictDialog] = useState<any>({ isOpen: false, selection: null, existingSelection: null });

  // 1. Récupérer le vrai matchId si l'utilisateur accède via un lien propre (Slug) directement
  useEffect(() => {
    const resolveSlug = async () => {
      if (!matchId && paramSlugOrId && !isUUID) {
        try {
          setLoading(true);
          const res = await api.get('/matchs');
          const matches = res.data?.data || res.data || [];
          const found = matches.find((m: any) => {
            const home = m.home?.name || m.home?.nom || 'equipe';
            const away = m.away?.name || m.away?.nom || 'equipe';
            const expectedSlug = `${home}-vs-${away}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
            return expectedSlug === paramSlugOrId;
          });
          
          if (found) {
            setMatchId(found.id);
          } else {
            toast({ title: "Erreur", description: "Match introuvable", variant: "destructive" });
            navigate('/');
          }
        } catch (e) {
          navigate('/');
        }
      }
    };
    resolveSlug();
  }, [paramSlugOrId, matchId, isUUID, navigate, toast]);

  useEffect(() => {
    // Charger les joueurs une seule fois au montage
    api.get('/players').then(res => setAllPlayers(res.data || [])).catch(() => {});
  }, []);

  // Fonction pour récupérer les événements du match
  const fetchMatchEvents = async (matchId: string) => {
    try {
      const eventsRes = await api.get(`/matchs/events/${matchId}`);
      const events = eventsRes.data || [];
      setMatchEvents(events);
    } catch (error) {
      console.error('Erreur lors du chargement des événements:', error);
      setMatchEvents([]);
    }
  };

  const parseOdds = (oddsData: any) => {
    if (!oddsData) return {};
    let parsed = oddsData;
    if (typeof parsed === 'string') {
      try { parsed = JSON.parse(parsed); } catch (e) { return {}; }
    }
    // Répéter tant qu'il y a un objet { odds: ... } imbriqué
    while (parsed?.odds) {
      parsed = parsed.odds;
      if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch (e) { return {}; } }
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

  useEffect(() => {
    const controller = new AbortController();

    const fetchMatch = async (isInitial = false) => {
      if (!matchId) return;
      try {
        if (isInitial) setLoading(true);
        const matchRes = await api.get(`/matchs/${matchId}`, { signal: controller.signal });
        const data = matchRes.data;
        
        let status = 'upcoming';
        let displayStatus = 'À venir';
        let isPaused = false;

        const rawEtat = data.etat;
        const rawPauseState = data.halfPauseState;
        const isProlongation = data.isProlongation;
        const isTirAuxButs = data.isTirAuxButs;

        if (rawEtat === 'TERMINER' || rawEtat === 'FINISHED') {
          status = 'finished';
          displayStatus = 'Terminé';
        } else if (rawEtat === 'MI_TEMPS' || rawEtat === 'PAUSE' || rawPauseState === 'HALF_TIME') {
          status = 'live';
          displayStatus = 'Mi-temps';
          isPaused = true;
        } else if (rawEtat === 'EN_COURS' || rawEtat === 'LIVE') {
          status = 'live';
          if (isTirAuxButs) displayStatus = 'Tirs au but';
          else if (isProlongation) displayStatus = 'Prolongation';
          else if (rawPauseState === 'SECOND_HALF') displayStatus = '2ème MT';
          else displayStatus = '1ère MT';
        }

        const computeMinute = () => {
          if (typeof data.minute === 'number' && data.minute > 0) return data.minute;
          if (status === 'live') {
            if (isTirAuxButs) return 120; // On fige le temps pendant les tirs au but
            if (isPaused) return 45; // On fige à 45 pendant la pause
            
            const start = new Date(data.date).getTime();
            const now = Date.now();
            let elapsed = Math.floor((now - start) / 60000);
            if (elapsed < 0) elapsed = 1;
            
            if (rawPauseState === 'SECOND_HALF') {
               // On soustrait les 15 minutes de pause pour estimer le temps de la 2ème mi-temps
               let est = elapsed - 15;
               if (est < 45) est = 46;
               if (!isProlongation && est > 90) return 90; // Bloqué à 90 si pas de prolongation
               if (isProlongation && est > 120) return 120; // Bloqué à 120 si prolongation
               return est;
            }
            return elapsed > 45 ? 45 : elapsed;
          }
          return null;
        };

        let matchBets = data.bets || [];
        
        if (matchBets.length === 0 || typeof matchBets[0] === 'string') {
          try {
            // Remplacement de l'appel Admin par l'API Client pour empêcher la redirection
            const betsRes = await api.get(`/paris/match/${matchId}`, { signal: controller.signal }).catch(() => null);
            const fetchedBets = betsRes?.data;
            if (fetchedBets && fetchedBets?.length > 0) matchBets = fetchedBets;
          } catch (e) {
          }
        }

        const normalizedBets = matchBets.map((b: any) => ({ ...b, odds: parseOdds(b.odds) }));

        const mainBet = normalizedBets.find((b: any) => b.category === 'MATCH_RESULT');
        const rawOdds = mainBet ? mainBet.odds : parseOdds(data.odds);
        const homeOdd = getOddValue(rawOdds, ['V1', '1', 'home']) || 1.0;
        const drawOdd = getOddValue(rawOdds, ['X', 'draw', 'nul']) || 1.0;
        const awayOdd = getOddValue(rawOdds, ['V2', '2', 'away']) || 1.0;

        // Récupération sécurisée des pénaltys initiaux
        let initialPenalties = undefined;
        if (data.homePenalty !== undefined && data.awayPenalty !== undefined) {
          initialPenalties = { home: data.homePenalty, away: data.awayPenalty };
        } else if (data.scores?.penalties) {
          initialPenalties = data.scores.penalties;
        } else if (data.scores?.penaltiesHome !== undefined) {
          initialPenalties = { home: data.scores.penaltiesHome, away: data.scores.penaltiesAway };
        }

        setMatch({
          id: data.id,
          rawEtat,
          rawPauseState,
          homeTeam: data.home?.name || 'Équipe 1',
          awayTeam: data.away?.name || 'Équipe 2',
          homeTeamId: data.home?.id || data.home,
          awayTeamId: data.away?.id || data.away,
          homeTeamLogo: data.home?.logo,
          awayTeamLogo: data.away?.logo,
          homeScore: data.scores?.home ?? 0,
          awayScore: data.scores?.away ?? 0,
          status: status,
          displayStatus: displayStatus,
          isPaused: isPaused,
          isProlongation: isProlongation,
          isTirAuxButs: isTirAuxButs,
          minute: computeMinute(),
          startTime: data.date,
          leagueName: data.type || "Championnat",
          odds: {
            home: homeOdd,
            draw: drawOdd,
            away: awayOdd
          },
          stats: data.stats || {},
          bets: normalizedBets,
          teamQualify: data.teamQualify,
          penalties: initialPenalties
        });

        // Récupérer les événements après avoir chargé le match
        await fetchMatchEvents(matchId);
        
      } catch (error) {
        if (isInitial) toast({ title: "Erreur", description: "Données indisponibles", variant: "destructive" });
      } finally {
        if (isInitial) setLoading(false);
      }
    };
    
    fetchMatch(true);

    return () => controller.abort();
  }, [matchId]);

  // Horloge locale pour faire avancer le chronomètre en temps réel
  useEffect(() => {
    const timer = setInterval(() => {
      setMatch((prev: any) => {
        if (!prev || prev.status !== 'live' || prev.isPaused || prev.isTirAuxButs) return prev;
        
        const start = new Date(prev.startTime).getTime();
        const now = Date.now();
        let elapsed = Math.floor((now - start) / 60000);
        if (elapsed < 0) elapsed = 1;
        
        let newMinute = elapsed;
        if (prev.rawPauseState === 'SECOND_HALF') {
            let est = elapsed - 15;
            if (est < 45) est = 46;
            if (!prev.isProlongation && est > 90) est = 90;
            if (prev.isProlongation && est > 120) est = 120;
            newMinute = est;
        } else {
            newMinute = elapsed > 45 ? 45 : elapsed;
        }

        if (prev.minute !== newMinute) return { ...prev, minute: newMinute };
        return prev;
      });
    }, 10000); // Mise à jour locale toutes les 10s sans appel API
    return () => clearInterval(timer);
  }, []);

  // Mise à jour des événements via WebSocket si nécessaire
  useEffect(() => {
    if (!matchId || !lastMatchUpdate) return; 
    const updateId = lastMatchUpdate.id || (lastMatchUpdate as any).matchId;
    if (String(updateId) === String(matchId)) {
      // Si l'update contient des événements, on les récupère à nouveau
      if ((lastMatchUpdate as any).events) {
        fetchMatchEvents(matchId);
      }
      
      setMatch((prev: any) => {
        if (!prev) return prev;
        
        // Cast en 'any' pour éviter que TypeScript ne souligne les propriétés non déclarées
        const updateData = lastMatchUpdate as any;

        const newRawEtat = updateData.etat !== undefined ? updateData.etat : prev.rawEtat;
        const newRawPauseState = updateData.halfPauseState !== undefined ? updateData.halfPauseState : prev.rawPauseState;
        const newIsProlongation = updateData.isProlongation !== undefined ? updateData.isProlongation : prev.isProlongation;
        const newIsTirAuxButs = updateData.isTirAuxButs !== undefined ? updateData.isTirAuxButs : prev.isTirAuxButs;

        let status = prev.status;
        let displayStatus = prev.displayStatus;
        let isPaused = prev.isPaused;

        if (newRawEtat === 'TERMINER' || newRawEtat === 'FINISHED') {
          status = 'finished';
          displayStatus = 'Terminé';
          isPaused = false;
        } else if (newRawEtat === 'MI_TEMPS' || newRawEtat === 'PAUSE' || newRawPauseState === 'HALF_TIME') {
          status = 'live';
          displayStatus = 'Mi-temps';
          isPaused = true;
        } else if (newRawEtat === 'EN_COURS' || newRawEtat === 'LIVE') {
          status = 'live';
          if (newIsTirAuxButs) displayStatus = 'Tirs au but';
          else if (newIsProlongation) displayStatus = 'Prolongation';
          else if (newRawPauseState === 'SECOND_HALF') displayStatus = '2ème MT';
          else displayStatus = '1ère MT';
          isPaused = false;
        }
        
        let newMinute: number | null = prev.minute ?? null; 
        if (typeof updateData.minute === 'number' && updateData.minute > 0) {
           newMinute = updateData.minute;
        } else if (status === 'live') {
           if (newIsTirAuxButs) newMinute = 120;
           else if (isPaused) newMinute = 45;
           else {
             const start = new Date(prev.startTime).getTime();
             const now = Date.now();
             let elapsed = Math.floor((now - start) / 60000);
             if (elapsed < 0) elapsed = 1;

             if (newRawPauseState === 'SECOND_HALF') {
                 let est = elapsed - 15;
                 if (est < 45) est = 46;
                 if (!newIsProlongation && est > 90) est = 90;
                 if (newIsProlongation && est > 120) est = 120;
                 newMinute = est;
             } else {
                 newMinute = elapsed > 45 ? 45 : elapsed;
             }
           }
        }

        let newPenalties: any = prev.penalties; 
        if (updateData.homePenalty !== undefined && updateData.awayPenalty !== undefined) {
          newPenalties = { home: updateData.homePenalty, away: updateData.awayPenalty };
        } else if (updateData.scores?.penalties) {
          newPenalties = updateData.scores.penalties;
        } else if (updateData.scores?.penaltiesHome !== undefined) {
          newPenalties = { home: updateData.scores.penaltiesHome, away: updateData.scores.penaltiesAway };
        }

        return {
          ...prev,
          rawEtat: newRawEtat,
          rawPauseState: newRawPauseState,
          isProlongation: newIsProlongation,
          isTirAuxButs: newIsTirAuxButs,
          homeScore: updateData.scores?.home ?? prev.homeScore,
          awayScore: updateData.scores?.away ?? prev.awayScore,
          penalties: newPenalties,
          minute: newMinute,
          status,
          displayStatus,
          isPaused,
        };
      });
    }
  }, [lastMatchUpdate, matchId]); 

  // 2. Transformer l'URL avec l'ID en URL propre avec les noms d'équipes
  useEffect(() => {
    if (match && isUUID) {
      const home = match.homeTeam || 'equipe-1';
      const away = match.awayTeam || 'equipe-2';
      const cleanSlug = `${home}-vs-${away}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      
      navigate(`/match/${cleanSlug}`, { replace: true, state: { matchId: match.id } });
    }
  }, [match, isUUID, navigate]);

  const getPlayerName = (playerId: string) => {
    if (!playerId) return "Événement d'équipe";
    const p = allPlayers.find(player => String(player.id) === String(playerId) || String(player._id) === String(playerId));
    return p ? (p.name || "Joueur inconnu").trim() : "Joueur inconnu";
  };

const handleSelection = (market: string, label: string, odds: number, category: string) => {
  if (!match) return;
  if (match.status === 'finished') return;

  const isPlayerBet = category.startsWith('PLAYER_');
  const playerUuid = isPlayerBet ? category.replace('PLAYER_', '') : null;
  const searchCategory = isPlayerBet ? 'MATCH_GOAL_SCORER' : category;
  
  const foundBet = match.bets?.find((b: any) => b.category === searchCategory);
  if (!foundBet?.id) return;

  const marketId = `${match.id}_${category}`;
  

  const predictionForApi = isPlayerBet ? playerUuid : label; 

  const newSelect = {
    id: marketId,
    matchId: match.id,
    betId: foundBet.id,
    homeTeam: match.homeTeam,
    awayTeam: match.awayTeam,
    homeTeamLogo: match.homeTeamLogo,
    awayTeamLogo: match.awayTeamLogo,
    leagueName: match.leagueName,
    prediction: predictionForApi, 
    displayLabel: label,        
    marketName: market,           
    odds: odds,
    startTime: match.startTime,
    status: match.status
  };

  const existingSelection = selections.find(s => s.id === marketId);
  if (existingSelection) {
    if (existingSelection.prediction === predictionForApi) {
      removeSelectionById(marketId);
    } else {
      setConflictDialog({ isOpen: true, selection: newSelect, existingSelection });
    }
    return;
  }
  
  addSelection(newSelect);
};
  const renderMarketButton = (market: string, label: string, odds: number, category: string) => {
    const marketId = `${match?.id}_${category}`;
    const displayPrediction = `${market}: ${label}`;
    const isSelected = selections.some(s => s.id === marketId && s.prediction === displayPrediction);
    const isFinished = match?.status === 'finished';
    
    return (
      <Button
        variant={isSelected ? 'default' : 'outline'}
        disabled={isFinished}
        className={`flex-1 flex flex-col py-3 h-auto transition-all rounded-2xl border-2 ${isSelected ? 'bg-green-600 text-white border-green-600 shadow-md' : 'bg-white text-black border-gray-100 hover:border-green-200'}`}
        onClick={() => handleSelection(market, label, odds, category)}
      >
        <span className={`text-[10px] uppercase font-bold ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>{label}</span>
        <span className="text-sm font-black italic">{odds.toFixed(2)}</span>
      </Button>
    );
  };

  // OPTIMISATION: Le tableau des événements ne se recalcule que si matchEvents ou les joueurs changent
  const processedEvents = useMemo(() => {
    if (!matchEvents || matchEvents.length === 0) return [];
    return [...matchEvents].map((event: any) => {
      // Récupération du joueur depuis l'objet joueur directement
      const playerObj = event.joueur;
      const teamObj = event.equipe;
      
      let playerName = "Événement d'équipe";
      if (playerObj?.name) {
        playerName = playerObj.name;
      } else if (playerObj?.firstname || playerObj?.lastname) {
        playerName = `${playerObj.firstname || ''} ${playerObj.lastname || ''}`.trim();
      } else if (event.playerId) {
        playerName = getPlayerName(event.playerId);
      }
      
      // Traduction du type d'événement pour que le composant MatchTimeline le reconnaisse
      let normalizedType = String(event.type || event.eventType || '');
      const typeLower = normalizedType.toLowerCase();
      if (typeLower === 'but' || typeLower === 'goal') {
        normalizedType = 'goal'; 
      } else if (typeLower.includes('jaune') || typeLower.includes('yellow')) {
        normalizedType = 'yellow-card';
      } else if (typeLower.includes('rouge') || typeLower.includes('red')) {
        normalizedType = 'red-card';
      }

      // Déterminer si l'équipe est home ou away
      let teamSide = 'home';
      if (teamObj) {
        const teamId = teamObj.id;
        if (teamId === match?.homeTeamId) {
          teamSide = 'home';
        } else if (teamId === match?.awayTeamId) {
          teamSide = 'away';
        }
      }

      return {
        ...event,
        type: normalizedType, 
        minute: event.minute ?? event.minuite ?? 0, // Gère la typo "minuite" possible du backend
        player: playerName,
        team: teamSide,
      };
    })
    .sort((a: any, b: any) => a.minute - b.minute);
  }, [matchEvents, allPlayers, match?.homeTeamId, match?.awayTeamId]);

  // OPTIMISATION: Les paris sont filtrés et mis en cache
  const { btsBet, scorersBet, qualifyBet, firstHalfBet, secondHalfBet, yellowCardBet, redCardBet } = useMemo(() => {
    return {
      btsBet: match?.bets?.find((b: any) => b.category === 'BOTH_TEAMS_SCORE'),
      scorersBet: match?.bets?.find((b: any) => b.category === 'MATCH_GOAL_SCORER'),
      qualifyBet: match?.bets?.find((b: any) => b.category === 'MATCH_TEAM_QUALIFY'),
      firstHalfBet: match?.bets?.find((b: any) => b.category === 'FIRST_HALF_RESULT'),
      secondHalfBet: match?.bets?.find((b: any) => b.category === 'SECOND_HALF_RESULT'),
      yellowCardBet: match?.bets?.find((b: any) => b.category === 'YELLOW_CARD'),
      redCardBet: match?.bets?.find((b: any) => b.category === 'RED_CARD'),
    };
  }, [match?.bets]);

  // ✅ Les retours anticipés doivent toujours être placés APRÈS tous les hooks (useMemo, useEffect, etc.)
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-green-600" /></div>;
  if (!match) return <div className="min-h-screen flex flex-col items-center justify-center p-4"><Button onClick={() => navigate(-1)}><ArrowLeft className="mr-2 w-4 h-4" /> Retour</Button></div>;

  const isHomeQualified = match.teamQualify && (match.teamQualify === match.homeTeamId || match.teamQualify === match.homeTeam);
  const isAwayQualified = match.teamQualify && (match.teamQualify === match.awayTeamId || match.teamQualify === match.awayTeam);

  const hasMainOdds = match.odds && (match.odds.home > 1 || match.odds.draw > 1 || match.odds.away > 1);

  return (
    <div className="min-h-screen bg-gray-50 pb-24 font-sans">
      <Header showBack title={match.leagueName} />

      <main className="p-4 max-w-md mx-auto">
        {/* SCORE CARD */}
        <section className="bg-white rounded-[2.5rem] p-6 shadow-sm mb-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex flex-col items-center gap-3 w-1/3">
              <TeamAvatar logoUrl={match.homeTeamLogo} name={match.homeTeam} size="w-16 h-16 shadow-lg" />
              <span className="font-black text-[10px] text-center uppercase tracking-tight text-gray-800 flex items-center justify-center gap-1" title={isHomeQualified ? "Qualifié" : undefined}>
                {match.homeTeam}
                {isHomeQualified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
              </span>
            </div>

            <div className="flex flex-col items-center">
              {match.status === 'upcoming' ? (
                <div className="bg-green-50 px-4 py-2 rounded-2xl border border-green-100 flex flex-col items-center">
                  <span className="text-[9px] font-black text-green-700 uppercase tracking-tighter mb-1">Coup d'envoi</span>
                  <div className="text-green-600 font-black text-lg italic"><Countdown targetDate={match.startTime} /></div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="flex items-center gap-3 font-black text-4xl italic tracking-tighter text-gray-900">
                    <span>{match.homeScore}</span><span className="text-green-600">-</span><span>{match.awayScore}</span>
                  </div>
                  {match?.penalties?.home !== undefined && (
                    <div className="mt-1 flex flex-col items-center">
                      <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest leading-none">TAB</span>
                      <span className="text-sm font-bold text-gray-600 mt-0.5">{match?.penalties?.home} - {match?.penalties?.away}</span>
                    </div>
                  )}
                  {match?.status === 'live' && (
                    <Badge className={`mt-2 ${match?.isPaused ? 'bg-orange-500' : 'bg-red-600 animate-pulse'} border-none text-[9px] px-3 font-bold italic gap-1`}>
                      {match?.displayStatus}
                    </Badge>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col items-center gap-3 w-1/3">
              <TeamAvatar logoUrl={match.awayTeamLogo} name={match.awayTeam} size="w-16 h-16 shadow-lg" />
              <span className="font-black text-[10px] text-center uppercase tracking-tight text-gray-800 flex items-center justify-center gap-1" title={isAwayQualified ? "Qualifié" : undefined}>
                {match.awayTeam}
                {isAwayQualified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
              </span>
            </div>
          </div>
        </section>

        {/* CHRONOLOGIE (Remplaçant les statistiques) */}
        {(match.status === 'live' || match.status === 'finished') && (
          <div className="mb-6 bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-4 bg-green-500 rounded-full" />
              <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Chronologie</h4>
            </div>
            <MatchTimeline events={processedEvents} />
          </div>
        )}

        {match.status !== 'upcoming' ? (
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm text-center border border-gray-100 flex flex-col items-center">
            <ShieldAlert size={48} className="text-gray-300 mb-3" />
            <h3 className="text-lg font-black uppercase tracking-widest text-gray-800">Paris Bloqués</h3>
            <p className="text-sm text-gray-500 font-medium mt-2">Les paris ne sont plus disponibles car le match a déjà commencé ou est terminé.</p>
          </div>
        ) : (
          <Tabs defaultValue="temps-reglementaire" value={activeMarket} onValueChange={setActiveMarket} className="w-full">
            <TabsList className="w-full flex justify-start overflow-x-auto no-scrollbar bg-transparent gap-2 h-auto mb-6 p-0 pb-1 border-none shadow-none ring-0">
              {[
                'Temps-Reglementaire', 
                '1ère Mi-temps',
                '2ème Mi-temps',
                'Joueurs',
                'Cartons'
              ].map((tab) => {
                const tabValue = tab.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '-');
                return (
                  <TabsTrigger 
                    key={tab} 
                    value={tabValue} 
                    className="rounded-full px-5 py-2.5 text-[11px] font-black uppercase border border-gray-200 bg-white data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:border-green-600 transition-all shadow-sm shrink-0"
                  >
                    {tab.replace('-', ' ')}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <TabsContent value="temps-reglementaire" className="space-y-4">
              {hasMainOdds ? (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Résultat final</h4>
                   </div>
                   <div className="flex gap-2">
                     {renderMarketButton('1X2', 'V1', match.odds.home, 'MATCH_RESULT')}
                     {renderMarketButton('1X2', 'X', match.odds.draw, 'MATCH_RESULT')}
                     {renderMarketButton('1X2', 'V2', match.odds.away, 'MATCH_RESULT')}
                   </div>
                </Card>
              ) : (
                 <div className="flex flex-col items-center py-8 text-gray-300">
                    <ShieldAlert size={32} className="mb-2 opacity-20" />
                    <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
                 </div>
              )}

              {/* RESTAURATION DE "LES DEUX ÉQUIPES MARQUENT" */}
              {btsBet && (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Les deux marquent</h4>
                   </div>
                   <div className="flex gap-2">
                   {renderMarketButton('BTS', 'OUI', getOddValue(btsBet.odds, ['OUI', 'oui', 'Yes', 'yes']), 'BOTH_TEAMS_SCORE')}
                   {renderMarketButton('BTS', 'NON', getOddValue(btsBet.odds, ['NON', 'non', 'No', 'no']), 'BOTH_TEAMS_SCORE')}
                   </div>
                </Card>
              )}

              {/* ÉQUIPE QUALIFIÉE */}
              {qualifyBet && (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Équipe qualifiée</h4>
                   </div>
                   <div className="flex gap-2">
                   {renderMarketButton('Qualif', match.homeTeam, getOddValue(qualifyBet.odds, ['home', 'V1', '1']), 'MATCH_TEAM_QUALIFY')}
                   {renderMarketButton('Qualif', match.awayTeam, getOddValue(qualifyBet.odds, ['away', 'V2', '2']), 'MATCH_TEAM_QUALIFY')}
                   </div>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="1ere-mi-temps" className="space-y-4">
              {firstHalfBet ? (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Résultat 1ère mi-temps</h4>
                   </div>
                   <div className="flex gap-2">
                   {renderMarketButton('1ère MT', 'V1', getOddValue(firstHalfBet.odds, ['V1', '1']), 'FIRST_HALF_RESULT')}
                   {renderMarketButton('1ère MT', 'X', getOddValue(firstHalfBet.odds, ['X', 'draw', 'nul']), 'FIRST_HALF_RESULT')}
                   {renderMarketButton('1ère MT', 'V2', getOddValue(firstHalfBet.odds, ['V2', '2']), 'FIRST_HALF_RESULT')}
                   </div>
                </Card>
              ) : (
                 <div className="flex flex-col items-center py-8 text-gray-300">
                    <ShieldAlert size={32} className="mb-2 opacity-20" />
                    <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
                 </div>
              )}
            </TabsContent>

            <TabsContent value="2eme-mi-temps" className="space-y-4">
              {secondHalfBet ? (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Résultat 2ème mi-temps</h4>
                   </div>
                   <div className="flex gap-2">
                   {renderMarketButton('2ème MT', 'V1', getOddValue(secondHalfBet.odds, ['V1', '1']), 'SECOND_HALF_RESULT')}
                   {renderMarketButton('2ème MT', 'X', getOddValue(secondHalfBet.odds, ['X', 'draw', 'nul']), 'SECOND_HALF_RESULT')}
                   {renderMarketButton('2ème MT', 'V2', getOddValue(secondHalfBet.odds, ['V2', '2']), 'SECOND_HALF_RESULT')}
                   </div>
                </Card>
              ) : (
                 <div className="flex flex-col items-center py-8 text-gray-300">
                    <ShieldAlert size={32} className="mb-2 opacity-20" />
                    <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
                 </div>
              )}
            </TabsContent>

            <TabsContent value="joueurs" className="space-y-4">
               <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                  <div className="flex items-center gap-2 mb-5">
                     <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Buteurs</h4>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {scorersBet?.odds ? Object.entries(scorersBet.odds).map(([playerId, odd]: [string, any]) => {
                      const p = allPlayers.find(item => String(item.id) === String(playerId) || String(item._id) === String(playerId));
                      const fullName = p ? (p.name || '').trim() : `Joueur #${playerId.slice(0, 3)}`;
                      
                      return (
                        <div key={playerId} className="flex items-center justify-between p-3 border border-gray-50 rounded-2xl bg-gray-50/50">
                          <div className="flex items-center gap-3">
                             <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-[10px] font-black text-green-700">{fullName.charAt(0)}</div>
                             <div className="flex flex-col">
                               <span className="text-[12px] font-black text-gray-900 uppercase">{fullName}</span>
                               <span className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">Buteur</span>
                             </div>
                          </div>
                          <div className="w-20">
                            {renderMarketButton('Buteur', fullName, Number(odd), `PLAYER_${playerId}`)}
                          </div>
                        </div>
                      );
                    }) : (
                      <div className="flex flex-col items-center py-8 text-gray-300">
                         <ShieldAlert size={32} className="mb-2 opacity-20" />
                         <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
                      </div>
                    )}
                  </div>
               </Card>
            </TabsContent>

            <TabsContent value="cartons" className="space-y-4">
              {yellowCardBet && (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-yellow-400 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Au moins 1 carton jaune</h4>
                   </div>
                   <div className="flex gap-2">
                   {renderMarketButton('Carton Jaune', 'OUI', getOddValue(yellowCardBet.odds, ['over_0.5', 'oui', 'Yes']), 'YELLOW_CARD')}
                   {renderMarketButton('Carton Jaune', 'NON', getOddValue(yellowCardBet.odds, ['under_0.5', 'non', 'No']), 'YELLOW_CARD')}
                   </div>
                </Card>
              )}

              {redCardBet && (
                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                   <div className="flex items-center gap-2 mb-4">
                     <div className="w-1.5 h-4 bg-red-600 rounded-full" />
                     <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Au moins 1 carton rouge</h4>
                   </div>
                   <div className="flex gap-2">
                   {renderMarketButton('Carton Rouge', 'OUI', getOddValue(redCardBet.odds, ['over_0.5', 'oui', 'Yes']), 'RED_CARD')}
                   {renderMarketButton('Carton Rouge', 'NON', getOddValue(redCardBet.odds, ['under_0.5', 'non', 'No']), 'RED_CARD')}
                   </div>
                </Card>
              )}
              
              {!yellowCardBet && !redCardBet && (
                 <div className="flex flex-col items-center py-8 text-gray-300">
                    <ShieldAlert size={32} className="mb-2 opacity-20" />
                    <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
                 </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* CONFLICT DIALOG (Maintenant visuellement implémenté !) */}
      <Dialog open={conflictDialog.isOpen} onOpenChange={(open) => setConflictDialog((prev: any) => ({ ...prev, isOpen: open }))}>
        <DialogContent className="rounded-3xl w-[90%] max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-center text-gray-900">Remplacer le pari ?</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-gray-500 text-center">Vous avez déjà sélectionné un pari pour cette catégorie.</p>
            <div className="flex flex-col gap-2">
              <div className="p-3 bg-red-50 text-red-600 rounded-xl flex justify-between items-center text-sm border border-red-100">
                <span className="line-through opacity-70">{conflictDialog.existingSelection?.displayLabel}</span>
                <span className="font-bold">Ancien</span>
              </div>
              <div className="p-3 bg-green-50 text-green-700 rounded-xl flex justify-between items-center text-sm border border-green-200 shadow-sm">
                <span className="font-bold">{conflictDialog.selection?.displayLabel}</span>
                <span className="font-black">Nouveau</span>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1 rounded-xl h-12" onClick={() => setConflictDialog({ isOpen: false, selection: null, existingSelection: null })}>Annuler</Button>
              <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl h-12 font-bold" onClick={() => {
                if (conflictDialog.existingSelection) removeSelectionById(conflictDialog.existingSelection.id);
                if (conflictDialog.selection) addSelection(conflictDialog.selection);
                setConflictDialog({ isOpen: false, selection: null, existingSelection: null });
              }}>Remplacer</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MatchDetails;

// import React, { useState, useEffect, useMemo } from 'react';
// import { useParams, useNavigate, useLocation } from 'react-router-dom';
// import { api } from '@/lib/api';
// import { Loader2, ArrowLeft, ShieldAlert, CheckCircle2 } from 'lucide-react';
// import { Button } from '@/components/ui/button';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { Card, CardContent } from '@/components/ui/card';
// import { Badge } from '@/components/ui/badge';
// import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
// import { useComboBet } from '@/contexts/ComboBetContext';
// import { useToast } from '@/hooks/use-toast';

// import { TeamAvatar } from '@/components/TeamAvatar';
// import Countdown from '@/components/Countdown'; 
// import Header from '@/components/Header';
// import { MatchTimeline } from '@/components/MatchTimeline';
// import { useWebSocket } from '@/contexts/WebSocketContext';

// const MatchDetails = () => {
//   const { matchId: paramSlugOrId } = useParams<{ matchId: string }>();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const { toast } = useToast();
//   const { addSelection, selections, removeSelectionById } = useComboBet();
  
//   const { lastMatchUpdate } = useWebSocket();
//   const [match, setMatch] = useState<any | null>(null);
//   const [allPlayers, setAllPlayers] = useState<any[]>([]);

//   // --- GESTION DES URLS PROPRES (SLUG) ---
  
//   const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paramSlugOrId || '');
//   const initialMatchId = isUUID ? paramSlugOrId : (location.state as any)?.matchId || null;
  
//   const [matchId, setMatchId] = useState<string | null>(initialMatchId);
//   const [loading, setLoading] = useState(true);
//   const [activeMarket, setActiveMarket] = useState('temps-reglementaire');
//   const [conflictDialog, setConflictDialog] = useState<any>({ isOpen: false, selection: null, existingSelection: null });

//   // 1. Récupérer le vrai matchId si l'utilisateur accède via un lien propre (Slug) directement
//   useEffect(() => {
//     const resolveSlug = async () => {
//       if (!matchId && paramSlugOrId && !isUUID) {
//         try {
//           setLoading(true);
//           const res = await api.get('/matchs');
//           const matches = res.data?.data || res.data || [];
//           const found = matches.find((m: any) => {
//             const home = m.home?.name || m.home?.nom || 'equipe';
//             const away = m.away?.name || m.away?.nom || 'equipe';
//             const expectedSlug = `${home}-vs-${away}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
//             return expectedSlug === paramSlugOrId;
//           });
          
//           if (found) {
//             setMatchId(found.id);
//           } else {
//             toast({ title: "Erreur", description: "Match introuvable", variant: "destructive" });
//             navigate('/');
//           }
//         } catch (e) {
//           navigate('/');
//         }
//       }
//     };
//     resolveSlug();
//   }, [paramSlugOrId, matchId, isUUID, navigate, toast]);

//   useEffect(() => {
//     // Charger les joueurs une seule fois au montage
//     api.get('/players').then(res => setAllPlayers(res.data || [])).catch(() => {});
//   }, []);

//   const parseOdds = (oddsData: any) => {
//     if (!oddsData) return {};
//     let parsed = oddsData;
//     if (typeof parsed === 'string') {
//       try { parsed = JSON.parse(parsed); } catch (e) { return {}; }
//     }
//     // Répéter tant qu'il y a un objet { odds: ... } imbriqué
//     while (parsed?.odds) {
//       parsed = parsed.odds;
//       if (typeof parsed === 'string') { try { parsed = JSON.parse(parsed); } catch (e) { return {}; } }
//     }
//     return parsed;
//   };

//   const getOddValue = (oddsObj: any, keys: string[]) => {
//     if (!oddsObj) return 0;
//     for (const key of keys) {
//       if (oddsObj[key] !== undefined && oddsObj[key] !== null) {
//         const val = Number(oddsObj[key]);
//         if (!isNaN(val) && val > 0) return val;
//       }
//     }
//     return 0;
//   };

//   useEffect(() => {
//     const controller = new AbortController();

//     const fetchMatch = async (isInitial = false) => {
//       if (!matchId) return;
//       try {
//         if (isInitial) setLoading(true);
//         const matchRes = await api.get(`/matchs/${matchId}`, { signal: controller.signal });
//         const data = matchRes.data;
        
//         let status = 'upcoming';
//         let displayStatus = 'À venir';
//         let isPaused = false;

//         const rawEtat = data.etat;
//         const rawPauseState = data.halfPauseState;
//         const isProlongation = data.isProlongation;
//         const isTirAuxButs = data.isTirAuxButs;

//         if (rawEtat === 'TERMINER' || rawEtat === 'FINISHED') {
//           status = 'finished';
//           displayStatus = 'Terminé';
//         } else if (rawEtat === 'MI_TEMPS' || rawEtat === 'PAUSE' || rawPauseState === 'HALF_TIME') {
//           status = 'live';
//           displayStatus = 'Mi-temps';
//           isPaused = true;
//         } else if (rawEtat === 'EN_COURS' || rawEtat === 'LIVE') {
//           status = 'live';
//           if (isTirAuxButs) displayStatus = 'Tirs au but';
//           else if (isProlongation) displayStatus = 'Prolongation';
//           else if (rawPauseState === 'SECOND_HALF') displayStatus = '2ème MT';
//           else displayStatus = '1ère MT';
//         }

//         const computeMinute = () => {
//           if (typeof data.minute === 'number' && data.minute > 0) return data.minute;
//           if (status === 'live') {
//             if (isTirAuxButs) return 120; // On fige le temps pendant les tirs au but
//             if (isPaused) return 45; // On fige à 45 pendant la pause
            
//             const start = new Date(data.date).getTime();
//             const now = Date.now();
//             let elapsed = Math.floor((now - start) / 60000);
//             if (elapsed < 0) elapsed = 1;
            
//             if (rawPauseState === 'SECOND_HALF') {
//                // On soustrait les 15 minutes de pause pour estimer le temps de la 2ème mi-temps
//                let est = elapsed - 15;
//                if (est < 45) est = 46;
//                if (!isProlongation && est > 90) return 90; // Bloqué à 90 si pas de prolongation
//                if (isProlongation && est > 120) return 120; // Bloqué à 120 si prolongation
//                return est;
//             }
//             return elapsed > 45 ? 45 : elapsed;
//           }
//           return null;
//         };

//         let matchBets = data.bets || [];
        
//         if (matchBets.length === 0 || typeof matchBets[0] === 'string') {
//           try {
//             // Remplacement de l'appel Admin par l'API Client pour empêcher la redirection
//             const betsRes = await api.get(`/paris/match/${matchId}`, { signal: controller.signal }).catch(() => null);
//             const fetchedBets = betsRes?.data;
//             if (fetchedBets && fetchedBets?.length > 0) matchBets = fetchedBets;
//           } catch (e) {
//           }
//         }

//         const normalizedBets = matchBets.map((b: any) => ({ ...b, odds: parseOdds(b.odds) }));

//         const mainBet = normalizedBets.find((b: any) => b.category === 'MATCH_RESULT');
//         const rawOdds = mainBet ? mainBet.odds : parseOdds(data.odds);
//         const homeOdd = getOddValue(rawOdds, ['V1', '1', 'home']) || 1.0;
//         const drawOdd = getOddValue(rawOdds, ['X', 'draw', 'nul']) || 1.0;
//         const awayOdd = getOddValue(rawOdds, ['V2', '2', 'away']) || 1.0;

//         // Récupération sécurisée des pénaltys initiaux
//         let initialPenalties = undefined;
//         if (data.homePenalty !== undefined && data.awayPenalty !== undefined) {
//           initialPenalties = { home: data.homePenalty, away: data.awayPenalty };
//         } else if (data.scores?.penalties) {
//           initialPenalties = data.scores.penalties;
//         } else if (data.scores?.penaltiesHome !== undefined) {
//           initialPenalties = { home: data.scores.penaltiesHome, away: data.scores.penaltiesAway };
//         }

//         setMatch({
//           id: data.id,
//           rawEtat,
//           rawPauseState,
//           homeTeam: data.home?.name || 'Équipe 1',
//           awayTeam: data.away?.name || 'Équipe 2',
//           homeTeamId: data.home?.id || data.home,
//           awayTeamId: data.away?.id || data.away,
//           homeTeamLogo: data.home?.logo,
//           awayTeamLogo: data.away?.logo,
//           homeScore: data.scores?.home ?? 0,
//           awayScore: data.scores?.away ?? 0,
//           status: status,
//           displayStatus: displayStatus,
//           isPaused: isPaused,
//           isProlongation: isProlongation,
//           isTirAuxButs: isTirAuxButs,
//           minute: computeMinute(),
//           startTime: data.date,
//           leagueName: data.type || "Championnat",
//           odds: {
//             home: homeOdd,
//             draw: drawOdd,
//             away: awayOdd
//           },
//           stats: data.stats || {},
//           bets: normalizedBets,
//           events: data.events || [],
//           teamQualify: data.teamQualify,
//           penalties: initialPenalties
//         });
//       } catch (error) {
//         if (isInitial) toast({ title: "Erreur", description: "Données indisponibles", variant: "destructive" });
//       } finally {
//         if (isInitial) setLoading(false);
//       }
//     };
    
//     fetchMatch(true);

//     return () => controller.abort();
//   }, [matchId]);

//   // Horloge locale pour faire avancer le chronomètre en temps réel
//   useEffect(() => {
//     const timer = setInterval(() => {
//       setMatch((prev: any) => {
//         if (!prev || prev.status !== 'live' || prev.isPaused || prev.isTirAuxButs) return prev;
        
//         const start = new Date(prev.startTime).getTime();
//         const now = Date.now();
//         let elapsed = Math.floor((now - start) / 60000);
//         if (elapsed < 0) elapsed = 1;
        
//         let newMinute = elapsed;
//         if (prev.rawPauseState === 'SECOND_HALF') {
//             let est = elapsed - 15;
//             if (est < 45) est = 46;
//             if (!prev.isProlongation && est > 90) est = 90;
//             if (prev.isProlongation && est > 120) est = 120;
//             newMinute = est;
//         } else {
//             newMinute = elapsed > 45 ? 45 : elapsed;
//         }

//         if (prev.minute !== newMinute) return { ...prev, minute: newMinute };
//         return prev;
//       });
//     }, 10000); // Mise à jour locale toutes les 10s sans appel API
//     return () => clearInterval(timer);
//   }, []);

//   useEffect(() => {
//     if (!matchId || !lastMatchUpdate) return; 
//     const updateId = lastMatchUpdate.id || (lastMatchUpdate as any).matchId;
//     if (String(updateId) === String(matchId)) {
//       setMatch((prev: any) => {
//         if (!prev) return prev;
        
//         // Cast en 'any' pour éviter que TypeScript ne souligne les propriétés non déclarées
//         const updateData = lastMatchUpdate as any;

//         const newRawEtat = updateData.etat !== undefined ? updateData.etat : prev.rawEtat;
//         const newRawPauseState = updateData.halfPauseState !== undefined ? updateData.halfPauseState : prev.rawPauseState;
//         const newIsProlongation = updateData.isProlongation !== undefined ? updateData.isProlongation : prev.isProlongation;
//         const newIsTirAuxButs = updateData.isTirAuxButs !== undefined ? updateData.isTirAuxButs : prev.isTirAuxButs;

//         let status = prev.status;
//         let displayStatus = prev.displayStatus;
//         let isPaused = prev.isPaused;

//         if (newRawEtat === 'TERMINER' || newRawEtat === 'FINISHED') {
//           status = 'finished';
//           displayStatus = 'Terminé';
//           isPaused = false;
//         } else if (newRawEtat === 'MI_TEMPS' || newRawEtat === 'PAUSE' || newRawPauseState === 'HALF_TIME') {
//           status = 'live';
//           displayStatus = 'Mi-temps';
//           isPaused = true;
//         } else if (newRawEtat === 'EN_COURS' || newRawEtat === 'LIVE') {
//           status = 'live';
//           if (newIsTirAuxButs) displayStatus = 'Tirs au but';
//           else if (newIsProlongation) displayStatus = 'Prolongation';
//           else if (newRawPauseState === 'SECOND_HALF') displayStatus = '2ème MT';
//           else displayStatus = '1ère MT';
//           isPaused = false;
//         }
        
//         let newMinute: number | null = prev.minute ?? null; 
//         if (typeof updateData.minute === 'number' && updateData.minute > 0) {
//            newMinute = updateData.minute;
//         } else if (status === 'live') {
//            if (newIsTirAuxButs) newMinute = 120;
//            else if (isPaused) newMinute = 45;
//            else {
//              const start = new Date(prev.startTime).getTime();
//              const now = Date.now();
//              let elapsed = Math.floor((now - start) / 60000);
//              if (elapsed < 0) elapsed = 1;

//              if (newRawPauseState === 'SECOND_HALF') {
//                  let est = elapsed - 15;
//                  if (est < 45) est = 46;
//                  if (!newIsProlongation && est > 90) est = 90;
//                  if (newIsProlongation && est > 120) est = 120;
//                  newMinute = est;
//              } else {
//                  newMinute = elapsed > 45 ? 45 : elapsed;
//              }
//            }
//         }

//         let newPenalties: any = prev.penalties; 
//         if (updateData.homePenalty !== undefined && updateData.awayPenalty !== undefined) {
//           newPenalties = { home: updateData.homePenalty, away: updateData.awayPenalty };
//         } else if (updateData.scores?.penalties) {
//           newPenalties = updateData.scores.penalties;
//         } else if (updateData.scores?.penaltiesHome !== undefined) {
//           newPenalties = { home: updateData.scores.penaltiesHome, away: updateData.scores.penaltiesAway };
//         }

//         return {
//           ...prev,
//           rawEtat: newRawEtat,
//           rawPauseState: newRawPauseState,
//           isProlongation: newIsProlongation,
//           isTirAuxButs: newIsTirAuxButs,
//           homeScore: updateData.scores?.home ?? prev.homeScore,
//           awayScore: updateData.scores?.away ?? prev.awayScore,
//           penalties: newPenalties,
//           minute: newMinute,
//           status,
//           displayStatus,
//           isPaused,
//           events: updateData.events || prev.events, 
//         };
//       });
//     }
//   }, [lastMatchUpdate, matchId]); 

//   // 2. Transformer l'URL avec l'ID en URL propre avec les noms d'équipes
//   useEffect(() => {
//     if (match && isUUID) {
//       const home = match.homeTeam || 'equipe-1';
//       const away = match.awayTeam || 'equipe-2';
//       const cleanSlug = `${home}-vs-${away}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      
//       navigate(`/match/${cleanSlug}`, { replace: true, state: { matchId: match.id } });
//     }
//   }, [match, isUUID, navigate]);

//   const getPlayerName = (playerId: string) => {
//     if (!playerId) return "Événement d'équipe";
//     const p = allPlayers.find(player => String(player.id) === String(playerId) || String(player._id) === String(playerId));
//     return p ? (p.name || "Joueur inconnu").trim() : "Joueur inconnu";
//   };

// const handleSelection = (market: string, label: string, odds: number, category: string) => {
//   if (!match) return;
//   if (match.status === 'finished') return;

//   const isPlayerBet = category.startsWith('PLAYER_');
//   const playerUuid = isPlayerBet ? category.replace('PLAYER_', '') : null;
//   const searchCategory = isPlayerBet ? 'MATCH_GOAL_SCORER' : category;
  
//   const foundBet = match.bets?.find((b: any) => b.category === searchCategory);
//   if (!foundBet?.id) return;

//   const marketId = `${match.id}_${category}`;
  

//   const predictionForApi = isPlayerBet ? playerUuid : label; 

//   const newSelect = {
//     id: marketId,
//     matchId: match.id,
//     betId: foundBet.id,
//     homeTeam: match.homeTeam,
//     awayTeam: match.awayTeam,
//     homeTeamLogo: match.homeTeamLogo,
//     awayTeamLogo: match.awayTeamLogo,
//     leagueName: match.leagueName,
//     prediction: predictionForApi, 
//     displayLabel: label,        
//     marketName: market,           
//     odds: odds,
//     startTime: match.startTime,
//     status: match.status
//   };

//   const existingSelection = selections.find(s => s.id === marketId);
//   if (existingSelection) {
//     if (existingSelection.prediction === predictionForApi) {
//       removeSelectionById(marketId);
//     } else {
//       setConflictDialog({ isOpen: true, selection: newSelect, existingSelection });
//     }
//     return;
//   }
  
//   addSelection(newSelect);
// };
//   const renderMarketButton = (market: string, label: string, odds: number, category: string) => {
//     const marketId = `${match?.id}_${category}`;
//     const displayPrediction = `${market}: ${label}`;
//     const isSelected = selections.some(s => s.id === marketId && s.prediction === displayPrediction);
//     const isFinished = match?.status === 'finished';
    
//     return (
//       <Button
//         variant={isSelected ? 'default' : 'outline'}
//         disabled={isFinished}
//         className={`flex-1 flex flex-col py-3 h-auto transition-all rounded-2xl border-2 ${isSelected ? 'bg-green-600 text-white border-green-600 shadow-md' : 'bg-white text-black border-gray-100 hover:border-green-200'}`}
//         onClick={() => handleSelection(market, label, odds, category)}
//       >
//         <span className={`text-[10px] uppercase font-bold ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>{label}</span>
//         <span className="text-sm font-black italic">{odds.toFixed(2)}</span>
//       </Button>
//     );
//   };

//   // OPTIMISATION: Le tableau des événements ne se recalcule que si les événements ou les joueurs changent
//   const processedEvents = useMemo(() => {
//     if (!match?.events) return [];
//     return [...match.events].map((event: any) => {
//       const rawPlayerId = event.player?.id || event.player || event.playerId || event.joueur?.id || event.joueur;
//       const rawTeamId = event.team?.id || event.team || event.teamId || event.equipe?.id || event.equipe;
      
//       let playerName = "Événement d'équipe";
//       if (event.joueur?.firstname || event.player?.firstname) {
//         const p = event.joueur || event.player;
//         playerName = `${p.firstname || ''} ${p.lastname || ''}`.trim();
//       } else if (rawPlayerId) {
//         playerName = getPlayerName(rawPlayerId);
//       }
      
//       // Traduction du type d'événement pour que le composant MatchTimeline le reconnaisse
//       let normalizedType = String(event.type || event.eventType || '');
//       const typeLower = normalizedType.toLowerCase();
//       if (typeLower === 'but' || typeLower === 'goal') {
//         normalizedType = 'goal'; 
//       } else if (typeLower.includes('jaune') || typeLower.includes('yellow')) {
//         normalizedType = 'yellow-card';
//       } else if (typeLower.includes('rouge') || typeLower.includes('red')) {
//         normalizedType = 'red-card';
//       }

//       return {
//         ...event,
//         type: normalizedType, 
//         minute: event.minute ?? event.minuite ?? 0, // Gère la typo "minuite" possible du backend
//         player: playerName,
//         team: String(rawTeamId) === String(match.homeTeamId) ? 'home' : 'away',
//       };
//     })
//     .sort((a: any, b: any) => a.minute - b.minute);
//   }, [match?.events, allPlayers, match?.homeTeamId]);

//   // OPTIMISATION: Les paris sont filtrés et mis en cache
//   const { btsBet, scorersBet, qualifyBet, firstHalfBet, secondHalfBet, yellowCardBet, redCardBet } = useMemo(() => {
//     return {
//       btsBet: match?.bets?.find((b: any) => b.category === 'BOTH_TEAMS_SCORE'),
//       scorersBet: match?.bets?.find((b: any) => b.category === 'MATCH_GOAL_SCORER'),
//       qualifyBet: match?.bets?.find((b: any) => b.category === 'MATCH_TEAM_QUALIFY'),
//       firstHalfBet: match?.bets?.find((b: any) => b.category === 'FIRST_HALF_RESULT'),
//       secondHalfBet: match?.bets?.find((b: any) => b.category === 'SECOND_HALF_RESULT'),
//       yellowCardBet: match?.bets?.find((b: any) => b.category === 'YELLOW_CARD'),
//       redCardBet: match?.bets?.find((b: any) => b.category === 'RED_CARD'),
//     };
//   }, [match?.bets]);

//   // ✅ Les retours anticipés doivent toujours être placés APRÈS tous les hooks (useMemo, useEffect, etc.)
//   if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-green-600" /></div>;
//   if (!match) return <div className="min-h-screen flex flex-col items-center justify-center p-4"><Button onClick={() => navigate(-1)}><ArrowLeft className="mr-2 w-4 h-4" /> Retour</Button></div>;

//   const isHomeQualified = match.teamQualify && (match.teamQualify === match.homeTeamId || match.teamQualify === match.homeTeam);
//   const isAwayQualified = match.teamQualify && (match.teamQualify === match.awayTeamId || match.teamQualify === match.awayTeam);

//   const hasMainOdds = match.odds && (match.odds.home > 1 || match.odds.draw > 1 || match.odds.away > 1);

//   return (
//     <div className="min-h-screen bg-gray-50 pb-24 font-sans">
//       <Header showBack title={match.leagueName} />

//       <main className="p-4 max-w-md mx-auto">
//         {/* SCORE CARD */}
//         <section className="bg-white rounded-[2.5rem] p-6 shadow-sm mb-6 border border-gray-100">
//           <div className="flex items-center justify-between">
//             <div className="flex flex-col items-center gap-3 w-1/3">
//               <TeamAvatar logoUrl={match.homeTeamLogo} name={match.homeTeam} size="w-16 h-16 shadow-lg" />
//               <span className="font-black text-[10px] text-center uppercase tracking-tight text-gray-800 flex items-center justify-center gap-1" title={isHomeQualified ? "Qualifié" : undefined}>
//                 {match.homeTeam}
//                 {isHomeQualified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
//               </span>
//             </div>

//             <div className="flex flex-col items-center">
//               {match.status === 'upcoming' ? (
//                 <div className="bg-green-50 px-4 py-2 rounded-2xl border border-green-100 flex flex-col items-center">
//                   <span className="text-[9px] font-black text-green-700 uppercase tracking-tighter mb-1">Coup d'envoi</span>
//                   <div className="text-green-600 font-black text-lg italic"><Countdown targetDate={match.startTime} /></div>
//                 </div>
//               ) : (
//                 <div className="flex flex-col items-center">
//                   <div className="flex items-center gap-3 font-black text-4xl italic tracking-tighter text-gray-900">
//                     <span>{match.homeScore}</span><span className="text-green-600">-</span><span>{match.awayScore}</span>
//                   </div>
//                   {match?.penalties?.home !== undefined && (
//                     <div className="mt-1 flex flex-col items-center">
//                       <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest leading-none">TAB</span>
//                       <span className="text-sm font-bold text-gray-600 mt-0.5">{match?.penalties?.home} - {match?.penalties?.away}</span>
//                     </div>
//                   )}
//                   {match?.status === 'live' && (
//                     <Badge className={`mt-2 ${match?.isPaused ? 'bg-orange-500' : 'bg-red-600 animate-pulse'} border-none text-[9px] px-3 font-bold italic gap-1`}>
//                       {match?.displayStatus}
//                     </Badge>
//                   )}
//                 </div>
//               )}
//             </div>

//             <div className="flex flex-col items-center gap-3 w-1/3">
//               <TeamAvatar logoUrl={match.awayTeamLogo} name={match.awayTeam} size="w-16 h-16 shadow-lg" />
//               <span className="font-black text-[10px] text-center uppercase tracking-tight text-gray-800 flex items-center justify-center gap-1" title={isAwayQualified ? "Qualifié" : undefined}>
//                 {match.awayTeam}
//                 {isAwayQualified && <CheckCircle2 className="w-4 h-4 text-green-500" />}
//               </span>
//             </div>
//           </div>
//         </section>

//         {/* CHRONOLOGIE (Remplaçant les statistiques) */}
//         {(match.status === 'live' || match.status === 'finished') && (
//           <div className="mb-6 bg-white rounded-[2.5rem] p-6 shadow-sm border border-gray-100">
//             <div className="flex items-center gap-2 mb-4">
//               <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//               <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Chronologie</h4>
//             </div>
//             <MatchTimeline events={processedEvents} />
//           </div>
//         )}

//         {match.status !== 'upcoming' ? (
//           <div className="bg-white rounded-[2.5rem] p-8 shadow-sm text-center border border-gray-100 flex flex-col items-center">
//             <ShieldAlert size={48} className="text-gray-300 mb-3" />
//             <h3 className="text-lg font-black uppercase tracking-widest text-gray-800">Paris Bloqués</h3>
//             <p className="text-sm text-gray-500 font-medium mt-2">Les paris ne sont plus disponibles car le match a déjà commencé ou est terminé.</p>
//           </div>
//         ) : (
//           <Tabs defaultValue="temps-reglementaire" value={activeMarket} onValueChange={setActiveMarket} className="w-full">
//             <TabsList className="w-full flex justify-start overflow-x-auto no-scrollbar bg-transparent gap-2 h-auto mb-6 p-0 pb-1 border-none shadow-none ring-0">
//               {[
//                 'Temps-Reglementaire', 
//                 '1ère Mi-temps',
//                 '2ème Mi-temps',
//                 'Joueurs',
//                 'Cartons'
//               ].map((tab) => {
//                 const tabValue = tab.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '-');
//                 return (
//                   <TabsTrigger 
//                     key={tab} 
//                     value={tabValue} 
//                     className="rounded-full px-5 py-2.5 text-[11px] font-black uppercase border border-gray-200 bg-white data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:border-green-600 transition-all shadow-sm shrink-0"
//                   >
//                     {tab.replace('-', ' ')}
//                   </TabsTrigger>
//                 );
//               })}
//             </TabsList>

//             <TabsContent value="temps-reglementaire" className="space-y-4">
//               {hasMainOdds ? (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Résultat final</h4>
//                    </div>
//                    <div className="flex gap-2">
//                      {renderMarketButton('1X2', 'V1', match.odds.home, 'MATCH_RESULT')}
//                      {renderMarketButton('1X2', 'X', match.odds.draw, 'MATCH_RESULT')}
//                      {renderMarketButton('1X2', 'V2', match.odds.away, 'MATCH_RESULT')}
//                    </div>
//                 </Card>
//               ) : (
//                  <div className="flex flex-col items-center py-8 text-gray-300">
//                     <ShieldAlert size={32} className="mb-2 opacity-20" />
//                     <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
//                  </div>
//               )}

//               {/* RESTAURATION DE "LES DEUX ÉQUIPES MARQUENT" */}
//               {btsBet && (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Les deux marquent</h4>
//                    </div>
//                    <div className="flex gap-2">
//                    {renderMarketButton('BTS', 'OUI', getOddValue(btsBet.odds, ['OUI', 'oui', 'Yes', 'yes']), 'BOTH_TEAMS_SCORE')}
//                    {renderMarketButton('BTS', 'NON', getOddValue(btsBet.odds, ['NON', 'non', 'No', 'no']), 'BOTH_TEAMS_SCORE')}
//                    </div>
//                 </Card>
//               )}

//               {/* ÉQUIPE QUALIFIÉE */}
//               {qualifyBet && (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Équipe qualifiée</h4>
//                    </div>
//                    <div className="flex gap-2">
//                    {renderMarketButton('Qualif', match.homeTeam, getOddValue(qualifyBet.odds, ['home', 'V1', '1']), 'MATCH_TEAM_QUALIFY')}
//                    {renderMarketButton('Qualif', match.awayTeam, getOddValue(qualifyBet.odds, ['away', 'V2', '2']), 'MATCH_TEAM_QUALIFY')}
//                    </div>
//                 </Card>
//               )}
//             </TabsContent>

//             <TabsContent value="1ere-mi-temps" className="space-y-4">
//               {firstHalfBet ? (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Résultat 1ère mi-temps</h4>
//                    </div>
//                    <div className="flex gap-2">
//                    {renderMarketButton('1ère MT', 'V1', getOddValue(firstHalfBet.odds, ['V1', '1']), 'FIRST_HALF_RESULT')}
//                    {renderMarketButton('1ère MT', 'X', getOddValue(firstHalfBet.odds, ['X', 'draw', 'nul']), 'FIRST_HALF_RESULT')}
//                    {renderMarketButton('1ère MT', 'V2', getOddValue(firstHalfBet.odds, ['V2', '2']), 'FIRST_HALF_RESULT')}
//                    </div>
//                 </Card>
//               ) : (
//                  <div className="flex flex-col items-center py-8 text-gray-300">
//                     <ShieldAlert size={32} className="mb-2 opacity-20" />
//                     <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
//                  </div>
//               )}
//             </TabsContent>

//             <TabsContent value="2eme-mi-temps" className="space-y-4">
//               {secondHalfBet ? (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Résultat 2ème mi-temps</h4>
//                    </div>
//                    <div className="flex gap-2">
//                    {renderMarketButton('2ème MT', 'V1', getOddValue(secondHalfBet.odds, ['V1', '1']), 'SECOND_HALF_RESULT')}
//                    {renderMarketButton('2ème MT', 'X', getOddValue(secondHalfBet.odds, ['X', 'draw', 'nul']), 'SECOND_HALF_RESULT')}
//                    {renderMarketButton('2ème MT', 'V2', getOddValue(secondHalfBet.odds, ['V2', '2']), 'SECOND_HALF_RESULT')}
//                    </div>
//                 </Card>
//               ) : (
//                  <div className="flex flex-col items-center py-8 text-gray-300">
//                     <ShieldAlert size={32} className="mb-2 opacity-20" />
//                     <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
//                  </div>
//               )}
//             </TabsContent>

//             <TabsContent value="joueurs" className="space-y-4">
//                <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                   <div className="flex items-center gap-2 mb-5">
//                      <div className="w-1.5 h-4 bg-green-500 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Buteurs</h4>
//                   </div>
//                   <div className="grid grid-cols-1 gap-2">
//                     {scorersBet?.odds ? Object.entries(scorersBet.odds).map(([playerId, odd]: [string, any]) => {
//                       const p = allPlayers.find(item => String(item.id) === String(playerId) || String(item._id) === String(playerId));
//                       const fullName = p ? (p.name || '').trim() : `Joueur #${playerId.slice(0, 3)}`;
                      
//                       return (
//                         <div key={playerId} className="flex items-center justify-between p-3 border border-gray-50 rounded-2xl bg-gray-50/50">
//                           <div className="flex items-center gap-3">
//                              <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-[10px] font-black text-green-700">{fullName.charAt(0)}</div>
//                              <div className="flex flex-col">
//                                <span className="text-[12px] font-black text-gray-900 uppercase">{fullName}</span>
//                                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">Buteur</span>
//                              </div>
//                           </div>
//                           <div className="w-20">
//                             {renderMarketButton('Buteur', fullName, Number(odd), `PLAYER_${playerId}`)}
//                           </div>
//                         </div>
//                       );
//                     }) : (
//                       <div className="flex flex-col items-center py-8 text-gray-300">
//                          <ShieldAlert size={32} className="mb-2 opacity-20" />
//                          <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
//                       </div>
//                     )}
//                   </div>
//                </Card>
//             </TabsContent>

//             <TabsContent value="cartons" className="space-y-4">
//               {yellowCardBet && (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-yellow-400 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Au moins 1 carton jaune</h4>
//                    </div>
//                    <div className="flex gap-2">
//                    {renderMarketButton('Carton Jaune', 'OUI', getOddValue(yellowCardBet.odds, ['over_0.5', 'oui', 'Yes']), 'YELLOW_CARD')}
//                    {renderMarketButton('Carton Jaune', 'NON', getOddValue(yellowCardBet.odds, ['under_0.5', 'non', 'No']), 'YELLOW_CARD')}
//                    </div>
//                 </Card>
//               )}

//               {redCardBet && (
//                 <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
//                    <div className="flex items-center gap-2 mb-4">
//                      <div className="w-1.5 h-4 bg-red-600 rounded-full" />
//                      <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Au moins 1 carton rouge</h4>
//                    </div>
//                    <div className="flex gap-2">
//                    {renderMarketButton('Carton Rouge', 'OUI', getOddValue(redCardBet.odds, ['over_0.5', 'oui', 'Yes']), 'RED_CARD')}
//                    {renderMarketButton('Carton Rouge', 'NON', getOddValue(redCardBet.odds, ['under_0.5', 'non', 'No']), 'RED_CARD')}
//                    </div>
//                 </Card>
//               )}
              
//               {!yellowCardBet && !redCardBet && (
//                  <div className="flex flex-col items-center py-8 text-gray-300">
//                     <ShieldAlert size={32} className="mb-2 opacity-20" />
//                     <p className="text-[10px] font-black uppercase tracking-widest italic">Cotes indisponibles</p>
//                  </div>
//               )}
//             </TabsContent>
//           </Tabs>
//         )}
//       </main>

//       {/* CONFLICT DIALOG (Maintenant visuellement implémenté !) */}
//       <Dialog open={conflictDialog.isOpen} onOpenChange={(open) => setConflictDialog((prev: any) => ({ ...prev, isOpen: open }))}>
//         <DialogContent className="rounded-3xl w-[90%] max-w-sm">
//           <DialogHeader>
//             <DialogTitle className="text-xl font-black text-center text-gray-900">Remplacer le pari ?</DialogTitle>
//           </DialogHeader>
//           <div className="py-4 space-y-4">
//             <p className="text-sm text-gray-500 text-center">Vous avez déjà sélectionné un pari pour cette catégorie.</p>
//             <div className="flex flex-col gap-2">
//               <div className="p-3 bg-red-50 text-red-600 rounded-xl flex justify-between items-center text-sm border border-red-100">
//                 <span className="line-through opacity-70">{conflictDialog.existingSelection?.displayLabel}</span>
//                 <span className="font-bold">Ancien</span>
//               </div>
//               <div className="p-3 bg-green-50 text-green-700 rounded-xl flex justify-between items-center text-sm border border-green-200 shadow-sm">
//                 <span className="font-bold">{conflictDialog.selection?.displayLabel}</span>
//                 <span className="font-black">Nouveau</span>
//               </div>
//             </div>
//             <div className="flex gap-2 pt-2">
//               <Button variant="outline" className="flex-1 rounded-xl h-12" onClick={() => setConflictDialog({ isOpen: false, selection: null, existingSelection: null })}>Annuler</Button>
//               <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white rounded-xl h-12 font-bold" onClick={() => {
//                 if (conflictDialog.existingSelection) removeSelectionById(conflictDialog.existingSelection.id);
//                 if (conflictDialog.selection) addSelection(conflictDialog.selection);
//                 setConflictDialog({ isOpen: false, selection: null, existingSelection: null });
//               }}>Remplacer</Button>
//             </div>
//           </div>
//         </DialogContent>
//       </Dialog>
//     </div>
//   );
// };

// export default MatchDetails;