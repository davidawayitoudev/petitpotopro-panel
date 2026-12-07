import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { registerSessionCleanup } from '@/session/storeResetRegistry';
import { getSessionGeneration, isCurrentSession } from '@/session/session';

// Types pour les notifications
export interface Notification {
  id: string;
  user_id: string;
  type: 'wallet_topup' | 'wallet_withdraw' | 'bet_placed' | 'bet_win' | 'bet_loss' | 'match_goal' | 'match_card' | 'match_event';
  message: string;
  match_id?: string;
  created_at: string;
  is_read: boolean;
}

// Stockage local des notifications (simulé)
const mockNotifications: Map<string, Notification[]> = new Map();
registerSessionCleanup(() => mockNotifications.clear());

// Fonction pour générer un ID unique
const generateId = (): string => {
  return `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export function useNotifications() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Fonction interne pour créer une notification
  const createNotification = async (
    type: Notification['type'],
    message: string,
    matchId?: string
  ): Promise<Notification | null> => {
    if (!user) return null;
    const requestGeneration = getSessionGeneration();

    try {
      // Simuler un délai réseau
      await new Promise(resolve => setTimeout(resolve, 300));
      if (!isCurrentSession(requestGeneration)) return null;

      // Créer la notification
      const newNotification: Notification = {
        id: generateId(),
        user_id: user.id,
        type,
        message,
        match_id: matchId,
        created_at: new Date().toISOString(),
        is_read: false
      };

      // Stocker dans la Map
      const userNotifications = mockNotifications.get(user.id) || [];
      mockNotifications.set(user.id, [newNotification, ...userNotifications]);

      // Log pour le débogage
      console.log('🔔 Notification créée:', {
        type,
        message,
        matchId,
        userId: user.id
      });

      // Déclencher un événement personnalisé pour mettre à jour l'UI
      const event = new CustomEvent('notification-created', {
        detail: newNotification
      });
      window.dispatchEvent(event);

      return newNotification;

    } catch (error) {
      console.error('Error creating notification:', error);
      return null;
    }
  };

  // Récupérer toutes les notifications de l'utilisateur
  const getUserNotifications = async (): Promise<Notification[]> => {
    if (!user) return [];
    const requestGeneration = getSessionGeneration();

    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      if (!isCurrentSession(requestGeneration)) return [];
      return mockNotifications.get(user.id) || [];
    } catch (error) {
      console.error('Error getting notifications:', error);
      return [];
    }
  };

  // Marquer une notification comme lue
  const markAsRead = async (notificationId: string): Promise<boolean> => {
    if (!user) return false;
    const requestGeneration = getSessionGeneration();

    try {
      await new Promise(resolve => setTimeout(resolve, 200));
      if (!isCurrentSession(requestGeneration)) return false;

      const userNotifications = mockNotifications.get(user.id) || [];
      const updatedNotifications = userNotifications.map(notif => 
        notif.id === notificationId ? { ...notif, is_read: true } : notif
      );
      mockNotifications.set(user.id, updatedNotifications);

      // Déclencher un événement de mise à jour
      const event = new CustomEvent('notifications-updated');
      window.dispatchEvent(event);

      return true;

    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  };

  // Marquer toutes les notifications comme lues
  const markAllAsRead = async (): Promise<boolean> => {
    if (!user) return false;
    const requestGeneration = getSessionGeneration();

    try {
      await new Promise(resolve => setTimeout(resolve, 300));
      if (!isCurrentSession(requestGeneration)) return false;

      const userNotifications = mockNotifications.get(user.id) || [];
      const updatedNotifications = userNotifications.map(notif => ({ ...notif, is_read: true }));
      mockNotifications.set(user.id, updatedNotifications);

      // Déclencher un événement de mise à jour
      const event = new CustomEvent('notifications-updated');
      window.dispatchEvent(event);

      return true;

    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return false;
    }
  };

  // Supprimer une notification
  const deleteNotification = async (notificationId: string): Promise<boolean> => {
    if (!user) return false;
    const requestGeneration = getSessionGeneration();

    try {
      await new Promise(resolve => setTimeout(resolve, 200));
      if (!isCurrentSession(requestGeneration)) return false;

      const userNotifications = mockNotifications.get(user.id) || [];
      const updatedNotifications = userNotifications.filter(notif => notif.id !== notificationId);
      mockNotifications.set(user.id, updatedNotifications);

      // Déclencher un événement de mise à jour
      const event = new CustomEvent('notifications-updated');
      window.dispatchEvent(event);

      return true;

    } catch (error) {
      console.error('Error deleting notification:', error);
      return false;
    }
  };

  // Create notification for wallet top-up
  const notifyWalletTopUp = async (amount: number) => {
    if (!user) return;

    try {
      await createNotification(
        'wallet_topup',
        `Recharge de ${amount} FCFA effectuée avec succès`
      );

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
      await createNotification(
        'wallet_withdraw',
        `Retrait de ${amount} FCFA effectué avec succès`
      );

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

    // Traduire le type de pari pour l'affichage
    const betTypeDisplay = betType === '1' ? 'victoire domicile' : 
                          betType === 'X' ? 'match nul' : 
                          'victoire extérieur';

    try {
      await createNotification(
        'bet_placed',
        `Pari de ${amount} FCFA placé (${betTypeDisplay}) avec une cote de ${odds}`,
        matchId
      );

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
      await createNotification(
        'bet_win',
        `🎉 Félicitations! Votre pari de ${amount} FCFA vous a rapporté ${winAmount} FCFA`,
        matchId
      );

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
      await createNotification(
        'bet_loss',
        `Votre pari de ${amount} FCFA n'a pas été gagnant cette fois-ci`,
        matchId
      );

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
      await createNotification(
        'match_event',
        message,
        matchId
      );

      toast({
        title: "Événement de match",
        description: message
      });
    } catch (error) {
      console.error('Error creating match event notification:', error);
    }
  };

  // Notification pour un but
  const notifyGoal = async (matchId: string, teamName: string, scorerName: string, minute: number) => {
    if (!user) return;

    const message = `⚽ But de ${scorerName} (${teamName}) à la ${minute}e minute!`;
    
    try {
      await createNotification('match_goal', message, matchId);

      toast({
        title: "⚽ But!",
        description: message
      });
    } catch (error) {
      console.error('Error creating goal notification:', error);
    }
  };

  // Notification pour un carton
  const notifyCard = async (matchId: string, teamName: string, playerName: string, cardType: 'jaune' | 'rouge') => {
    if (!user) return;

    const message = `${cardType === 'rouge' ? '🟥' : '🟨'} Carton ${cardType} pour ${playerName} (${teamName})`;
    
    try {
      await createNotification('match_card', message, matchId);

      toast({
        title: `Carton ${cardType}`,
        description: message
      });
    } catch (error) {
      console.error('Error creating card notification:', error);
    }
  };

  return {
    // Création de notifications
    notifyWalletTopUp,
    notifyWalletWithdraw,
    notifyBetPlaced,
    notifyBetWin,
    notifyBetLoss,
    notifyMatchEvent,
    notifyGoal,
    notifyCard,
    
    // Gestion des notifications
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    
    // Utilitaires
    createNotification
  };
}