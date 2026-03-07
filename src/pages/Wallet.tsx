// import { useState, useEffect } from "react";
// import { useAuth } from "@/contexts/AuthContext";
// import { supabase } from "@/integrations/supabase/client";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
// import { Badge } from "@/components/ui/badge";
// import { ArrowUpCircle, ArrowDownCircle, Wallet as WalletIcon, Copy } from "lucide-react";
// import { formatTogoLocalDateTime } from "@/lib/dateUtils";
// import { formatDistanceToNow } from "date-fns";
// import { fr } from "date-fns/locale";
// import { useToast } from "@/hooks/use-toast";
// import { useContactSettings } from "@/hooks/useContactSettings";
// import Header from "@/components/Header";
// import { WalletProvider } from "@/contexts/WalletContext";

// interface Transaction {
//   id: string;
//   type: string;
//   amount: number;
//   created_at: string;
//   match_id?: string;
//   match?: {
//     home_team: string;
//     away_team: string;
//   };
// }

// export default function Wallet() {
//   const { user } = useAuth();
//   const { toast } = useToast();
//   const { contactSettings, loading: contactLoading } = useContactSettings();
//   const [balance, setBalance] = useState(0);
//   const [transactions, setTransactions] = useState<Transaction[]>([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     if (user) {
//       fetchWalletData();
//     }
//   }, [user]);

//   const fetchWalletData = async () => {
//     if (!user) return;

//     setLoading(true);
//     try {
//       // Fetch wallet balance
//       const { data: walletData, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', user.id)
//         .maybeSingle();

//       if (walletError) throw walletError;
      
//       // If no wallet exists, create one
//       if (!walletData) {
//         const { error: createError } = await supabase
//           .from('wallets')
//           .insert({ id: user.id, balance: 0 });
        
//         if (createError) throw createError;
//         setBalance(0);
//       } else {
//         setBalance(walletData.balance || 0);
//       }

//       // Fetch transactions with match details
//       const { data: transactionsData, error: transactionsError } = await supabase
//         .from('transactions')
//         .select(`
//           *,
//           matches:match_id (
//             home_team,
//             away_team
//           )
//         `)
//         .eq('user_id', user.id)
//         .order('created_at', { ascending: false })
//         .limit(50);

//       if (transactionsError) throw transactionsError;
//       setTransactions(transactionsData || []);
//     } catch (error) {
//       console.error('Error fetching wallet data:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données du portefeuille",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const getTransactionIcon = (type: string) => {
//     switch (type) {
//       case 'topup':
//         return <ArrowUpCircle className="h-4 w-4 text-green-600" />;
//       case 'withdrawal':
//         return <ArrowDownCircle className="h-4 w-4 text-red-600" />;
//       case 'bet':
//         return <ArrowDownCircle className="h-4 w-4 text-orange-600" />;
//       case 'win':
//         return <ArrowUpCircle className="h-4 w-4 text-green-600" />;
//       default:
//         return <WalletIcon className="h-4 w-4" />;
//     }
//   };

//   const getTransactionColor = (type: string) => {
//     switch (type) {
//       case 'topup':
//       case 'win':
//         return 'text-green-600';
//       case 'withdrawal':
//       case 'bet':
//         return 'text-red-600';
//       default:
//         return 'text-muted-foreground';
//     }
//   };

//   const getTransactionLabel = (type: string) => {
//     switch (type) {
//       case 'topup':
//         return 'Recharge';
//       case 'withdrawal':
//         return 'Retrait';
//       case 'bet':
//         return 'Pari';
//       case 'win':
//         return 'Gain';
//       default:
//         return type;
//     }
//   };

//   const getTransactionDescription = (transaction: Transaction) => {
//     if (transaction.match) {
//       return `${transaction.match.home_team} vs ${transaction.match.away_team}`;
//     }
//     return getTransactionLabel(transaction.type);
//   };

//   const copyWhatsAppNumber = () => {
//     const number = contactSettings.whatsapp_number.replace(/\s/g, '');
//     navigator.clipboard.writeText(number);
//     toast({
//       title: "Numéro copié",
//       description: "Le numéro WhatsApp a été copié dans le presse-papiers"
//     });
//   };

//   const openWhatsApp = () => {
//     const number = contactSettings.whatsapp_number.replace(/\s/g, '').replace('+', '');
//     const message = encodeURIComponent('Bonjour, je souhaite effectuer une recharge sur mon compte Zemoz.');
//     const whatsappUrl = `https://wa.me/${number}?text=${message}`;
//     window.open(whatsappUrl, '_blank');
//   };

//   if (contactLoading) {
//     return (
//       <WalletProvider>
//         <div className="min-h-screen bg-background">
//           <Header />
//           <div className="container mx-auto p-4">
//             <div className="text-center py-8">
//               <p>Chargement des paramètres...</p>
//             </div>
//           </div>
//         </div>
//       </WalletProvider>
//     );
//   }

//   if (!user) {
//     return (
//       <div className="min-h-screen flex items-center justify-center">
//         <Card>
//           <CardContent className="p-6">
//             <p className="text-muted-foreground">Vous devez être connecté pour accéder à votre portefeuille.</p>
//           </CardContent>
//         </Card>
//       </div>
//     );
//   }

//   return (
//     <WalletProvider>
//       <div className="min-h-screen bg-background">
//         <Header />
//         <div className="container mx-auto p-4 space-y-6">
//         <h1 className="text-2xl font-bold flex items-center gap-2">
//           <WalletIcon className="h-6 w-6" />
//           Mon Portefeuille
//         </h1>

//         {/* Balance Card */}
//         <Card className="bg-gradient-to-r from-primary/10 to-primary/5">
//           <CardHeader>
//             <CardTitle className="flex items-center justify-between">
//               <span>Solde actuel</span>
//               <WalletIcon className="h-5 w-5" />
//             </CardTitle>
//           </CardHeader>
//           <CardContent>
//             <div className="text-3xl font-bold text-primary mb-4">
//               {balance.toLocaleString()} FCFA
//             </div>
//             <div className="flex gap-3">
//               <Dialog>
//                 <DialogTrigger asChild>
//                   <Button className="flex-1">
//                     <ArrowUpCircle className="h-4 w-4 mr-2" />
//                     Recharger
//                   </Button>
//                 </DialogTrigger>
//                 <DialogContent>
//                   <DialogHeader>
//                     <DialogTitle>Recharger votre compte</DialogTitle>
//                   </DialogHeader>
//                    <div className="space-y-4">
//                      <p className="text-muted-foreground">
//                        Pour recharger votre compte, contactez un administrateur via WhatsApp.
//                      </p>
//                      <div className="space-y-2">
//                        <Button 
//                          onClick={openWhatsApp}
//                          className="w-full justify-between"
//                        >
//                          Contacter via WhatsApp: {contactSettings.whatsapp_number}
//                          <Copy className="h-4 w-4" />
//                        </Button>
//                        <Button 
//                          onClick={copyWhatsAppNumber}
//                          variant="outline" 
//                          className="w-full"
//                        >
//                          Copier le numéro
//                        </Button>
//                      </div>
//                    </div>
//                 </DialogContent>
//               </Dialog>

//               <Dialog>
//                 <DialogTrigger asChild>
//                   <Button variant="outline" className="flex-1">
//                     <ArrowDownCircle className="h-4 w-4 mr-2" />
//                     Retirer
//                   </Button>
//                 </DialogTrigger>
//                 <DialogContent>
//                   <DialogHeader>
//                     <DialogTitle>Retirer de l'argent</DialogTitle>
//                   </DialogHeader>
//                    <div className="space-y-4">
//                      <p className="text-muted-foreground">
//                        Pour retirer de l'argent, contactez un administrateur via WhatsApp.
//                      </p>
//                      <div className="space-y-2">
//                        <Button 
//                          onClick={openWhatsApp}
//                          className="w-full justify-between"
//                        >
//                          Contacter via WhatsApp: {contactSettings.whatsapp_number}
//                          <Copy className="h-4 w-4" />
//                        </Button>
//                        <Button 
//                          onClick={copyWhatsAppNumber}
//                          variant="outline" 
//                          className="w-full"
//                        >
//                          Copier le numéro
//                        </Button>
//                      </div>
//                    </div>
//                 </DialogContent>
//               </Dialog>
//             </div>
//           </CardContent>
//         </Card>

//         {/* Transaction History */}
//         <Card>
//           <CardHeader>
//             <CardTitle>Historique des transactions</CardTitle>
//           </CardHeader>
//           <CardContent>
//             {loading ? (
//               <div className="space-y-3">
//                 {[...Array(5)].map((_, i) => (
//                   <div key={i} className="h-16 bg-muted animate-pulse rounded" />
//                 ))}
//               </div>
//             ) : transactions.length === 0 ? (
//               <div className="text-center py-8 text-muted-foreground">
//                 <WalletIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
//                 <p>Aucune transaction trouvée</p>
//               </div>
//             ) : (
//               <div className="space-y-3">
//                 {transactions.map((transaction) => (
//                   <div
//                     key={transaction.id}
//                     className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
//                   >
//                     <div className="flex items-center gap-3">
//                       {getTransactionIcon(transaction.type)}
//                       <div>
//                         <div className="flex items-center gap-2">
//                           <span className="font-medium">
//                             {getTransactionLabel(transaction.type)}
//                           </span>
//                           <Badge variant="outline" className="text-xs">
//                             💳
//                           </Badge>
//                         </div>
//                         <p className="text-sm text-muted-foreground">
//                           {getTransactionDescription(transaction)}
//                         </p>
//                         <p className="text-xs text-muted-foreground">
//                           {formatDistanceToNow(new Date(transaction.created_at), {
//                             addSuffix: true,
//                             locale: fr
//                           })}
//                         </p>
//                       </div>
//                     </div>
//                     <div className={`text-right ${getTransactionColor(transaction.type)}`}>
//                       <span className="font-semibold">
//                         {transaction.type === 'bet' || transaction.type === 'withdrawal' ? '-' : '+'}
//                         {transaction.amount.toLocaleString()} FCFA
//                       </span>
//                     </div>
//                   </div>
//                 ))}
//               </div>
//             )}
//           </CardContent>
//         </Card>
//         </div>
//       </div>
//     </WalletProvider>
//   );
// }