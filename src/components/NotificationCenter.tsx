import { useState, useEffect } from "react";
import { Bell, X, Trophy, CreditCard, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { api } from "@/lib/api"; // <-- ON UTILISE TON API

interface Notification {
  id: string;
  type: string;
  message: string;
  is_read: boolean;
  created_at: string;
  match_id?: string;
}

export function NotificationCenter() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fonction pour récupérer les notifications depuis ton API NestJS
  const fetchNotifications = async (showLoader = false) => {
    if (!user) return;

    try {
      if (showLoader) setLoading(true);
      
      // ⚠️ Ajuste cet endpoint selon ce que ton dev Backend a prévu (ex: '/notifications/user/id' ou juste '/notifications')
      const response = await api.get(`/notifications`); 
      const data = response.data || [];

      setNotifications(data);
      setUnreadCount(data.filter((n: Notification) => !n.is_read).length);
    } catch (error) {
      console.warn('Erreur lors de la récupération des notifications:', error);
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;

    // Premier chargement avec le loader
    fetchNotifications(true);
    
    // SYSTÈME DE POLLING : On vérifie les nouvelles notifications toutes les 30 secondes en arrière-plan
    const interval = setInterval(() => {
      fetchNotifications(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  const markAsRead = async (notificationId: string) => {
    try {
      // Mise à jour de l'UI immédiatement pour la fluidité
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));

      // Appel API pour marquer comme lu
      await api.patch(`/notifications/${notificationId}`, { is_read: true });
    } catch (error) {
      console.error('Erreur lors du marquage de la notification:', error);
    }
  };

  const markAllAsRead = async () => {
    if (!user || unreadCount === 0) return;
    
    try {
      // Mise à jour UI
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);

      // Appel API pour tout marquer comme lu (Ajuste l'endpoint selon ton Backend)
      await api.patch('/notifications/read-all');
    } catch (error) {
      console.error('Erreur lors du marquage global:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'goal': return <span className="text-xl">⚽</span>;
      case 'match_start': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'card': return <span className="text-xl">🟨</span>;
      case 'red_card': return <span className="text-xl">🟥</span>;
      case 'wallet_topup': 
      case 'wallet_withdraw': return <CreditCard className="w-5 h-5 text-blue-500" />;
      case 'bet_won': return <Trophy className="w-5 h-5 text-green-500" />;
      case 'bet_lost': return <X className="w-5 h-5 text-red-500" />;
      default: return <Bell className="w-5 h-5 text-gray-400" />;
    }
  };

  const getNotificationCategory = (type: string) => {
    if (['goal', 'match_start', 'card', 'red_card'].includes(type)) return 'Match';
    if (['wallet_topup', 'wallet_withdraw'].includes(type)) return 'Portefeuille';
    if (['bet_placed', 'bet_won', 'bet_lost'].includes(type)) return 'Paris';
    return 'Général';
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
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] animate-pulse border-2 border-[#1a2c38]"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      
      <SheetContent className="w-full sm:max-w-md bg-[#f8f9fa] border-l-0">
        <SheetHeader className="flex flex-row items-center justify-between pb-4 border-b">
          <SheetTitle className="flex items-center gap-2 text-gray-900">
            <Bell className="h-5 w-5 text-green-600" />
            Notifications
          </SheetTitle>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead} className="text-xs text-gray-500 hover:text-green-600">
              Tout marquer lu
            </Button>
          )}
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-6rem)] mt-4 pr-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
              <p className="text-xs text-gray-400">Chargement...</p>
            </div>
           ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <div className="bg-gray-100 p-4 rounded-full mb-4">
                <Bell className="h-8 w-8 text-gray-300" />
              </div>
              <p className="font-medium text-gray-600">Aucune notification</p>
              <p className="text-xs text-center mt-1">Vos alertes apparaîtront ici</p>
            </div>
          ) : (
            <div className="space-y-3 pb-8">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    notification.is_read 
                      ? 'bg-white border-gray-100 shadow-sm' 
                      : 'bg-green-50 border-green-100 shadow-md ring-1 ring-green-100'
                  }`}
                  onClick={() => !notification.is_read && markAsRead(notification.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-xl flex-shrink-0 ${notification.is_read ? 'bg-gray-50' : 'bg-white'}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0 pt-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${notification.is_read ? 'text-gray-400' : 'text-green-600'}`}>
                          {getNotificationCategory(notification.type)}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true, locale: fr })}
                        </span>
                      </div>
                      <p className={`text-sm leading-snug ${notification.is_read ? 'text-gray-600' : 'text-gray-900 font-bold'}`}>
                        {notification.message}
                      </p>
                    </div>
                    {!notification.is_read && (
                      <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0 mt-2 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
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