import React, { useState, useEffect } from "react";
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCoupons = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      try {
        const response = await api.get(`/users/coupons/${user.id}`);
        setCoupons(response.data || []);
      } catch (error) {
        console.error("Erreur récupération historique:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchPlayers = async () => {
      try {
        const res = await api.get('/players');
        setAllPlayers(res.data || []);
      } catch (error) {}
    };

    fetchCoupons();
    fetchPlayers();
  }, [user]);

  const allBets = coupons.map(c => {
    const etat = c.etat?.toUpperCase() || 'PENDING';
    let status = 'pending';
    if (etat === 'GAGNER' || etat === 'WON') status = 'won';
    if (etat === 'PERDU' || etat === 'LOST') status = 'lost';

    return {
      amount: Number(c.amount) || 0,
      potentialWin: Number(c.gains) || 0,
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
      <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans animate-in fade-in duration-500">
        <Header showBack title="Mes Paris" subtitle="Historique & Statistiques" />
        
        <main className="p-4 max-w-md mx-auto space-y-6">
          
          {/* CARTE DE STATISTIQUES PREMIUM */}
          <div className="bg-gradient-to-br from-[#1a2c38] to-[#2c4a5c] rounded-[2rem] p-6 text-white shadow-xl relative overflow-hidden">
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
            <BettingHistory coupons={coupons} loading={loading} allPlayers={allPlayers} />
          </div>
          
        </main>
      </div>
  );
}