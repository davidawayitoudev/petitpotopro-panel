// import { useState, useEffect } from "react";
// import { Bell, X, Trophy, CreditCard, AlertTriangle } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
// import { Badge } from "@/components/ui/badge";
// import { ScrollArea } from "@/components/ui/scroll-area";
// import { useAuth } from "@/contexts/AuthContext";
// import { formatDistanceToNow } from "date-fns";
// import { fr } from "date-fns/locale";
// import { api } from "@/lib/api"; 

// // Types
// interface Notification {
//   id: string;
//   type: string;
//   message: string;
//   is_read: boolean;
//   created_at: string;
//   match_id?: string;
// }

// // Données constantes pour les notifications
// const MOCK_NOTIFICATIONS: Notification[] = [
//   {
//     id: '1',
//     type: 'goal',
//     message: '⚽ But de Kylian Mbappé (PSG) à la 23e minute',
//     is_read: false,
//     created_at: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 minutes
//     match_id: 'match1'
//   },
//   {
//     id: '2',
//     type: 'match_start',
//     message: '🚨 Le match PSG vs OM a commencé',
//     is_read: false,
//     created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes
//     match_id: 'match1'
//   },
//   {
//     id: '3',
//     type: 'bet_won',
//     message: '🏆 Félicitations ! Votre pari sur la victoire du PSG est gagnant',
//     is_read: false,
//     created_at: new Date(Date.now() - 1000 * 60 * 60).toISOString(), // 1 heure
//   },
//   {
//     id: '4',
//     type: 'wallet_topup',
//     message: '💳 Votre portefeuille a été crédité de 50€',
//     is_read: true,
//     created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 heures
//   },
//   {
//     id: '5',
//     type: 'card',
//     message: '🟨 Carton jaune pour Leonardo Balerdi (OM)',
//     is_read: true,
//     created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 jour
//     match_id: 'match1'
//   },
//   {
//     id: '6',
//     type: 'bet_placed',
//     message: '🏆 Nouveau pari enregistré : PSG vainqueur',
//     is_read: true,
//     created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), // 2 jours
//   },
//   {
//     id: '7',
//     type: 'red_card',
//     message: '🟥 Carton rouge pour Marquinhos (PSG)',
//     is_read: false,
//     created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(), // 15 minutes
//     match_id: 'match1'
//   }
// ];

// // Clé pour le stockage local
// const NOTIFICATIONS_STORAGE_KEY = 'user_notifications';

// export function NotificationCenter() {
//   const { user } = useAuth();
//   const [notifications, setNotifications] = useState<Notification[]>([]);
//   const [unreadCount, setUnreadCount] = useState(0);
//   const [isOpen, setIsOpen] = useState(false);
//   const [loading, setLoading] = useState(false);

//   // Fonction pour récupérer les notifications depuis le localStorage
//   const getStoredNotifications = (): Notification[] => {
//     try {
//       if (!user) return [];
      
//       const storageKey = `${NOTIFICATIONS_STORAGE_KEY}_${user.id}`;
//       const stored = localStorage.getItem(storageKey);
      
//       if (stored) {
//         return JSON.parse(stored);
//       }
      
//       // Si pas de notifications stockées, utiliser les mock notifications
//       // et les associer à l'utilisateur
//       const userNotifications = MOCK_NOTIFICATIONS.map(n => ({
//         ...n,
//         id: `${user.id}_${n.id}`
//       }));
      
//       localStorage.setItem(storageKey, JSON.stringify(userNotifications));
//       return userNotifications;
//     } catch (error) {
//       console.error('Error reading notifications from localStorage:', error);
//       return [];
//     }
//   };

//   // Fonction pour sauvegarder les notifications dans le localStorage
//   const saveNotifications = (updatedNotifications: Notification[]) => {
//     try {
//       if (!user) return;
      
//       const storageKey = `${NOTIFICATIONS_STORAGE_KEY}_${user.id}`;
//       localStorage.setItem(storageKey, JSON.stringify(updatedNotifications));
//     } catch (error) {
//       console.error('Error saving notifications to localStorage:', error);
//     }
//   };

//   const fetchNotifications = async (showLoader = false) => {
//     if (!user) return;

//     try {
//       if (showLoader) setLoading(true);
      
//       const response = await api.get(`/notifications`); 
//       const data = response.data || [];

//       setNotifications(data);
//       setUnreadCount(data.filter((n: Notification) => !n.is_read).length);
//     } catch (error) {
//       // 🥷 On avale l'erreur 404 silencieusement en attendant que David crée la route
//     } finally {
//       if (showLoader) setLoading(false);
//     }
//   };

//   useEffect(() => {
//     if (!user) return;

//     fetchNotifications(true);

//   }, [user]);

//   const markAllAsRead = async () => {
//     if (!user || unreadCount === 0) return;
    
//     try {
//       setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
//       setUnreadCount(0);
//       await api.patch('/notifications/read-all');
//     } catch (error) {
//       // Silencieux
//     }
//   };

//   const getNotificationIcon = (type: string) => {
//     switch (type) {
//       case 'goal': return <span className="text-xl">⚽</span>;
//       case 'match_start': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
//       case 'card': return <span className="text-xl">🟨</span>;
//       case 'red_card': return <span className="text-xl">🟥</span>;
//       case 'wallet_topup': 
//       case 'wallet_withdraw': return <CreditCard className="w-5 h-5 text-blue-500" />;
//       case 'bet_won': return <Trophy className="w-5 h-5 text-green-500" />;
//       case 'bet_lost': return <X className="w-5 h-5 text-red-500" />;
//       default: return <Bell className="w-5 h-5 text-gray-400" />;
//     }
//   };

//   const getNotificationCategory = (type: string) => {
//     if (['goal', 'match_start', 'card', 'red_card'].includes(type)) return 'Match';
//     if (['wallet_topup', 'wallet_withdraw'].includes(type)) return 'Portefeuille';
//     if (['bet_placed', 'bet_won', 'bet_lost'].includes(type)) return 'Paris';
//     return 'Général';
//   };

//   const formatNotificationTime = (dateString: string) => {
//     try {
//       return formatDistanceToNow(new Date(dateString), {
//         addSuffix: true,
//         locale: fr
//       });
//     } catch (error) {
//       return 'Date inconnue';
//     }
//   };

//   if (!user) return null;

//   return (
//     <Sheet open={isOpen} onOpenChange={setIsOpen}>
//       <SheetTrigger asChild>
//         <Button variant="ghost" size="icon" className="relative">
//           <Bell className="h-5 w-5" />
//           {unreadCount > 0 && (
//             <Badge 
//               variant="destructive" 
//               className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] animate-pulse border-2 border-[#1a2c38]"
//             >
//               {unreadCount > 9 ? '9+' : unreadCount}
//             </Badge>
//           )}
//         </Button>
//       </SheetTrigger>
      
//       <SheetContent className="w-full sm:max-w-md bg-[#f8f9fa] border-l-0">
//         <SheetHeader className="flex flex-row items-center justify-between pb-4 border-b">
//           <SheetTitle className="flex items-center gap-2 text-gray-900">
//             <Bell className="h-5 w-5 text-green-600" />
//             Notifications
//           </SheetTitle>
//           {unreadCount > 0 && (
//             <Button variant="ghost" size="sm" onClick={markAllAsRead} className="text-xs text-gray-500 hover:text-green-600">
//               Tout marquer lu
//             </Button>
//           )}
//         </SheetHeader>

//         <ScrollArea className="h-[calc(100vh-6rem)] mt-4 pr-4">
//           {loading ? (
//             <div className="flex flex-col items-center justify-center py-12 gap-3">
//               <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
//               <p className="text-xs text-gray-400">Chargement...</p>
//             </div>
//            ) : notifications.length === 0 ? (
//             <div className="flex flex-col items-center justify-center py-20 text-gray-400">
//               <div className="bg-gray-100 p-4 rounded-full mb-4">
//                 <Bell className="h-8 w-8 text-gray-300" />
//               </div>
//               <p className="font-medium text-gray-600">Aucune notification</p>
//               <p className="text-xs text-center mt-1">Vos alertes apparaîtront ici</p>
//             </div>
//           ) : (
//             <div className="space-y-3 pb-8">
//               {notifications.map((notification) => (
//                 <div
//                   key={notification.id}
//                   className={`p-4 rounded-2xl border transition-all cursor-pointer ${
//                     notification.is_read 
//                       ? 'bg-white border-gray-100 shadow-sm' 
//                       : 'bg-green-50 border-green-100 shadow-md ring-1 ring-green-100'
//                   }`}
//                   onClick={() => !notification.is_read && markAllAsRead()}
//                 >
//                   <div className="flex items-start gap-3">
//                     <div className={`p-2 rounded-xl flex-shrink-0 ${notification.is_read ? 'bg-gray-50' : 'bg-white'}`}>
//                       {getNotificationIcon(notification.type)}
//                     </div>
//                     <div className="flex-1 min-w-0 pt-1">
//                       <div className="flex items-center justify-between mb-1">
//                         <span className={`text-[10px] font-bold uppercase tracking-wider ${notification.is_read ? 'text-gray-400' : 'text-green-600'}`}>
//                           {getNotificationCategory(notification.type)}
//                         </span>
//                         <span className="text-[10px] text-gray-400">
//                           {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true, locale: fr })}
//                         </span>
//                       </div>
//                       <p className={`text-sm leading-snug ${notification.is_read ? 'text-gray-600' : 'text-gray-900 font-bold'}`}>
//                         {notification.message}
//                       </p>
//                     </div>
//                     {!notification.is_read && (
//                       <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0 mt-2 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
//                     )}
//                   </div>
//                 </div>
//               ))}
//             </div>
//           )}
//         </ScrollArea>
//       </SheetContent>
//     </Sheet>
//   );
// }