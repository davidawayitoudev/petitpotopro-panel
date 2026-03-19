import React, { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/contexts/WalletContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { TeamAvatar } from '@/components/TeamAvatar';
import { Trophy, Star, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface MatchVotingProps {
  players: any[];
  onVoteSuccess: () => void;
  loading?: boolean;
}

const MatchVoting: React.FC<MatchVotingProps> = ({ players, onVoteSuccess, loading }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { refreshWallet } = useWallet();
  const [votingPlayer, setVotingPlayer] = useState<any>(null);
  const [isVoting, setIsVoting] = useState(false);

  const sortedPlayersForVote = [...players].sort((a, b) => {
    return (b.buts || 0) - (a.buts || 0);
  });

  const handleVote = async () => {
    if (!user) {
      toast({ title: "Connexion requise", description: "Veuillez vous connecter pour voter.", variant: "destructive" });
      navigate('/auth');
      return;
    }
    if (!votingPlayer) return;

    setIsVoting(true);
    try {
      const formData = new FormData();
      formData.append('playerId', votingPlayer.id);
      formData.append('userId', user.id);

      await api.post('/mvp', formData);

      toast({ title: "Vote enregistré !", description: `Votre vote pour ${votingPlayer.firstname} a été pris en compte.` });
      await refreshWallet(); 
      setVotingPlayer(null);
      onVoteSuccess();
    } catch (error: any) {
      // 1. Dumper l'erreur exacte dans la console
      console.error('🔥 DÉTAIL DE L\'ERREUR API:', error.response?.data || error.message);
      
      
      const errorData = error.response?.data;
      let displayMsg = "Impossible d'enregistrer le vote. Vérifiez votre solde.";
      if (errorData?.message) {
        displayMsg = Array.isArray(errorData.message) ? errorData.message.join(' | ') : errorData.message;
      }
      
      toast({ title: "Erreur", description: displayMsg, variant: "destructive" });
    } finally {
      setIsVoting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-orange-500 text-white rounded-3xl p-6 shadow-lg text-center">
        <Star className="w-10 h-10 mx-auto mb-2 fill-white opacity-90" />
        <h3 className="font-black text-xl uppercase italic">Homme du Tournoi</h3>
        <p className="text-xs mt-1 text-orange-100">Soutenez votre joueur favori ! Chaque vote coûte 100 FCFA (votes illimités).</p>
      </div>

      <h3 className="font-black uppercase italic text-gray-800 mb-4 flex items-center gap-2">
        <Trophy className="w-5 h-5 text-green-600" /> Stats Globales
      </h3>
      
      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>
      ) : (
        <div className="space-y-3">
          {sortedPlayersForVote.length > 0 ? sortedPlayersForVote.map((player, idx) => (
            <div key={player.id || idx} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TeamAvatar logoUrl={player.avatar} name={player.lastname || 'Joueur'} size="w-10 h-10" />
                <div>
                  <h4 className="font-bold text-sm text-gray-900">{player.firstname} <span className="uppercase">{player.lastname}</span></h4>
                  <p className="text-[10px] text-gray-500 font-bold">
                    ⚽ {player.buts || 0} Buts
                  </p>
                </div>
              </div>
              <Button 
                onClick={() => setVotingPlayer(player)}
                size="sm" 
                className="bg-orange-100 text-orange-600 hover:bg-orange-500 hover:text-white font-bold rounded-xl text-xs h-8 px-4"
              >
                Voter
              </Button>
            </div>
          )) : (
            <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed text-gray-400 text-sm">Aucun joueur trouvé.</div>
          )}
        </div>
      )}

      <Dialog open={!!votingPlayer} onOpenChange={(open) => !open && setVotingPlayer(null)}>
        <DialogContent className="rounded-3xl max-w-xs">
          <DialogHeader>
            <DialogTitle className="text-center text-xl font-black">Confirmer le vote</DialogTitle>
            <DialogDescription className="text-center">
              Soutenez votre joueur favori pour le prix de l'Homme du Tournoi !
            </DialogDescription>
          </DialogHeader>

          {votingPlayer && (
            <div className="py-4 flex flex-col items-center">
              <TeamAvatar logoUrl={votingPlayer.avatar} name={votingPlayer.lastname || 'Joueur'} size="w-20 h-20 shadow-md mb-3" />
              <h4 className="font-bold text-lg text-gray-900">{votingPlayer.firstname} <span className="uppercase">{votingPlayer.lastname}</span></h4>
              
              <div className="mt-6 bg-orange-50 w-full p-4 rounded-2xl border border-orange-100 text-center">
                <p className="text-xs text-orange-600 font-bold uppercase tracking-widest mb-1">Coût du vote</p>
                <p className="text-2xl font-black text-orange-500">100 FCFA</p>
              </div>
            </div>
          )}

          <div className="flex gap-3 mt-2">
            <Button variant="outline" className="flex-1 rounded-xl font-bold" onClick={() => setVotingPlayer(null)} disabled={isVoting}>
              Annuler
            </Button>
            <Button className="flex-1 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold" onClick={handleVote} disabled={isVoting}>
              {isVoting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Payer & Voter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MatchVoting;