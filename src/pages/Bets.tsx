import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import Header from "@/components/Header";
import { useWallet } from "@/contexts/WalletContext";
import { BettingHistory } from "@/components/BettingHistory";

export default function Bets() {
  const { combo_bets: comboBets, bets, balance } = useWallet();
  
  // Combiner tous les paris pour les stats
  const allBets = [
    ...bets.map(b => ({ ...b, amount: b.amount, status: b.status, potentialWin: b.potentialWin })),
    ...comboBets.map(b => ({ ...b, amount: b.amount, status: b.status, potentialWin: b.potentialWin }))
  ];

  const wonBets = allBets.filter(bet => bet.status === 'won');
  const lostBets = allBets.filter(bet => bet.status === 'lost');

  // Calculs économiques
  const totalStaked = allBets.reduce((sum, bet) => sum + bet.amount, 0);
  const totalWinnings = wonBets.reduce((sum, bet) => sum + bet.potentialWin, 0);
  const totalLost = lostBets.reduce((sum, bet) => sum + bet.amount, 0);
  const netProfit = totalWinnings - totalLost; // Simplifié car totalWinnings inclut la mise pour les paris gagnés ? Non, potentialWin inclut la mise.
  // Si potentialWin inclut la mise, alors netProfit = totalWinnings - totalStaked.
  // Vérifions: potentialWin = amount * odds.
  // Si je gagne 100 * 2 = 200. J'ai misé 100. Profit net = 100.
  // Si je perds 100. Profit net = -100.
  // Formule ROI = (Gains nets / Mise totale) * 100
  // Gains nets = (Somme des gains reçus) - (Somme des mises totales)
  const realNetProfit = totalWinnings - totalStaked;
  const roi = totalStaked > 0 ? ((realNetProfit / totalStaked) * 100).toFixed(1) : '0.0';

  return (
      <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans animate-in fade-in duration-500">
        <Header />
        
        {/* Header Solde */}
        <div className="bg-white px-6 pt-2 pb-8 rounded-b-[2rem] shadow-sm mb-6 relative z-10">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-gray-500 font-medium text-sm">Compte Principal</h2>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-gray-50">
              <MoreHorizontal className="h-4 w-4 text-gray-600" />
            </Button>
          </div>
          
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 tracking-tight">
              {balance.toLocaleString()} <span className="text-2xl text-gray-400 font-normal">F</span>
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Total Misé</p>
              <p className="text-gray-900 font-bold">{totalStaked.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">Total Perdu</p>
              <p className="text-red-500 font-bold">{totalLost.toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">ROI</p>
              <p className={`font-bold ${parseFloat(roi) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                {parseFloat(roi) > 0 ? '+' : ''}{roi}%
              </p>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 max-w-md">
          <BettingHistory />
        </div>
      </div>
  );
}