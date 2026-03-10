import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { Loader2, MoreVertical, Ticket, Zap, ArrowLeft } from 'lucide-react';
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
import MatchEvents from '@/components/MatchEvents';
import MatchVoting from '@/components/MatchVoting'; // <-- L'IMPORT DE TON NOUVEAU COMPOSANT !

const MatchDetails = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addSelection, selections, removeSelectionById } = useComboBet();
  
  const [match, setMatch] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMarket, setActiveMarket] = useState('temps-reglementaire');
  const [liveMinute, setLiveMinute] = useState<number>(0);
  const [conflictDialog, setConflictDialog] = useState<any>({ isOpen: false, selection: null, existingSelection: null });

  useEffect(() => {
    const fetchMatch = async () => {
      if (!matchId) return;
      try {
        setLoading(true);
        const response = await api.get(`/matchs/${matchId}`);
        const data = response.data;

        let rawOdds = data.odds;
        if (typeof rawOdds === 'string') {
          try { rawOdds = JSON.parse(rawOdds); } catch (e) { rawOdds = {}; }
        }

        const transformed = {
          id: data.id,
          // ON RÉCUPÈRE LES IDs POUR LE COMPOSANT DE VOTE ICI :
          homeTeamId: data.home?.id || data.home, 
          awayTeamId: data.away?.id || data.away,
          
          homeTeam: data.home?.name || 'Équipe 1',
          awayTeam: data.away?.name || 'Équipe 2',
          homeTeamLogo: data.home?.logo,
          awayTeamLogo: data.away?.logo,
          homeScore: data.scores?.home ?? 0,
          awayScore: data.scores?.away ?? 0,
          status: data.etat === 'EN_COURS' ? 'live' : data.etat === 'TERMINE' ? 'finished' : 'upcoming',
          startTime: data.date,
          leagueName: data.type || "Championnat",
          odds: {
            home: Number(rawOdds?.V1 || rawOdds?.home || 1.0),
            draw: Number(rawOdds?.X || rawOdds?.draw || 1.0),
            away: Number(rawOdds?.V2 || rawOdds?.away || 1.0)
          },
          stats: data.stats || {
            homeCorners: 0, awayCorners: 0, homeFouls: 0, awayFouls: 0,
            homeYellowCards: 0, awayYellowCards: 0, homeRedCards: 0, awayRedCards: 0
          },
          events: data.events || []
        };

        setMatch(transformed);
      } catch (error) {
        toast({ title: "Erreur", description: "Match introuvable", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchMatch();
  }, [matchId, toast]);

  useEffect(() => {
    if (!match || match.status !== 'live') return;
    const interval = setInterval(() => {
      const start = new Date(match.startTime).getTime();
      const now = Date.now();
      setLiveMinute(Math.floor((now - start) / 60000));
    }, 10000);
    return () => clearInterval(interval);
  }, [match]);

  const handleSelection = (market: string, label: string, odds: number) => {
    if (!match) return;
    
    const marketId = `${match.id}_${market}`;
    const displayPrediction = `${market}: ${label}`;
    
    const existingSelection = selections.find(s => s.id === marketId);

    if (existingSelection) {
      if (existingSelection.prediction === displayPrediction) {
        removeSelectionById(marketId);
      } else {
        const newSelect = {
          id: marketId, 
          matchId: match.id, 
          homeTeam: match.homeTeam, 
          awayTeam: match.awayTeam,
          homeTeamLogo: match.homeTeamLogo,
          awayTeamLogo: match.awayTeamLogo,
          homeScore: match.homeScore,
          awayScore: match.awayScore,
          leagueName: match.leagueName,
          prediction: displayPrediction, 
          odds: odds, 
          startTime: match.startTime, 
          status: match.status
        };
        setConflictDialog({ isOpen: true, selection: newSelect, existingSelection: existingSelection });
      }
      return;
    }

    const newSelect = {
      id: marketId, 
      matchId: match.id, 
      homeTeam: match.homeTeam, 
      awayTeam: match.awayTeam,
      homeTeamLogo: match.homeTeamLogo,
      awayTeamLogo: match.awayTeamLogo,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
      leagueName: match.leagueName,
      prediction: displayPrediction, 
      odds: odds, 
      startTime: match.startTime, 
      status: match.status
    };
    addSelection(newSelect);
    toast({ title: "Ajouté", description: `${label} @${odds}` });
  };

  const renderMarketButton = (market: string, label: string, odds: number) => {
    const marketId = `${match?.id}_${market}`;
    const displayPrediction = `${market}: ${label}`;
    
    const isSelected = selections.some(s => s.id === marketId && s.prediction === displayPrediction);
    
    return (
      <Button
        variant={isSelected ? 'default' : 'outline'}
        className={`flex-1 flex flex-col py-3 h-auto transition-all ${isSelected ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' : 'bg-white hover:bg-gray-50'}`}
        onClick={() => handleSelection(market, label, odds)}
      >
        <span className={`text-[10px] uppercase font-bold ${isSelected ? 'text-white/90' : 'text-gray-500'}`}>{label}</span>
        <span className="text-sm font-black">{odds.toFixed(2)}</span>
      </Button>
    );
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50"><Loader2 className="w-10 h-10 animate-spin text-green-600" /></div>;
  if (!match) return <div className="min-h-screen flex flex-col items-center justify-center p-4"><p className="mb-4 text-gray-500">Match indisponible</p><Button onClick={() => navigate(-1)}><ArrowLeft className="mr-2 w-4 h-4" /> Retour</Button></div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 font-sans animate-in fade-in duration-500">
      <Header showBack title={match.leagueName} subtitle="Détails du match" rightActions={<Button variant="ghost" size="icon"><MoreVertical /></Button>} />

      <main className="p-4 max-w-md mx-auto">
        <section className="bg-white rounded-[2rem] p-6 shadow-sm mb-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex flex-col items-center gap-2 w-1/3">
              <TeamAvatar logoUrl={match.homeTeamLogo} name={match.homeTeam} size="w-16 h-16 shadow-lg" />
              <span className="font-bold text-[12px] text-center uppercase tracking-tight leading-tight">{match.homeTeam}</span>
            </div>
            <div className="flex flex-col items-center">
              {match.status === 'upcoming' ? (
                <div className="text-center">
                  <Badge variant="outline" className="mb-2">Bientôt</Badge>
                  <div className="font-black text-xl text-green-600"><Countdown targetDate={match.startTime} /></div>
                </div>
              ) : (
                <div className="text-center">
                  <div className="flex items-center gap-3 font-black text-4xl italic tracking-tighter">
                    <span>{match.homeScore}</span><span className="text-green-600">-</span><span>{match.awayScore}</span>
                  </div>
                  {match.status === 'live' && <Badge className="mt-2 bg-red-600 animate-pulse border-none">{liveMinute > 0 ? liveMinute : 0}' LIVE</Badge>}
                </div>
              )}
            </div>
            <div className="flex flex-col items-center gap-2 w-1/3">
              <TeamAvatar logoUrl={match.awayTeamLogo} name={match.awayTeam} size="w-16 h-16 shadow-lg" />
              <span className="font-bold text-[12px] text-center uppercase tracking-tight leading-tight">{match.awayTeam}</span>
            </div>
          </div>
        </section>

        {(match.status === 'live' || match.status === 'finished') && (
          <div className="space-y-4 mb-6">
            {match.events?.length > 0 && <MatchTimeline events={match.events} />}
            <MatchEvents stats={match.stats} />
          </div>
        )}

        {/* --- LE COMPOSANT DE VOTE --- */}
        {/* Il s'affiche uniquement si le match est "finished" et que l'on possède les IDs des équipes */}
        {match.status === 'finished' && match.homeTeamId && match.awayTeamId && (
          <div className="mb-6 animate-in slide-in-from-bottom-4 duration-500">
            <MatchVoting 
              matchId={match.id} 
              homeTeamId={match.homeTeamId} 
              awayTeamId={match.awayTeamId} 
              matchStatus={match.status} 
            />
          </div>
        )}

        {/* On cache les boutons de paris si le match est terminé */}
        {match.status !== 'finished' && (
          <Tabs value={activeMarket} onValueChange={setActiveMarket} className="w-full">
            <TabsList className="w-full flex justify-start overflow-x-auto no-scrollbar bg-transparent gap-2 h-auto mb-4 p-0">
              {['Temps-Reglementaire', 'Mi-temps', 'Corners'].map((tab) => (
                <TabsTrigger key={tab} value={tab.toLowerCase()} className="rounded-full px-5 py-2 text-xs font-bold border bg-white data-[state=active]:bg-green-600 data-[state=active]:text-white transition-all shadow-sm">
                  {tab.replace('-', ' ')}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="temps-reglementaire" className="space-y-4">
              <Card className="border-none shadow-sm overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-black uppercase italic flex items-center gap-2"><Zap className="w-4 h-4 text-yellow-500 fill-yellow-500" /> Vainqueur</h4>
                  </div>
                  <div className="flex gap-2">
                    {renderMarketButton('1X2', '1', match.odds.home)}
                    {renderMarketButton('1X2', 'X', match.odds.draw)}
                    {renderMarketButton('1X2', '2', match.odds.away)}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>

      <Dialog open={conflictDialog.isOpen} onOpenChange={(o) => !o && setConflictDialog({ ...conflictDialog, isOpen: false })}>
        <DialogContent className="rounded-3xl w-[90%] max-w-sm">
          <DialogHeader><DialogTitle>Modifier votre pari ?</DialogTitle></DialogHeader>
          <div className="py-4 text-sm text-gray-500">
             Voulez-vous remplacer <span className="font-bold text-black">{conflictDialog.existingSelection?.prediction.split(': ')[1]}</span> par <span className="font-bold text-black">{conflictDialog.selection?.prediction.split(': ')[1]}</span> ?
          </div>
          <div className="flex gap-3">
            <Button className="flex-1 rounded-xl" variant="outline" onClick={() => setConflictDialog({ isOpen: false })}>Annuler</Button>
            <Button className="flex-1 rounded-xl bg-green-600 text-white hover:bg-green-700" onClick={() => {
               removeSelectionById(conflictDialog.existingSelection.id);
               addSelection(conflictDialog.selection);
               setConflictDialog({ isOpen: false });
            }}>Remplacer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MatchDetails;