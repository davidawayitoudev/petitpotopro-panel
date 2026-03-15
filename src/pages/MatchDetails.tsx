import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { Loader2, MoreVertical, Zap, ArrowLeft, Target, Users, ShieldAlert, Goal, Clock, Replace, CheckCircle2 } from 'lucide-react';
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
import MatchEvents from '@/components/MatchEvents'; 
import { MatchTimeline } from '@/components/MatchTimeline';

const MatchDetails = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addSelection, selections, removeSelectionById } = useComboBet();
  
  const [match, setMatch] = useState<any | null>(null);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMarket, setActiveMarket] = useState('temps-reglementaire');
  const [conflictDialog, setConflictDialog] = useState<any>({ isOpen: false, selection: null, existingSelection: null });

  useEffect(() => {
    // Charger les joueurs une seule fois au montage
    api.get('/players').then(res => setAllPlayers(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const fetchMatch = async (isInitial = false) => {
      if (!matchId) return;
      try {
        if (isInitial) setLoading(true);
        const matchRes = await api.get(`/matchs/${matchId}`);
        const data = matchRes.data;
        
        let status = 'upcoming';
        let displayStatus = 'À venir';
        let isPaused = false;

        if (data.etat === 'EN_COURS' || data.etat === 'LIVE') {
          status = 'live';
          displayStatus = 'LIVE';
        } else if (data.etat === 'MI_TEMPS' || data.etat === 'PAUSE') {
          status = 'live';
          displayStatus = 'MI-TEMPS';
          isPaused = true;
        } else if (data.etat === 'TERMINER' || data.etat === 'FINISHED') {
          status = 'finished';
          displayStatus = 'Terminé';
        }

        const computeMinute = () => {
          if (typeof data.minute === 'number' && data.minute >= 0) return data.minute;
          if (status === 'live' && !isPaused) {
            const start = new Date(data.date).getTime();
            const now = Date.now();
            return now < start ? 0 : Math.floor((now - start) / 60000);
          }
          return null;
        };

        const mainBet = data.bets?.find((b: any) => b.category === 'MATCH_RESULT');
        let rawOdds = mainBet?.odds || data.odds || {}; 
        if (typeof rawOdds === 'string') {
          try { rawOdds = JSON.parse(rawOdds); } catch (e) { rawOdds = {}; }
        }

        setMatch({
          id: data.id,
          homeTeam: data.home?.name || 'Équipe 1',
          awayTeam: data.away?.name || 'Équipe 2',
          homeTeamId: data.home?.id,
          awayTeamId: data.away?.id,
          homeTeamLogo: data.home?.logo,
          awayTeamLogo: data.away?.logo,
          homeScore: data.scores?.home ?? 0,
          awayScore: data.scores?.away ?? 0,
          status: status,
          displayStatus: displayStatus,
          isPaused: isPaused,
          minute: computeMinute(),
          startTime: data.date,
          leagueName: data.type || "Championnat",
          odds: {
            home: Number(rawOdds?.V1 || 1.0),
            draw: Number(rawOdds?.X || 1.0),
            away: Number(rawOdds?.V2 || 1.0)
          },
          stats: data.stats || {},
          bets: data.bets || [],
          events: data.events || [],
          teamQualify: data.teamQualify,
          penalties: data.scores?.penalties || data.penalties || (data.scores?.penaltiesHome != null ? { home: data.scores.penaltiesHome, away: data.scores.penaltiesAway } : undefined)
        });
      } catch (error) {
        if (isInitial) toast({ title: "Erreur", description: "Données indisponibles", variant: "destructive" });
      } finally {
        if (isInitial) setLoading(false);
      }
    };
    
    fetchMatch(true);
    // Rafraîchissement en arrière-plan toutes les 10 secondes pour le vrai "temps réel"
    const interval = setInterval(() => fetchMatch(false), 10000);
    return () => clearInterval(interval);
  }, [matchId]);

  const getPlayerName = (playerId: string) => {
    if (!playerId) return "Événement d'équipe";
    const p = allPlayers.find(player => String(player.id) === String(playerId) || String(player._id) === String(playerId));
    return p ? `${p.firstname || ''} ${p.lastname || ''}`.trim() : "Joueur inconnu";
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

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-green-600" /></div>;
  if (!match) return <div className="min-h-screen flex flex-col items-center justify-center p-4"><Button onClick={() => navigate(-1)}><ArrowLeft className="mr-2 w-4 h-4" /> Retour</Button></div>;

  const processedEvents = match.events
    .map((event: any) => ({
      ...event,
      player: getPlayerName(event.player),
      team: String(event.team) === String(match.homeTeamId) ? 'home' : 'away',
    }))
    .sort((a: any, b: any) => a.minute - b.minute);

  const btsBet = match.bets?.find((b: any) => b.category === 'BOTH_TEAMS_SCORE');
  const scorersBet = match.bets?.find((b: any) => b.category === 'MATCH_GOAL_SCORER');

  const isHomeQualified = match.teamQualify && (match.teamQualify === match.homeTeamId || match.teamQualify === match.homeTeam);
  const isAwayQualified = match.teamQualify && (match.teamQualify === match.awayTeamId || match.teamQualify === match.awayTeam);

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
                  {match.penalties && match.penalties.home !== undefined && (
                    <div className="mt-1 flex flex-col items-center">
                      <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest leading-none">TAB</span>
                      <span className="text-sm font-bold text-gray-600 mt-0.5">{match.penalties.home} - {match.penalties.away}</span>
                    </div>
                  )}
                  {match.status === 'live' && (
                    <Badge className={`mt-2 ${match.isPaused ? 'bg-orange-500' : 'bg-red-600 animate-pulse'} border-none text-[9px] px-3 font-bold italic gap-1`}>
                      {match.displayStatus} {match.minute !== null && !match.isPaused && <span>• {match.minute}'</span>}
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

        {/* RESTAURATION DE MATCH EVENTS (Cartons, Corners) */}
        {(match.status === 'live' || match.status === 'finished') && (
          <div className="mb-6"><MatchEvents stats={match.stats} /></div>
        )}

        <Tabs defaultValue="temps-reglementaire" value={activeMarket} onValueChange={setActiveMarket} className="w-full">
          <TabsList className="w-full flex justify-start overflow-x-auto no-scrollbar bg-transparent gap-2 h-auto mb-6 p-0 pb-1 border-none shadow-none ring-0">
            {[
              'Temps-Reglementaire', 
              'Chronologie',
              'Joueurs', 'Mi-temps', 'Corners'
            ].map((tab) => (
              <TabsTrigger 
                key={tab} 
                value={tab.toLowerCase()} 
                className="rounded-full px-5 py-2.5 text-[11px] font-black uppercase border border-gray-200 bg-white data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:border-green-600 transition-all shadow-sm shrink-0"
              >
                {tab.replace('-', ' ')}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="temps-reglementaire" className="space-y-4">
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

            {/* RESTAURATION DE "LES DEUX ÉQUIPES MARQUENT" */}
            {btsBet && (
              <Card className="border-none shadow-sm rounded-[2rem] bg-white p-5">
                 <div className="flex items-center gap-2 mb-4">
                   <div className="w-1.5 h-4 bg-green-500 rounded-full" />
                   <h4 className="text-[11px] font-black uppercase tracking-wider italic text-gray-800">Les deux marquent</h4>
                 </div>
                 <div className="flex gap-2">
                   {renderMarketButton('BTS', 'OUI', btsBet.odds.OUI, 'BOTH_TEAMS_SCORE')}
                   {renderMarketButton('BTS', 'NON', btsBet.odds.NON, 'BOTH_TEAMS_SCORE')}
                 </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="chronologie" className="animate-in fade-in-25 duration-300">
            <MatchTimeline events={processedEvents} />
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
                    const fullName = p ? `${p.firstname || ''} ${p.lastname || ''}`.trim() : `Joueur #${playerId.slice(0, 3)}`;
                    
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
        </Tabs>
      </main>
    </div>
  );
};

export default MatchDetails;