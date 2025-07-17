import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export function useNotifications() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Create notification for wallet top-up
  const notifyWalletTopUp = async (amount: number) => {
    if (!user) return;

    try {
      await supabase.rpc('create_notification', {
        p_user_id: user.id,
        p_type: 'wallet_topup',
        p_message: `Recharge de ${amount} FCFA effectuée avec succès`
      });

      toast({
        title: "Portefeuille rechargé ✅",
        description: `+${amount} FCFA ajoutés à votre solde`
      });
    } catch (error) {
      console.error('Error creating wallet top-up notification:', error);
    }
  };

  // Create notification for wallet withdrawal
  const notifyWalletWithdraw = async (amount: number) => {
    if (!user) return;

    try {
      await supabase.rpc('create_notification', {
        p_user_id: user.id,
        p_type: 'wallet_withdraw',
        p_message: `Retrait de ${amount} FCFA effectué avec succès`
      });

      toast({
        title: "Retrait effectué ✅",
        description: `${amount} FCFA retiré de votre portefeuille`
      });
    } catch (error) {
      console.error('Error creating wallet withdrawal notification:', error);
    }
  };

  // Create notification for bet placement
  const notifyBetPlaced = async (amount: number, matchId: string, betType: string, odds: number) => {
    if (!user) return;

    try {
      await supabase.rpc('create_notification', {
        p_user_id: user.id,
        p_type: 'bet_placed',
        p_message: `Pari de ${amount} FCFA placé (${betType}) avec une cote de ${odds}`,
        p_match_id: matchId
      });

      toast({
        title: "Pari placé ✅",
        description: `${amount} FCFA pariés avec une cote de ${odds}`
      });
    } catch (error) {
      console.error('Error creating bet placed notification:', error);
    }
  };

  // Create notification for bet win
  const notifyBetWin = async (amount: number, winAmount: number, matchId: string) => {
    if (!user) return;

    try {
      await supabase.rpc('create_notification', {
        p_user_id: user.id,
        p_type: 'bet_win',
        p_message: `🎉 Félicitations! Votre pari de ${amount} FCFA vous a rapporté ${winAmount} FCFA`,
        p_match_id: matchId
      });

      toast({
        title: "Pari gagnant! 🎉",
        description: `Vous avez gagné ${winAmount} FCFA!`
      });
    } catch (error) {
      console.error('Error creating bet win notification:', error);
    }
  };

  // Create notification for bet loss
  const notifyBetLoss = async (amount: number, matchId: string) => {
    if (!user) return;

    try {
      await supabase.rpc('create_notification', {
        p_user_id: user.id,
        p_type: 'bet_loss',
        p_message: `Votre pari de ${amount} FCFA n'a pas été gagnant cette fois-ci`,
        p_match_id: matchId
      });

      toast({
        title: "Pari non gagnant",
        description: `Votre pari de ${amount} FCFA n'a pas été gagnant`,
        variant: "destructive"
      });
    } catch (error) {
      console.error('Error creating bet loss notification:', error);
    }
  };

  // Create notification for match events (for favorites)
  const notifyMatchEvent = async (matchId: string, eventType: string, message: string) => {
    if (!user) return;

    try {
      await supabase.rpc('create_notification', {
        p_user_id: user.id,
        p_type: eventType,
        p_message: message,
        p_match_id: matchId
      });

      toast({
        title: "Événement de match",
        description: message
      });
    } catch (error) {
      console.error('Error creating match event notification:', error);
    }
  };

  return {
    notifyWalletTopUp,
    notifyWalletWithdraw,
    notifyBetPlaced,
    notifyBetWin,
    notifyBetLoss,
    notifyMatchEvent
  };
}