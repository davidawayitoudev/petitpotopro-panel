import { useState, useEffect } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

// Types
interface Notification {
  id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
  match_id?: string;
}

// Données constantes pour les notifications
const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    type: 'goal',
    message: '⚽ But de Kylian Mbappé (PSG) à la 23e minute',
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 minutes
    match_id: 'match1'
  },
  {
    id: '2',
    type: 'match_start',
    message: '🚨 Le match PSG vs OM a commencé',
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes
    match_id: 'match1'
  },
  {
    id: '3',
    type: 'bet_won',
    message: '🏆 Félicitations ! Votre pari sur la victoire du PSG est gagnant',
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 heure
  },
  {
    id: '4',
    type: 'wallet_topup',
    message: '💳 Votre portefeuille a été crédité de 50€',
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 heures
  },
  {
    id: '5',
    type: 'card',
    message: '🟨 Carton jaune pour Leonardo Balerdi (OM)',
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 jour
    match_id: 'match1'
  },
  {
    id: '6',
    type: 'bet_placed',
    message: '🏆 Nouveau pari enregistré : PSG vainqueur',
    is_read: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), // 2 jours
  },
  {
    id: '7',
    type: 'red_card',
    message: '🟥 Carton rouge pour Marquinhos (PSG)',
    is_read: false,
    created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 minutes
    match_id: 'match1'
  }
];

// Clé pour le stockage local
const NOTIFICATIONS_STORAGE_KEY = 'user_notifications';

export function NotificationCenter() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fonction pour récupérer les notifications depuis le localStorage
  const getStoredNotifications = (): Notification[] => {
    try {
      if (!user) return [];
      
      const storageKey = `${NOTIFICATIONS_STORAGE_KEY}_${user.id}`;
      const stored = localStorage.getItem(storageKey);
      
      if (stored) {
        return JSON.parse(stored);
      }
      
      // Si pas de notifications stockées, utiliser les mock notifications
      // et les associer à l'utilisateur
      const userNotifications = MOCK_NOTIFICATIONS.map(n => ({
        ...n,
        id: `${user.id}_${n.id}`
      }));
      
      localStorage.setItem(storageKey, JSON.stringify(userNotifications));
      return userNotifications;
    } catch (error) {
      console.error('Error reading notifications from localStorage:', error);
      return [];
    }
  };

  // Fonction pour sauvegarder les notifications dans le localStorage
  const saveNotifications = (updatedNotifications: Notification[]) => {
    try {
      if (!user) return;
      
      const storageKey = `${NOTIFICATIONS_STORAGE_KEY}_${user.id}`;
      localStorage.setItem(storageKey, JSON.stringify(updatedNotifications));
    } catch (error) {
      console.error('Error saving notifications to localStorage:', error);
    }
  };

  useEffect(() => {
    if (!user) return;

    fetchNotifications();

    // Simuler des notifications en temps réel
    const interval = setInterval(() => {
      // Ajouter une nouvelle notification aléatoire toutes les 30 secondes
      const newNotifications = generateRandomNotification(user.id);
      
      setNotifications(prev => {
        const updated = [newNotifications, ...prev].slice(0, 20);
        saveNotifications(updated);
        return updated;
      });
      
      setUnreadCount(prev => prev + 1);
    }, 30000); // 30 secondes

    return () => {
      clearInterval(interval);
    };
  }, [user]);

  // Générer une notification aléatoire
  const generateRandomNotification = (userId: string): Notification => {
    const types = ['goal', 'card', 'bet_won', 'wallet_topup'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    const messages: { [key: string]: string } = {
      goal: '⚽ Nouveau but dans le match en cours',
      card: '🟨 Carton jaune pour un joueur',
      bet_won: '🏆 Votre pari est gagnant !',
      wallet_topup: '💳 Votre portefeuille a été crédité'
    };

    return {
      id: `${userId}_${Date.now()}`,
      type,
      message: messages[type],
      is_read: false,
      created_at: new Date().toISOString()
    };
  };

  const fetchNotifications = () => {
    setLoading(true);
    
    // Simuler un délai de chargement
    setTimeout(() => {
      const userNotifications = getStoredNotifications();
      setNotifications(userNotifications);
      setUnreadCount(userNotifications.filter(n => !n.is_read).length);
      setLoading(false);
    }, 500);
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const updatedNotifications = notifications.map(n => 
        n.id === notificationId ? { ...n, is_read: true } : n
      );
      
      setNotifications(updatedNotifications);
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      saveNotifications(updatedNotifications);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;

    try {
      const updatedNotifications = notifications.map(n => ({ ...n, is_read: true }));
      
      setNotifications(updatedNotifications);
      setUnreadCount(0);
      
      saveNotifications(updatedNotifications);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    const iconMap: { [key: string]: string } = {
      'goal': '⚽',
      'match_start': '🚨',
      'card': '🟨',
      'red_card': '🟥',
      'wallet_topup': '💳',
      'wallet_withdraw': '💳',
      'bet_placed': '🏆',
      'bet_won': '🏆',
      'bet_lost': '🏆'
    };
    return iconMap[type] || '📢';
  };

  const getNotificationCategory = (type: string) => {
    if (['goal', 'match_start', 'card', 'red_card'].includes(type)) {
      return 'Match';
    }
    if (['wallet_topup', 'wallet_withdraw'].includes(type)) {
      return 'Wallet';
    }
    if (['bet_placed', 'bet_won', 'bet_lost'].includes(type)) {
      return 'Paris';
    }
    return 'Général';
  };

  const formatNotificationTime = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), {
        addSuffix: true,
        locale: fr
      });
    } catch (error) {
      return 'Date inconnue';
    }
  };

  if (!user) return null;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs animate-pulse"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader className="flex flex-row items-center justify-between">
          <SheetTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </SheetTitle>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={markAllAsRead}
              className="text-xs"
            >
              Tout marquer comme lu
            </Button>
          )}
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-8rem)] mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <Bell className="h-12 w-12 mb-4 opacity-50" />
              <p className="text-center">Aucune notification</p>
              <p className="text-xs text-center mt-2 px-4">
                Vos notifications apparaîtront ici
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                    notification.is_read 
                      ? 'bg-background hover:bg-muted/50' 
                      : 'bg-primary/5 border-primary/20 hover:bg-primary/10'
                  }`}
                  onClick={() => !notification.is_read && markAsRead(notification.id)}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg flex-shrink-0 mt-0.5">
                      {getNotificationIcon(notification.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-xs">
                          {getNotificationCategory(notification.type)}
                        </Badge>
                      </div>
                      <p className={`text-sm ${
                        notification.is_read ? 'text-muted-foreground' : 'text-foreground font-medium'
                      }`}>
                        {notification.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatNotificationTime(notification.created_at)}
                      </p>
                    </div>
                    {!notification.is_read && (
                      <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-2" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}