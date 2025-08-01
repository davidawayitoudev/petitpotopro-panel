
// import React, { useState, useEffect } from 'react';
// import { formatTogoLocalDate, formatTogoLocalDateTime } from '@/lib/dateUtils';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
// import { Button } from '@/components/ui/button';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
// import { Badge } from '@/components/ui/badge';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { Wallet, Plus, ArrowUpDown, Loader2 } from 'lucide-react';
// import { formatFCFA } from '@/lib/fcfa';
// import { AdminContactSettings } from './AdminContactSettings';

// interface AdminWalletsProps {
//   onStatsUpdate: () => void;
// }

// export const AdminWallets: React.FC<AdminWalletsProps> = ({ onStatsUpdate }) => {
//   const { toast } = useToast();
//   const [wallets, setWallets] = useState<any[]>([]);
//   const [transactions, setTransactions] = useState<any[]>([]);
//   const [users, setUsers] = useState<any[]>([]);
//   const [registeredPhones, setRegisteredPhones] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [processing, setProcessing] = useState(false);
//   const [dialogOpen, setDialogOpen] = useState(false);
//   const [walletAction, setWalletAction] = useState({
//     phone_number: '',
//     amount: '',
//     type: 'topup',
//     description: ''
//   });

//   useEffect(() => {
//     loadData();
//   }, []);

//   const loadData = async () => {
//     try {
//       setLoading(true);
//       const [walletsResult, transactionsResult, usersResult, phonesResult] = await Promise.all([
//         supabase.from('wallets').select('*').order('updated_at', { ascending: false }),
//         supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(50),
//         supabase.from('profiles').select('user_id, phone_number, first_name, last_name').order('created_at', { ascending: false }),
//         supabase.from('profiles').select('user_id, phone_number, first_name, last_name').not('phone_number', 'is', null).order('phone_number')
//       ]);

//       if (walletsResult.error) {
//         console.error('Error loading wallets:', walletsResult.error);
//         throw walletsResult.error;
//       }
//       if (transactionsResult.error) {
//         console.error('Error loading transactions:', transactionsResult.error);
//         throw transactionsResult.error;
//       }
//       if (usersResult.error) {
//         console.error('Error loading users:', usersResult.error);
//         throw usersResult.error;
//       }
//       if (phonesResult.error) {
//         console.error('Error loading phones:', phonesResult.error);
//         throw phonesResult.error;
//       }

//       setWallets(walletsResult.data || []);
//       setTransactions(transactionsResult.data || []);
//       setUsers(usersResult.data || []);
//       setRegisteredPhones(phonesResult.data || []);
//     } catch (error) {
//       console.error('Error loading wallet data:', error);
//       toast({
//         title: "Erreur",
//         description: "Impossible de charger les données des portefeuilles",
//         variant: "destructive"
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   const processWalletAction = async () => {
//     if (!walletAction.phone_number?.trim() || !walletAction.amount?.trim()) {
//       toast({
//         title: "Erreur",
//         description: "Veuillez sélectionner un numéro de téléphone et entrer un montant",
//         variant: "destructive"
//       });
//       return;
//     }

//     const amount = parseInt(walletAction.amount);
//     if (isNaN(amount) || amount <= 0) {
//       toast({
//         title: "Erreur",
//         description: "Veuillez entrer un montant valide supérieur à 0",
//         variant: "destructive"
//       });
//       return;
//     }

//     try {
//       setProcessing(true);

//       // Find user by phone number
//       const { data: userProfile, error: userError } = await supabase
//         .from('profiles')
//         .select('user_id')
//         .eq('phone_number', walletAction.phone_number.trim())
//         .single();

//       if (userError || !userProfile) {
//         toast({
//           title: "Erreur",
//           description: "Utilisateur non trouvé avec ce numéro de téléphone",
//           variant: "destructive"
//         });
//         return;
//       }

//       // Get current wallet balance
//       const { data: wallet, error: walletError } = await supabase
//         .from('wallets')
//         .select('balance')
//         .eq('id', userProfile.user_id)
//         .maybeSingle();

//       if (walletError) {
//         console.error('Error fetching wallet:', walletError);
//         throw walletError;
//       }

//       const currentBalance = wallet?.balance || 0;

//       // Check if withdrawal would result in negative balance
//       if (walletAction.type === 'withdrawal' && currentBalance < amount) {
//         toast({
//           title: "Erreur",
//           description: `Solde insuffisant. Solde actuel: ${formatFCFA(currentBalance)}`,
//           variant: "destructive"
//         });
//         return;
//       }

//       const newBalance = walletAction.type === 'topup' 
//         ? currentBalance + amount 
//         : Math.max(0, currentBalance - amount);

//       // Update wallet balance or create wallet if it doesn't exist
//       const { error: updateError } = await supabase
//         .from('wallets')
//         .upsert({ 
//           id: userProfile.user_id, 
//           balance: newBalance,
//           updated_at: new Date().toISOString()
//         });

//       if (updateError) {
//         console.error('Error updating wallet:', updateError);
//         throw updateError;
//       }

//       // Record transaction
//       const { error: transactionError } = await supabase
//         .from('transactions')
//         .insert([{
//           user_id: userProfile.user_id,
//           amount: walletAction.type === 'topup' ? amount : -amount,
//           type: walletAction.type
//         }]);

//       if (transactionError) {
//         console.error('Error creating transaction:', transactionError);
//         throw transactionError;
//       }

//       // Create notification for the user (non-blocking)
//       try {
//         await supabase.rpc('create_notification', {
//           p_user_id: userProfile.user_id,
//           p_type: walletAction.type === 'topup' ? 'wallet_topup' : 'wallet_withdraw',
//           p_message: walletAction.type === 'topup' 
//             ? `Recharge de ${formatFCFA(amount)} effectuée avec succès`
//             : `Retrait de ${formatFCFA(amount)} effectué avec succès`
//         });
//       } catch (notificationError) {
//         console.error('Error creating notification (non-blocking):', notificationError);
//       }

//       // Log admin action (non-blocking)
//       try {
//         await supabase.rpc('log_admin_action', {
//           action_text: `Traitement portefeuille ${walletAction.type}`,
//           details_json: { 
//             ...walletAction, 
//             user_id: userProfile.user_id,
//             previous_balance: currentBalance,
//             new_balance: newBalance
//           }
//         });
//       } catch (logError) {
//         console.error('Error logging admin action (non-blocking):', logError);
//       }

//       toast({ 
//         title: "Succès", 
//         description: `${walletAction.type === 'topup' ? 'Crédit' : 'Débit'} de ${formatFCFA(amount)} effectué avec succès pour ${walletAction.phone_number}`
//       });
      
//       // Reset form and close dialog
//       setWalletAction({ phone_number: '', amount: '', type: 'topup', description: '' });
//       setDialogOpen(false);
      
//       // Refresh data
//       await Promise.all([loadData(), onStatsUpdate()]);
//     } catch (error) {
//       console.error('Error processing wallet action:', error);
      
//       // More specific error messages
//       const errorMessage = error.message || error.toString();
//       if (errorMessage.includes('wallet') || errorMessage.includes('balance')) {
//         toast({
//           title: "Erreur",
//           description: "Erreur lors de la mise à jour du portefeuille. Veuillez vérifier les données.",
//           variant: "destructive"
//         });
//       } else if (errorMessage.includes('transaction')) {
//         toast({
//           title: "Erreur",
//           description: "Erreur lors de l'enregistrement de la transaction. Veuillez vérifier l'historique.",
//           variant: "destructive"
//         });
//       } else {
//         toast({
//           title: "Erreur",
//           description: "Impossible de traiter l'action sur le portefeuille. Veuillez réessayer.",
//           variant: "destructive"
//         });
//       }
//     } finally {
//       setProcessing(false);
//     }
//   };

//   const getUserPhone = (userId: string) => {
//     const user = users.find(u => u.user_id === userId);
//     return user?.phone_number || 'N/A';
//   };

//   const getTransactionTypeText = (type: string) => {
//     const typeMap = {
//       'topup': 'Crédit',
//       'bet': 'Pari',
//       'bet_win': 'Gain',
//       'withdrawal': 'Retrait'
//     };
//     return typeMap[type] || type;
//   };

//   const getTransactionBadgeVariant = (type: string) => {
//     const positiveTypes = ['topup', 'bet_win'];
//     const negativeTypes = ['bet', 'withdrawal'];
    
//     if (positiveTypes.includes(type)) return 'default';
//     if (negativeTypes.includes(type)) return 'destructive';
//     return 'secondary';
//   };

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center p-8">
//         <Loader2 className="h-8 w-8 animate-spin" />
//         <span className="ml-2">Chargement des portefeuilles...</span>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       <Tabs defaultValue="wallets" className="w-full">
//         <TabsList className="grid w-full grid-cols-3">
//           <TabsTrigger value="wallets">Portefeuilles</TabsTrigger>
//           <TabsTrigger value="transactions">Transactions</TabsTrigger>
//           <TabsTrigger value="contact">Contact</TabsTrigger>
//         </TabsList>
        
//         <TabsContent value="wallets" className="space-y-4">
//       {/* Wallet Management */}
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center justify-between">
//             <div className="flex items-center space-x-2">
//               <Wallet className="h-5 w-5" />
//               <span>Gestion des Portefeuilles</span>
//             </div>
//             <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button>
//                   <Plus className="h-4 w-4 mr-2" />
//                   Action Portefeuille
//                 </Button>
//               </DialogTrigger>
//               <DialogContent>
//                 <DialogHeader>
//                   <DialogTitle>Action sur Portefeuille</DialogTitle>
//                 </DialogHeader>
//                 <div className="space-y-4">
//                   <div>
//                     <Label>Numéro de téléphone</Label>
//                     <Select
//                       value={walletAction.phone_number}
//                       onValueChange={(value) => setWalletAction(prev => ({ ...prev, phone_number: value }))}
//                       disabled={processing}
//                     >
//                       <SelectTrigger>
//                         <SelectValue placeholder="Sélectionner un numéro de téléphone" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         {registeredPhones.map((phone) => (
//                           <SelectItem key={phone.user_id} value={phone.phone_number}>
//                             {phone.phone_number} - {phone.first_name} {phone.last_name}
//                           </SelectItem>
//                         ))}
//                       </SelectContent>
//                     </Select>
//                     {registeredPhones.length === 0 && (
//                       <p className="text-sm text-muted-foreground mt-1">
//                         Aucun numéro de téléphone enregistré trouvé
//                       </p>
//                     )}
//                   </div>
//                   <div>
//                     <Label>Type d'action</Label>
//                     <Select
//                       value={walletAction.type}
//                       onValueChange={(value) => setWalletAction(prev => ({ ...prev, type: value }))}
//                       disabled={processing}
//                     >
//                       <SelectTrigger>
//                         <SelectValue />
//                       </SelectTrigger>
//                       <SelectContent>
//                         <SelectItem value="topup">Crédit</SelectItem>
//                         <SelectItem value="withdrawal">Débit</SelectItem>
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   <div>
//                     <Label>Montant (FCFA)</Label>
//                     <Input
//                       type="number"
//                       min="1"
//                       step="1"
//                       value={walletAction.amount}
//                       onChange={(e) => setWalletAction(prev => ({ ...prev, amount: e.target.value }))}
//                       placeholder="Montant en FCFA"
//                       disabled={processing}
//                     />
//                   </div>
//                   <div>
//                     <Label>Description (optionnel)</Label>
//                     <Input
//                       value={walletAction.description}
//                       onChange={(e) => setWalletAction(prev => ({ ...prev, description: e.target.value }))}
//                       placeholder="Description de l'action"
//                       disabled={processing}
//                     />
//                   </div>
//                   <Button 
//                     onClick={processWalletAction} 
//                     className="w-full"
//                     disabled={processing}
//                   >
//                     {processing ? (
//                       <>
//                         <Loader2 className="h-4 w-4 mr-2 animate-spin" />
//                         Traitement...
//                       </>
//                     ) : (
//                       'Exécuter l\'Action'
//                     )}
//                   </Button>
//                 </div>
//               </DialogContent>
//             </Dialog>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           {wallets.length === 0 ? (
//             <div className="text-center py-8 text-muted-foreground">
//               Aucun portefeuille trouvé
//             </div>
//           ) : (
//             <Table>
//               <TableHeader>
//                 <TableRow>
//                   <TableHead>Numéro de téléphone</TableHead>
//                   <TableHead>Solde</TableHead>
//                   <TableHead>Dernière Mise à Jour</TableHead>
//                 </TableRow>
//               </TableHeader>
//               <TableBody>
//                 {wallets.map((wallet) => (
//                   <TableRow key={wallet.id}>
//                     <TableCell>
//                       <div className="flex flex-col">
//                         <span className="font-medium">{getUserPhone(wallet.id)}</span>
//                         <span className="text-sm text-muted-foreground">
//                           {wallet.id.slice(0, 8)}...
//                         </span>
//                       </div>
//                     </TableCell>
//                     <TableCell>
//                       <Badge variant={wallet.balance > 0 ? "default" : "secondary"}>
//                         {formatFCFA(wallet.balance)}
//                       </Badge>
//                     </TableCell>
//                     <TableCell>
//                        {formatTogoLocalDate(wallet.updated_at)}
//                     </TableCell>
//                   </TableRow>
//                 ))}
//               </TableBody>
//             </Table>
//           )}
//         </CardContent>
//       </Card>

//         </TabsContent>

//         <TabsContent value="transactions" className="space-y-4">
//       <Card>
//         <CardHeader>
//           <CardTitle className="flex items-center space-x-2">
//             <ArrowUpDown className="h-5 w-5" />
//             <span>Historique des Transactions</span>
//           </CardTitle>
//         </CardHeader>
//         <CardContent>
//           {transactions.length === 0 ? (
//             <div className="text-center py-8 text-muted-foreground">
//               Aucune transaction trouvée
//             </div>
//           ) : (
//             <Table>
//               <TableHeader>
//                 <TableRow>
//                   <TableHead>Numéro de téléphone</TableHead>
//                   <TableHead>Type</TableHead>
//                   <TableHead>Montant</TableHead>
//                   <TableHead>Date</TableHead>
//                 </TableRow>
//               </TableHeader>
//               <TableBody>
//                 {transactions.slice(0, 20).map((transaction) => (
//                   <TableRow key={transaction.id}>
//                     <TableCell>
//                       <div className="flex flex-col">
//                         <span className="font-medium">{getUserPhone(transaction.user_id)}</span>
//                         <span className="text-sm text-muted-foreground">
//                           {transaction.user_id.slice(0, 8)}...
//                         </span>
//                       </div>
//                     </TableCell>
//                     <TableCell>
//                       <Badge variant={getTransactionBadgeVariant(transaction.type)}>
//                         {getTransactionTypeText(transaction.type)}
//                       </Badge>
//                     </TableCell>
//                     <TableCell>
//                       <span className={transaction.amount >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
//                         {transaction.amount >= 0 ? '+' : ''}{formatFCFA(Math.abs(transaction.amount))}
//                       </span>
//                     </TableCell>
//                     <TableCell>
//                        {formatTogoLocalDateTime(transaction.created_at)}
//                     </TableCell>
//                   </TableRow>
//                 ))}
//               </TableBody>
//             </Table>
//           )}
//         </CardContent>
//       </Card>
//         </TabsContent>

//         <TabsContent value="contact" className="space-y-4">
//           <AdminContactSettings />
//         </TabsContent>
//       </Tabs>
//     </div>
//   );
// };



import React, { useState, useEffect } from 'react';
import { formatTogoLocalDate, formatTogoLocalDateTime } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Wallet, Plus, ArrowUpDown, Loader2, Search, Check, ChevronsUpDown } from 'lucide-react';
import { formatFCFA } from '@/lib/fcfa';
import { AdminContactSettings } from './AdminContactSettings';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface AdminWalletsProps {
  onStatsUpdate: () => void;
}

export const AdminWallets: React.FC<AdminWalletsProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [wallets, setWallets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [registeredPhones, setRegisteredPhones] = useState<any[]>([]);
  const [filteredPhones, setFilteredPhones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [phoneSearchOpen, setPhoneSearchOpen] = useState(false);
  const [phoneSearchValue, setPhoneSearchValue] = useState('');
  const [walletAction, setWalletAction] = useState({
    phone_number: '',
    amount: '',
    type: 'topup',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  // Filter phones based on search
  useEffect(() => {
    if (!phoneSearchValue) {
      setFilteredPhones(registeredPhones.slice(0, 50)); // Limiter à 50 résultats initiaux
    } else {
      const filtered = registeredPhones.filter(phone => 
        phone.phone_number.toLowerCase().includes(phoneSearchValue.toLowerCase()) ||
        `${phone.first_name} ${phone.last_name}`.toLowerCase().includes(phoneSearchValue.toLowerCase())
      ).slice(0, 20); // Limiter à 20 résultats de recherche
      setFilteredPhones(filtered);
    }
  }, [phoneSearchValue, registeredPhones]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [walletsResult, transactionsResult, usersResult, phonesResult] = await Promise.all([
        supabase.from('wallets').select('*').order('updated_at', { ascending: false }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('profiles').select('user_id, phone_number, first_name, last_name').order('created_at', { ascending: false }),
        supabase.from('profiles').select('user_id, phone_number, first_name, last_name').not('phone_number', 'is', null).order('phone_number')
      ]);

      if (walletsResult.error) {
        console.error('Error loading wallets:', walletsResult.error);
        throw walletsResult.error;
      }
      if (transactionsResult.error) {
        console.error('Error loading transactions:', transactionsResult.error);
        throw transactionsResult.error;
      }
      if (usersResult.error) {
        console.error('Error loading users:', usersResult.error);
        throw usersResult.error;
      }
      if (phonesResult.error) {
        console.error('Error loading phones:', phonesResult.error);
        throw phonesResult.error;
      }

      setWallets(walletsResult.data || []);
      setTransactions(transactionsResult.data || []);
      setUsers(usersResult.data || []);
      setRegisteredPhones(phonesResult.data || []);
    } catch (error) {
      console.error('Error loading wallet data:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données des portefeuilles",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const processWalletAction = async () => {
    if (!walletAction.phone_number?.trim() || !walletAction.amount?.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un numéro de téléphone et entrer un montant",
        variant: "destructive"
      });
      return;
    }

    const amount = parseInt(walletAction.amount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer un montant valide supérieur à 0",
        variant: "destructive"
      });
      return;
    }

    try {
      setProcessing(true);

      // Find user by phone number
      const { data: userProfile, error: userError } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('phone_number', walletAction.phone_number.trim())
        .single();

      if (userError || !userProfile) {
        toast({
          title: "Erreur",
          description: "Utilisateur non trouvé avec ce numéro de téléphone",
          variant: "destructive"
        });
        return;
      }

      // Get current wallet balance
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('balance')
        .eq('id', userProfile.user_id)
        .maybeSingle();

      if (walletError) {
        console.error('Error fetching wallet:', walletError);
        throw walletError;
      }

      const currentBalance = wallet?.balance || 0;

      // Check if withdrawal would result in negative balance
      if (walletAction.type === 'withdrawal' && currentBalance < amount) {
        toast({
          title: "Erreur",
          description: `Solde insuffisant. Solde actuel: ${formatFCFA(currentBalance)}`,
          variant: "destructive"
        });
        return;
      }

      const newBalance = walletAction.type === 'topup' 
        ? currentBalance + amount 
        : Math.max(0, currentBalance - amount);

      // Update wallet balance or create wallet if it doesn't exist
      const { error: updateError } = await supabase
        .from('wallets')
        .upsert({ 
          id: userProfile.user_id, 
          balance: newBalance,
          updated_at: new Date().toISOString()
        });

      if (updateError) {
        console.error('Error updating wallet:', updateError);
        throw updateError;
      }

      // Record transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: userProfile.user_id,
          amount: walletAction.type === 'topup' ? amount : -amount,
          type: walletAction.type
        }]);

      if (transactionError) {
        console.error('Error creating transaction:', transactionError);
        throw transactionError;
      }

      // Create notification for the user (non-blocking)
      try {
        await supabase.rpc('create_notification', {
          p_user_id: userProfile.user_id,
          p_type: walletAction.type === 'topup' ? 'wallet_topup' : 'wallet_withdraw',
          p_message: walletAction.type === 'topup' 
            ? `Recharge de ${formatFCFA(amount)} effectuée avec succès`
            : `Retrait de ${formatFCFA(amount)} effectué avec succès`
        });
      } catch (notificationError) {
        console.error('Error creating notification (non-blocking):', notificationError);
      }

      // Log admin action (non-blocking)
      try {
        await supabase.rpc('log_admin_action', {
          action_text: `Traitement portefeuille ${walletAction.type}`,
          details_json: { 
            ...walletAction, 
            user_id: userProfile.user_id,
            previous_balance: currentBalance,
            new_balance: newBalance
          }
        });
      } catch (logError) {
        console.error('Error logging admin action (non-blocking):', logError);
      }

      toast({ 
        title: "Succès", 
        description: `${walletAction.type === 'topup' ? 'Crédit' : 'Débit'} de ${formatFCFA(amount)} effectué avec succès pour ${walletAction.phone_number}`
      });
      
      // Reset form and close dialog
      setWalletAction({ phone_number: '', amount: '', type: 'topup', description: '' });
      setPhoneSearchValue('');
      setDialogOpen(false);
      
      // Refresh data
      await Promise.all([loadData(), onStatsUpdate()]);
    } catch (error) {
      console.error('Error processing wallet action:', error);
      
      // More specific error messages
      const errorMessage = error.message || error.toString();
      if (errorMessage.includes('wallet') || errorMessage.includes('balance')) {
        toast({
          title: "Erreur",
          description: "Erreur lors de la mise à jour du portefeuille. Veuillez vérifier les données.",
          variant: "destructive"
        });
      } else if (errorMessage.includes('transaction')) {
        toast({
          title: "Erreur",
          description: "Erreur lors de l'enregistrement de la transaction. Veuillez vérifier l'historique.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Erreur",
          description: "Impossible de traiter l'action sur le portefeuille. Veuillez réessayer.",
          variant: "destructive"
        });
      }
    } finally {
      setProcessing(false);
    }
  };

  const getUserPhone = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user?.phone_number || 'N/A';
  };

  const getTransactionTypeText = (type: string) => {
    const typeMap = {
      'topup': 'Crédit',
      'bet': 'Pari',
      'bet_win': 'Gain',
      'withdrawal': 'Retrait'
    };
    return typeMap[type] || type;
  };

  const getTransactionBadgeVariant = (type: string) => {
    const positiveTypes = ['topup', 'bet_win'];
    const negativeTypes = ['bet', 'withdrawal'];
    
    if (positiveTypes.includes(type)) return 'default';
    if (negativeTypes.includes(type)) return 'destructive';
    return 'secondary';
  };

  const getSelectedPhoneDisplay = () => {
    if (!walletAction.phone_number) return "Rechercher un numéro...";
    const selectedPhone = registeredPhones.find(phone => phone.phone_number === walletAction.phone_number);
    if (selectedPhone) {
      return `${selectedPhone.phone_number} - ${selectedPhone.first_name} ${selectedPhone.last_name}`;
    }
    return walletAction.phone_number;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Chargement des portefeuilles...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="wallets" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="wallets">Portefeuilles</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
        </TabsList>
        
        <TabsContent value="wallets" className="space-y-4">
          {/* Wallet Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Wallet className="h-5 w-5" />
                  <span>Gestion des Portefeuilles</span>
                </div>
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Action Portefeuille
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Action sur Portefeuille</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Numéro de téléphone</Label>
                        <Popover open={phoneSearchOpen} onOpenChange={setPhoneSearchOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={phoneSearchOpen}
                              className="w-full justify-between"
                              disabled={processing}
                            >
                              <span className="truncate">{getSelectedPhoneDisplay()}</span>
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-full p-0" align="start">
                            <Command>
                              <CommandInput 
                                placeholder="Rechercher par numéro ou nom..." 
                                value={phoneSearchValue}
                                onValueChange={setPhoneSearchValue}
                              />
                              <CommandList>
                                <CommandEmpty>
                                  {phoneSearchValue ? "Aucun résultat trouvé." : "Tapez pour rechercher..."}
                                </CommandEmpty>
                                <CommandGroup>
                                  {filteredPhones.map((phone) => (
                                    <CommandItem
                                      key={phone.user_id}
                                      value={phone.phone_number}
                                      onSelect={(currentValue) => {
                                        setWalletAction(prev => ({ 
                                          ...prev, 
                                          phone_number: currentValue === walletAction.phone_number ? "" : currentValue 
                                        }));
                                        setPhoneSearchOpen(false);
                                        setPhoneSearchValue('');
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          walletAction.phone_number === phone.phone_number ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      <div className="flex flex-col">
                                        <span className="font-medium">{phone.phone_number}</span>
                                        <span className="text-sm text-muted-foreground">
                                          {phone.first_name} {phone.last_name}
                                        </span>
                                      </div>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                                {phoneSearchValue && filteredPhones.length === 0 && (
                                  <CommandGroup>
                                    <CommandItem
                                      onSelect={() => {
                                        // Permettre la saisie manuelle si aucun résultat
                                        setWalletAction(prev => ({ 
                                          ...prev, 
                                          phone_number: phoneSearchValue 
                                        }));
                                        setPhoneSearchOpen(false);
                                        setPhoneSearchValue('');
                                      }}
                                    >
                                      <Plus className="mr-2 h-4 w-4" />
                                      Utiliser "{phoneSearchValue}"
                                    </CommandItem>
                                  </CommandGroup>
                                )}
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                        {registeredPhones.length === 0 && (
                          <p className="text-sm text-muted-foreground mt-1">
                            Aucun numéro de téléphone enregistré trouvé
                          </p>
                        )}
                      </div>
                      <div>
                        <Label>Type d'action</Label>
                        <Select
                          value={walletAction.type}
                          onValueChange={(value) => setWalletAction(prev => ({ ...prev, type: value }))}
                          disabled={processing}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="topup">Crédit</SelectItem>
                            <SelectItem value="withdrawal">Débit</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Montant (FCFA)</Label>
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          value={walletAction.amount}
                          onChange={(e) => setWalletAction(prev => ({ ...prev, amount: e.target.value }))}
                          placeholder="Montant en FCFA"
                          disabled={processing}
                        />
                      </div>
                      <div>
                        <Label>Description (optionnel)</Label>
                        <Input
                          value={walletAction.description}
                          onChange={(e) => setWalletAction(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Description de l'action"
                          disabled={processing}
                        />
                      </div>
                      <Button 
                        onClick={processWalletAction} 
                        className="w-full"
                        disabled={processing}
                      >
                        {processing ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Traitement...
                          </>
                        ) : (
                          'Exécuter l\'Action'
                        )}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {wallets.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Aucun portefeuille trouvé
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numéro de téléphone</TableHead>
                      <TableHead>Solde</TableHead>
                      <TableHead>Dernière Mise à Jour</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {wallets.map((wallet) => (
                      <TableRow key={wallet.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{getUserPhone(wallet.id)}</span>
                            <span className="text-sm text-muted-foreground">
                              {wallet.id.slice(0, 8)}...
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={wallet.balance > 0 ? "default" : "secondary"}>
                            {formatFCFA(wallet.balance)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatTogoLocalDate(wallet.updated_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <ArrowUpDown className="h-5 w-5" />
                <span>Historique des Transactions</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Aucune transaction trouvée
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Numéro de téléphone</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Montant</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.slice(0, 20).map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium">{getUserPhone(transaction.user_id)}</span>
                            <span className="text-sm text-muted-foreground">
                              {transaction.user_id.slice(0, 8)}...
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getTransactionBadgeVariant(transaction.type)}>
                            {getTransactionTypeText(transaction.type)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className={transaction.amount >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                            {transaction.amount >= 0 ? '+' : ''}{formatFCFA(Math.abs(transaction.amount))}
                          </span>
                        </TableCell>
                        <TableCell>
                          {formatTogoLocalDateTime(transaction.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="space-y-4">
          <AdminContactSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
};