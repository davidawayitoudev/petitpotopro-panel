import React, { useState, useEffect, useMemo } from "react";
import { api } from "@/lib/api";
import { TrendingUp, Target, Activity, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import { useWallet } from "@/contexts/WalletContext";
import { useAuth } from "@/contexts/AuthContext";
import { BettingHistory } from "@/components/BettingHistory";
import { Badge } from "@/components/ui/badge"; 

export default function Bets() {
  const { user } = useAuth();
  const { balance } = useWallet();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [allTeams, setAllTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCoupons = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      try {
        // On récupère à la fois les paris normaux et les paris spéciaux (Tournoi Coupons)
        const [regularRes, tournoiRes] = await Promise.allSettled([
          api.get(`/users/coupons/${user.id}`),
          api.get(`/tournoi-coupons/search`, { params: { user: user.id } }).catch(() => api.get('/tournoi-coupons'))
        ]);

        const regularCoupons = regularRes.status === 'fulfilled' ? (regularRes.value.data || []) : [];
        
        let rawTournoiCoupons = [];
        if (tournoiRes.status === 'fulfilled') {
          const tData = Array.isArray(tournoiRes.value.data) ? tournoiRes.value.data : (tournoiRes.value.data?.data || []);
          // Filtrage local blindé au cas où l'API renvoie tous les tickets
          rawTournoiCoupons = tData.filter((c: any) => {
            const uId = c.user?.id || c.user || c.userId || c['user id'];
            return uId === user.id;
          });
        }

        // DÉGUISEMENT : On transforme les paris spéciaux pour que BettingHistory les comprenne !
        const tournoiCoupons = rawTournoiCoupons.map((c: any) => {
          const formattedBets = (c.tournoiCouponBets || []).map((tb: any) => {
            let parsedOptions = tb.selectedOptions || {};
            if (typeof parsedOptions === 'string') {
              try { parsedOptions = JSON.parse(parsedOptions); } catch (e) { parsedOptions = {}; }
            }
            
            const optionKey = Object.keys(parsedOptions)[0] || '';
            const optionOdd = Object.values(parsedOptions)[0] || 1;
            const cat = tb.bet?.category || '';
            
            const isWinner = cat === 'COMPETITION_WINNER';
            
            return {
              id: tb.id || Math.random().toString(),
              type: optionKey, // Le nom de l'équipe ou du joueur choisi s'affichera ici
              odd: optionOdd,
              category: cat,
              match: {
                home: { name: isWinner ? '🏆 Vainqueur' : '⚽ Buteur' },
                away: { name: 'Golden Bet' },
                etat: 'EN_COURS',
                date: c.createdAt || c.created_at || c.Created_At || new Date().toISOString()
              }
            };
          });

          return {
            ...c,
            couponBets: formattedBets, // Le composant Historique lit "couponBets", donc on le nourrit !
            isGoldenCard: true
          };
        });

        // On fusionne les deux listes et on les trie du plus récent au plus ancien
        const mergedCoupons = [...regularCoupons, ...tournoiCoupons].sort((a: any, b: any) => {
          const dateA = new Date(a.createdAt || a.created_at || a.Created_At || 0).getTime();
          const dateB = new Date(b.createdAt || b.created_at || b.Created_At || 0).getTime();
          return dateB - dateA;
        });

        setCoupons(mergedCoupons);
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    const fetchPlayersAndTeams = async () => {
      try {
        const [pRes, tRes] = await Promise.all([
          api.get('/players').catch(() => ({ data: [] })),
          api.get('/teams').catch(() => ({ data: [] }))
        ]);
        
        setAllPlayers(Array.isArray(pRes.data) ? pRes.data : pRes.data?.data || []);
        setAllTeams(Array.isArray(tRes.data) ? tRes.data : tRes.data?.data || []);
      } catch (error) {}
    };

    fetchCoupons();
    fetchPlayersAndTeams();
  }, [user]);

  const allBets = coupons.map(c => {
    // On prend en compte les différentes manières d'écrire l'état et les gains selon si c'est un pari normal ou un tournoi
    const etat = (c.etat || c.state || 'PENDING').toUpperCase();
    let status = 'pending';
    if (etat === 'GAGNER' || etat === 'WON' || c.isWon) status = 'won';
    if (etat === 'PERDU' || etat === 'LOST') status = 'lost';

    return {
      amount: Number(c.amount) || 0,
      potentialWin: Number(c.gains || c.potentialGain) || 0,
      status: status
    };
  });

  const wonBets = allBets.filter(bet => bet.status === 'won');
  const lostBets = allBets.filter(bet => bet.status === 'lost');

  // Calculs économiques
  const totalStaked = allBets.reduce((sum, bet) => sum + bet.amount, 0);
  const totalWinnings = wonBets.reduce((sum, bet) => sum + bet.potentialWin, 0);
  const totalLost = lostBets.reduce((sum, bet) => sum + bet.amount, 0);
  
  // Formule ROI
  const realNetProfit = totalWinnings - totalStaked;
  const roi = totalStaked > 0 ? ((realNetProfit / totalStaked) * 100).toFixed(1) : '0.0';

  return (
      <div className="min-h-screen bg-background pb-24 font-sans animate-in fade-in duration-500">
        <Header showBack title="Mes Paris" subtitle="Historique & Statistiques" />
        
        <main className="p-4 max-w-md mx-auto space-y-6">
          
          {/* CARTE DE STATISTIQUES PREMIUM */}
          <div className="bg-gradient-to-br from-primary to-primary-hover rounded-[2rem] p-6 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-white opacity-5 rounded-full blur-2xl"></div>
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-500 opacity-10 rounded-full blur-3xl"></div>

            <div className="relative z-10">
              <div className="flex justify-between items-center mb-6">
                <span className="text-gray-300 text-xs font-bold uppercase tracking-widest flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-400" /> Bilan Global
                </span>
              </div>

              <div className="mb-6">
                <p className="text-gray-400 text-sm mb-1 font-medium">Solde Actuel</p>
                <div className="flex items-baseline gap-2">
                  <h1 className="text-4xl font-black tracking-tighter">{balance.toLocaleString()}</h1>
                  <span className="text-xl text-blue-400 font-bold">F</span>
                </div>
              </div>

              {/* GRID DES STATS */}
              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/10">
                <div className="space-y-1.5">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                    <Target className="w-3 h-3 text-gray-300" /> Misé
                  </p>
                  <p className="text-white font-bold text-sm">{totalStaked.toLocaleString()} F</p>
                </div>
                
                <div className="space-y-1.5">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                    <Activity className="w-3 h-3 text-red-400" /> Perdu
                  </p>
                  <p className="text-red-400 font-bold text-sm">{totalLost.toLocaleString()} F</p>
                </div>
                
                <div className="space-y-1.5">
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                    <TrendingUp className={`w-3 h-3 ${parseFloat(roi) >= 0 ? 'text-green-400' : 'text-red-400'}`} /> ROI
                  </p>
                  <Badge 
                    variant="outline" 
                    className={`font-black text-xs border-none px-2 py-0.5 ${parseFloat(roi) >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}
                  >
                    {parseFloat(roi) > 0 ? '+' : ''}{roi}%
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* LISTE DES TICKETS (On passe les données en props !) */}
          <div>
            <BettingHistory coupons={coupons} loading={loading} allPlayers={allPlayers} allTeams={allTeams} />
          </div>
          
        </main>
      </div>
  );
}