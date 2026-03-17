import React, { useState, useEffect } from 'react';
import { Trophy, X, Loader2, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useWallet } from '@/contexts/WalletContext';
import { api } from '@/lib/api';

export const GoldenCard = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [winner, setWinner] = useState('');
  const [scorer, setScorer] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);
  
  const [teams, setTeams] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  const [specialBets, setSpecialBets] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const { user } = useAuth();
  const { balance, refreshWallet } = useWallet();
  const { toast } = useToast();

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

  const winnerBet = specialBets.find(b => b.category === 'COMPETITION_WINNER');
  const scorerBet = specialBets.find(b => b.category === 'COMPETITION_TOP_SCORER');
  const selectedTeam = teams.find(t => t.name === winner);
  const selectedPlayer = players.find(p => `${p.firstname || ''} ${p.lastname || ''}`.trim() === scorer);

  // Calcul dynamique des cotes en fonction des sélections
  let winnerOdd = 0;
  if (winnerBet && winner) {
    const wOdds = parseOdds(winnerBet.odds);
    // Cherche la cote par le nom (ex: "Senegal") ou par l'ID de l'équipe
    winnerOdd = Number(wOdds[winner]) || (selectedTeam && Number(wOdds[selectedTeam.id])) || 1;
  }

  let scorerOdd = 0;
  if (scorerBet && scorer) {
    const sOdds = parseOdds(scorerBet.odds);
    // Cherche la cote par le nom complet ou par l'ID du joueur
    scorerOdd = Number(sOdds[scorer]) || (selectedPlayer && Number(sOdds[selectedPlayer.id])) || 1;
  }

  // La cote globale s'adapte : produit des deux ou juste la cote du pari sélectionné
  let calculatedOdds = 1;
  let hasSelection = false;
  if (winner) { calculatedOdds *= winnerOdd; hasSelection = true; }
  if (scorer) { calculatedOdds *= scorerOdd; hasSelection = true; }
  if (!hasSelection) calculatedOdds = 0;
  else calculatedOdds = Number(calculatedOdds.toFixed(2));

  const gains = amount ? (Number(amount) * calculatedOdds).toFixed(2) : 0;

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

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => {
    if (!loading) setIsOpen(false);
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

    if ((!winner && !scorer) || !amount || Number(amount) <= 0) {
      toast({
        variant: "destructive",
        title: "Champs manquants",
        description: "Veuillez choisir au moins un pari (Vainqueur ou Buteur) et entrer une mise valide."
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

    // Préparation dynamique des articles à mettre dans le panier API
    const tournoiCouponBets = [];
    
    // ⚠️ On utilise bien selectedTeam.id au lieu de 'winner' (qui est juste le texte)
    if (winner && winnerBet?.id && selectedTeam) {
      tournoiCouponBets.push({ 
        betId: winnerBet.id, 
        selectedOptions: { [selectedTeam.id]: winnerOdd } 
      });
    }
    
    // ⚠️ On utilise bien selectedPlayer.id au lieu de 'scorer'
    if (scorer && scorerBet?.id && selectedPlayer) {
      // On gère le cas où l'ID s'appelle id ou _id selon ta BDD
      const playerId = selectedPlayer.id || selectedPlayer._id;
      tournoiCouponBets.push({ 
        betId: scorerBet.id, 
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
        etat: "PENDING", // Ou PENDING selon ton Enum backend
        isDeleted: false,
        isPaid: false
      });

      await refreshWallet(); // Mise à jour du solde affiché en haut à droite après validation

      toast({
        title: "Pari validé ! 🏆",
        description: "Votre pari spécial tournoi a été enregistré avec succès."
      });
      
      setIsOpen(false);
      setWinner('');
      setScorer('');
      setAmount('');
    } catch (error: any) {
      // 1. Dumper L'ENTIÈRETÉ de la réponse de l'API dans la console
      console.error('🔥 DÉTAIL DE L\'ERREUR API:', error.response?.data || error.message);
      
      // 2. Chercher le message d'erreur de façon exhaustive
      const responseData = error.response?.data;
      let displayMsg = "Erreur inconnue du serveur.";

      if (responseData) {
        if (typeof responseData === 'string') {
          displayMsg = responseData;
        } else if (Array.isArray(responseData.message)) {
          displayMsg = responseData.message.join(' | '); // Concaténer toutes les erreurs
        } else if (typeof responseData.message === 'string') {
          displayMsg = responseData.message;
        } else {
          displayMsg = JSON.stringify(responseData); // Si la structure est inconnue, on crache tout le JSON à l'écran !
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
        className="relative overflow-hidden bg-gradient-to-br from-[#006B3F] to-emerald-500 rounded-2xl p-5 shadow-[0_4px_20px_rgba(0,107,63,0.4)] cursor-pointer transform transition-all duration-300 hover:scale-[1.02] border border-emerald-400/30 group"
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
              <p className="text-sm text-gray-500">Sélectionnez vos favoris (Cote globale: <span className="font-bold text-[#006B3F]">{calculatedOdds > 1 ? calculatedOdds : '-'}</span>)</p>
            </div>
            <button onClick={handleClose} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
              <X size={20} className="text-gray-600" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="winner">Équipe Vainqueur</Label>
                {winner && winnerOdd > 0 && <span className="text-[10px] font-black bg-[#006B3F]/10 text-[#006B3F] px-2 py-0.5 rounded-full border border-[#006B3F]/20">Cote : {winnerOdd}</span>}
              </div>
              <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-2 focus-within:border-[#006B3F] focus-within:ring-1 focus-within:ring-[#006B3F] transition-all">
                {selectedTeam?.logo ? (
                  <img src={selectedTeam.logo} alt={selectedTeam.name} className="w-8 h-8 rounded-full object-cover shadow-sm bg-white" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4 text-[#006B3F]" />
                  </div>
                )}
                <select 
                  id="winner" 
                  value={winner} 
                  onChange={(e) => setWinner(e.target.value)} 
                  className="flex-1 bg-transparent border-none outline-none font-semibold text-gray-700 text-sm h-8 cursor-pointer w-full"
                >
                  <option value="">-- Ne pas parier sur le vainqueur --</option>
                  {loadingData ? <option disabled>Chargement...</option> : 
                    teams.map(t => <option key={t.id} value={t.name}>{t.name}</option>)
                  }
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="scorer">Meilleur Buteur</Label>
                {scorer && scorerOdd > 0 && <span className="text-[10px] font-black bg-[#006B3F]/10 text-[#006B3F] px-2 py-0.5 rounded-full border border-[#006B3F]/20">Cote : {scorerOdd}</span>}
              </div>
              <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-2 focus-within:border-[#006B3F] focus-within:ring-1 focus-within:ring-[#006B3F] transition-all">
                {selectedPlayer?.avatar ? (
                  <img src={selectedPlayer.avatar} alt={selectedPlayer.lastname} className="w-8 h-8 rounded-full object-cover shadow-sm bg-white" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4 text-[#006B3F]" />
                  </div>
                )}
                <select 
                  id="scorer" 
                  value={scorer} 
                  onChange={(e) => setScorer(e.target.value)} 
                  className="flex-1 bg-transparent border-none outline-none font-semibold text-gray-700 text-sm h-8 cursor-pointer w-full"
                >
                  <option value="">-- Ne pas parier sur le buteur --</option>
                  {loadingData ? <option disabled>Chargement...</option> : 
                    players.map(p => {
                      const fullName = `${p.firstname || ''} ${p.lastname || ''}`.trim();
                      return <option key={p.id || p._id} value={fullName}>{fullName}</option>
                    })
                  }
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <Label htmlFor="amount">Votre Mise (CFA)</Label>
              <Input id="amount" type="number" min="100" placeholder="Ex: 1000" value={amount} onChange={(e) => setAmount(Number(e.target.value) || '')} required className="text-lg font-semibold" />
            </div>

            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100 flex justify-between items-center mt-2">
              <span className="text-emerald-800 font-medium">Gains potentiels</span>
              <span className="text-2xl font-black text-[#006B3F]">{gains} CFA</span>
            </div>

            <Button type="submit" disabled={loading} className="w-full h-12 bg-[#006B3F] hover:bg-emerald-700 text-lg mt-4 rounded-xl">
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