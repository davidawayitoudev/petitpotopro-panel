import React, { useState, useEffect, useMemo } from 'react';
import { Trophy, X, Loader2, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { api } from '@/lib/api';
import { useNavigate } from 'react-router-dom';
import ReactGA from 'react-ga4';

export const GoldenCard = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [winner, setWinner] = useState('');
  const [scorer, setScorer] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  
  const [winnerSearch, setWinnerSearch] = useState('');
  const [winnerOpen, setWinnerOpen] = useState(false);
  
  const [scorerSearch, setScorerSearch] = useState('');
  const [scorerOpen, setScorerOpen] = useState(false);

  const [teams, setTeams] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  const [specialBets, setSpecialBets] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const { user } = useAuth();
  const { balance, refreshWallet } = useWallet();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Fonction pour extraire et parser correctement les cotes envoyées par l'API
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

  // OPTIMISATION: Tous les calculs de cotes et parsing ne se font qu'au changement pertinent
  const { winnerOdd, scorerOdd, calculatedOdds, gains, winnerBet, scorerBet, selectedTeam, selectedPlayer, parsedWinnerOdds, parsedScorerOdds } = useMemo(() => {
    const wb = specialBets.find(b => b.category === 'COMPETITION_WINNER');
    const sb = specialBets.find(b => b.category === 'COMPETITION_TOP_SCORER');
    const sTeam = teams.find(t => t.name === winner);
    const sPlayer = players.find(p => p.name === scorer);

    const wOdds = wb ? parseOdds(wb.odds) : {};
    const sOdds = sb ? parseOdds(sb.odds) : {};

    let wOdd = 0;
    if (wb && winner) {
      wOdd = Number(wOdds[winner]) || (sTeam && Number(wOdds[sTeam.id])) || 0;
    }

    let scOdd = 0;
    if (sb && scorer) {
      scOdd = Number(sOdds[scorer]) || (sPlayer && Number(sOdds[sPlayer.id])) || 0;
    }

    let calcOdds = 1;
    let hasSel = false;
    if (winner) { calcOdds *= wOdd; hasSel = true; }
    if (scorer) { calcOdds *= scOdd; hasSel = true; }
    if (!hasSel) calcOdds = 0;
    else calcOdds = Number(calcOdds.toFixed(2));

    const potentialGains = amount ? (Number(amount) * calcOdds).toFixed(2) : 0;
    return { winnerOdd: wOdd, scorerOdd: scOdd, calculatedOdds: calcOdds, gains: potentialGains, winnerBet: wb, scorerBet: sb, selectedTeam: sTeam, selectedPlayer: sPlayer, parsedWinnerOdds: wOdds, parsedScorerOdds: sOdds };
  }, [winner, scorer, specialBets, teams, players, amount]);

  // Filtres de recherche en direct pour les dropdowns
  const filteredTeams = useMemo(() => {
    if (!winnerSearch) return teams;
    return teams.filter(t => t.name.toLowerCase().includes(winnerSearch.toLowerCase()));
  }, [teams, winnerSearch]);

  const filteredPlayers = useMemo(() => {
    if (!scorerSearch) return players;
    return players.filter(p => p.name && p.name.toLowerCase().includes(scorerSearch.toLowerCase()));
  }, [players, scorerSearch]);

  // Chargement des équipes et joueurs depuis l'API à l'ouverture du Bottom Sheet
  useEffect(() => {
    if (isOpen && teams.length === 0) {
      setLoadingData(true);
      Promise.all([
        api.get('/teams').catch(() => ({ data: [] })),
        api.get('/players').catch(() => ({ data: [] })),
        api.get('/bets').catch(() => ({ data: [] })) // On récupère les paris pour trouver les vrais articles (buteur/vainqueur)
      ]).then(([teamsRes, playersRes, betsRes]) => {
        const tData = Array.isArray(teamsRes.data) ? teamsRes.data : (teamsRes.data?.data || []);
        const pData = Array.isArray(playersRes.data) ? playersRes.data : (playersRes.data?.data || []);
        const bData = Array.isArray(betsRes.data) ? betsRes.data : (betsRes.data?.data || []);
        setTeams(tData);
        setPlayers(pData);
        setSpecialBets(bData.filter((b: any) => 
          b.category === 'COMPETITION_WINNER' || b.category === 'COMPETITION_TOP_SCORER'
        ));
      }).finally(() => setLoadingData(false));
    }
  }, [isOpen, teams.length]);

  const handleOpen = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setIsOpen(true);
  };
  const handleClose = () => {
    if (!loading) setIsOpen(false);
    setWinnerOpen(false);
    setScorerOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) {
      toast({
        variant: "destructive",
        title: "Connexion requise",
        description: "Vous devez être connecté pour placer ce pari."
      });
      return;
    }

    if (!winner || !scorer) {
      toast({
        variant: "destructive",
        title: "Sélections requises",
        description: "Vous devez sélectionner à la fois un Vainqueur ET un Buteur pour ce pari spécial."
      });
      return;
    }

    if (!amount || Number(amount) <= 0) {
        toast({
            variant: "destructive",
            title: "Mise manquante",
            description: "Veuillez entrer une mise valide."
        });
      return;
    }

    // Vérification du solde du portefeuille avant d'appeler l'API
    if (balance < Number(amount)) {
      toast({
        variant: "destructive",
        title: "Solde insuffisant",
        description: "Votre solde est insuffisant pour placer ce pari. Veuillez recharger."
      });
      return;
    }

    setLoading(true);

    const tournoiCouponBets = [];
    
    if (winner && winnerBet?.id && selectedTeam) {
      tournoiCouponBets.push({ 
        bet: winnerBet.id, 
        selectedOptions: { [selectedTeam.id]: winnerOdd } 
      });
    }
    
    if (scorer && scorerBet?.id && selectedPlayer) {
      const playerId = selectedPlayer.id || selectedPlayer._id;
      tournoiCouponBets.push({ 
        bet: scorerBet.id, 
        selectedOptions: { [playerId]: scorerOdd } 
      });
    }

    if (tournoiCouponBets.length === 0) {
      toast({
        variant: "destructive",
        title: "Paris non configurés",
        description: "Les paris spéciaux ne sont pas encore ouverts par l'administrateur."
      });
      setLoading(false);
      return;
    }

    try {
      await api.post('/tournoi-coupons', {
        user: user.id,
        tournoiCouponBets,
        totalOdds: calculatedOdds,
        amount: Number(amount),
        gains: Number(gains),
        etat: "PENDING", 
        isDeleted: false,
        isPaid: false
      });

      toast({
        title: "Pari validé ! 🏆",
        description: "Votre pari spécial tournoi a été enregistré avec succès."
      });
      
      setIsOpen(false);
      setWinner('');
      setScorer('');
      setAmount('');
      
      refreshWallet(); // Mise à jour du solde en arrière-plan sans bloquer l'interface !

      // 📊 Envoi de l'événement à Google Analytics (Pari validé)
      ReactGA.event({
        category: "Pari",
        action: "Pari_Golden_Valide",
        value: Number(amount) // On enregistre la mise comme valeur de l'événement !
      });
    } catch (error: any) {
      
      const responseData = error.response?.data;
      let displayMsg = "Erreur inconnue du serveur.";

      if (responseData) {
        if (typeof responseData === 'string') {
          displayMsg = responseData;
        } else if (Array.isArray(responseData.message)) {
          displayMsg = responseData.message.join(' | '); 
        } else if (typeof responseData.message === 'string') {
          displayMsg = responseData.message;
        } else {
          displayMsg = JSON.stringify(responseData); 
        }
      } else {
         displayMsg = error.message;
      }

      toast({
        variant: "destructive",
        title: "Erreur API 🚫",
        description: displayMsg
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* LA GOLDEN CARD */}
      <div 
        onClick={handleOpen}
        className="relative overflow-hidden bg-gradient-to-br from-[hsl(var(--primary))] to-emerald-500 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,107,63,0.4)] cursor-pointer transform transition-all duration-300 hover:scale-[1.02] border border-emerald-400/30 group"
      >
        <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity duration-300">
          <Trophy size={140} />
        </div>
        
        <div className="relative z-10 flex items-center gap-4">
          <div className="bg-gradient-to-br from-yellow-300 to-yellow-500 p-3 rounded-full shadow-[0_0_15px_rgba(253,224,71,0.5)]">
            <Trophy className="w-8 h-8 text-yellow-900" />
          </div>
          <div className="flex-1">
            <h3 className="text-white font-bold text-lg md:text-xl leading-tight mb-1 text-shadow-sm">
              Pari Spécial Tournoi
            </h3>
            <p className="text-emerald-50 text-sm font-medium">
              Qui soulèvera le trophée ? Et qui est le meilleur buteur ?
            </p>
          </div>
        </div>
      </div>

      {/* OVERLAY SOMBRE */}
      <div 
        className={`fixed inset-0 bg-black/60 z-[100] backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} 
        onClick={handleClose} 
      />

      {/* BOTTOM SHEET */}
      <div 
        className={`fixed inset-x-0 bottom-0 z-[100] bg-white rounded-t-[2rem] shadow-2xl transition-transform duration-300 transform ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ maxHeight: '90vh' }}
      >
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mt-4 mb-2" />
        
        <div className="p-6 pb-12 overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Golden Bet</h2>
              <p className="text-sm text-gray-500">Sélectionnez vos favoris (Cote globale: <span className="font-bold text-[hsl(var(--primary))]">{calculatedOdds > 1 ? calculatedOdds : '-'}</span>)</p>
            </div>
            <button onClick={handleClose} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
              <X size={20} className="text-gray-600" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 pb-48 mt-4">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="winner">Équipe Vainqueur</Label>
                {winner && (winnerOdd > 0 ? <span className="text-[10px] font-black bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))] px-2 py-0.5 rounded-full border border-[hsl(var(--primary))]/20">Cote : {winnerOdd}</span> : <span className="text-[10px] font-black bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full border border-gray-200">Indisponible</span>)}
              </div>
              <div 
                className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-2 focus-within:border-[hsl(var(--primary))] focus-within:ring-1 focus-within:ring-[hsl(var(--primary))] transition-all cursor-text relative z-20"
                onClick={() => setWinnerOpen(true)}
              >
                {selectedTeam?.logo ? (
                  <img src={selectedTeam.logo} alt={selectedTeam.name} className="w-8 h-8 rounded-full object-cover shadow-sm bg-white" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4 text-[hsl(var(--primary))]" />
                  </div>
                )}
                <Input 
                  value={winnerOpen ? winnerSearch : (winner || '')}
                  onChange={(e) => {
                    setWinnerSearch(e.target.value);
                    setWinnerOpen(true);
                  }}
                  onFocus={() => { setWinnerOpen(true); setWinnerSearch(''); }}
                  placeholder="-- Rechercher une équipe --"
                  className="flex-1 bg-transparent border-none outline-none font-semibold text-gray-700 text-[16px] md:text-sm h-8 shadow-none focus-visible:ring-0 p-0"
                />
                {winner && !winnerOpen && (
                   <X className="w-4 h-4 text-gray-400 cursor-pointer hover:text-red-500 shrink-0" onClick={(e) => { e.stopPropagation(); setWinner(''); setWinnerSearch(''); }} />
                )}

                {winnerOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); setWinnerOpen(false); }} />
                    <div className="absolute top-full left-0 mt-2 w-full bg-white border border-gray-100 rounded-xl shadow-2xl z-50 max-h-56 overflow-y-auto py-2">
                       <div 
                          className="px-4 py-3 hover:bg-emerald-50 cursor-pointer text-sm text-gray-500 font-medium"
                          onClick={(e) => { e.stopPropagation(); setWinner(''); setWinnerSearch(''); setWinnerOpen(false); }}
                       >
                          -- Ne pas parier --
                       </div>
                       {filteredTeams.map(t => {
                          const odd = Number(parsedWinnerOdds[t.name]) || Number(parsedWinnerOdds[t.id]) || 0;
                          return (
                            <div 
                              key={t.id}
                              className="flex items-center justify-between px-4 py-2 hover:bg-emerald-50 cursor-pointer transition-colors"
                              onClick={(e) => {
                                 e.stopPropagation();
                                 setWinner(t.name);
                                 setWinnerOpen(false);
                              }}
                            >
                              <div className="flex items-center gap-3">
                                {t.logo ? (
                                  <img src={t.logo} alt={t.name} className="w-8 h-8 rounded-full object-cover shadow-sm border border-gray-100 bg-white" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500">{t.name?.charAt(0)}</div>
                                )}
                                <span className="font-semibold text-sm text-gray-800">{t.name}</span>
                              </div>
                              {odd > 0 ? <Badge className="bg-emerald-100 text-emerald-800 border-none px-2">{odd.toFixed(2)}</Badge> : <span className="text-[10px] font-bold text-gray-400 italic">Indisponible</span>}
                            </div>
                          )
                       })}
                       {filteredTeams.length === 0 && <div className="px-4 py-4 text-center text-sm text-gray-400">Aucune équipe trouvée</div>}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="scorer">Meilleur Buteur</Label>
                {scorer && (scorerOdd > 0 ? <span className="text-[10px] font-black bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))] px-2 py-0.5 rounded-full border border-[hsl(var(--primary))]/20">Cote : {scorerOdd}</span> : <span className="text-[10px] font-black bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full border border-gray-200">Indisponible</span>)}
              </div>
              <div 
                className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-2 focus-within:border-[hsl(var(--primary))] focus-within:ring-1 focus-within:ring-[hsl(var(--primary))] transition-all cursor-text relative z-10"
                onClick={() => setScorerOpen(true)}
              >
                {selectedPlayer?.avatar ? (
                  <img src={selectedPlayer.avatar} alt={selectedPlayer.lastname} className="w-8 h-8 rounded-full object-cover shadow-sm bg-white" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-[hsl(var(--primary))]" />
                  </div>
                )}
                <Input 
                  value={scorerOpen ? scorerSearch : (scorer || '')}
                  onChange={(e) => {
                    setScorerSearch(e.target.value);
                    setScorerOpen(true);
                  }}
                  onFocus={() => { setScorerOpen(true); setScorerSearch(''); }}
                  placeholder="-- Rechercher un joueur --"
                  className="flex-1 bg-transparent border-none outline-none font-semibold text-gray-700 text-[16px] md:text-sm h-8 shadow-none focus-visible:ring-0 p-0"
                />
                {scorer && !scorerOpen && (
                   <X className="w-4 h-4 text-gray-400 cursor-pointer hover:text-red-500 shrink-0" onClick={(e) => { e.stopPropagation(); setScorer(''); setScorerSearch(''); }} />
                )}

                {scorerOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={(e) => { e.stopPropagation(); setScorerOpen(false); }} />
                    <div className="absolute top-full left-0 mt-2 w-full bg-white border border-gray-100 rounded-xl shadow-2xl z-50 max-h-56 overflow-y-auto py-2">
                       <div 
                          className="px-4 py-3 hover:bg-emerald-50 cursor-pointer text-sm text-gray-500 font-medium"
                          onClick={(e) => { e.stopPropagation(); setScorer(''); setScorerSearch(''); setScorerOpen(false); }}
                       >
                          -- Ne pas parier --
                       </div>
                       {filteredPlayers.map(p => {
                          const fullName = p.name || 'Joueur Inconnu';
                          const odd = Number(parsedScorerOdds[fullName]) || Number(parsedScorerOdds[p.id || p._id]) || 0;
                          return (
                            <div 
                              key={p.id || p._id}
                              className="flex items-center justify-between px-4 py-2 hover:bg-emerald-50 cursor-pointer transition-colors"
                              onClick={(e) => {
                                 e.stopPropagation();
                                 setScorer(fullName);
                                 setScorerOpen(false);
                              }}
                            >
                              <div className="flex items-center gap-3">
                                {p.avatar ? (
                                  <img src={p.avatar} alt={p.name} className="w-8 h-8 rounded-full object-cover shadow-sm border border-gray-100 bg-white" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500">{fullName.charAt(0)}</div>
                                )}
                                <span className="font-semibold text-sm text-gray-800">{fullName}</span>
                              </div>
                              {odd > 0 ? <Badge className="bg-emerald-100 text-emerald-800 border-none px-2">{odd.toFixed(2)}</Badge> : <span className="text-[10px] font-bold text-gray-400 italic">Indisponible</span>}
                            </div>
                          )
                       })}
                       {filteredPlayers.length === 0 && <div className="px-4 py-4 text-center text-sm text-gray-400">Aucun joueur trouvé</div>}
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Label htmlFor="amount">Votre Mise (CFA)</Label>
              <Input id="amount" type="number" min="100" placeholder="Ex: 1000" value={amount} onChange={(e) => setAmount(Number(e.target.value) || '')} required className="text-lg font-semibold" />
            </div>

            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100 flex justify-between items-center mt-2">
              <span className="text-emerald-800 font-medium">Gains potentiels</span>
              <span className="text-2xl font-black text-[hsl(var(--primary))]">{gains} CFA</span>
            </div>

            <Button type="submit" disabled={loading || !winner || !scorer || !amount || Number(amount) <= 0 || calculatedOdds <= 0} className="w-full h-12 bg-[hsl(var(--primary))] hover:bg-emerald-700 text-lg mt-4 rounded-xl disabled:opacity-50">
              {loading ? (
                <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Validation...</>
              ) : (
                "Valider le pari"
              )}
            </Button>
          </form>
        </div>
      </div>
    </>
  );
};