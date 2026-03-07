import React, { useState, useEffect } from 'react';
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
import { AdminContactSettings } from './AdminContactSettings';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
// import { addAdminLog } from './AdminLogs';

// Types
interface Wallet {
  id: string;
  balance: number;
  updated_at: string;
}

interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  type: 'topup' | 'bet' | 'bet_win' | 'withdrawal';
  created_at: string;
  description?: string;
}

interface UserProfile {
  user_id: string;
  phone_number?: string;
  first_name?: string;
  last_name?: string;
}

interface AdminWalletsProps {
  onStatsUpdate: () => void;
}

// Clés pour le stockage local
const WALLETS_STORAGE_KEY = 'admin_wallets';
const TRANSACTIONS_STORAGE_KEY = 'admin_transactions';
const USERS_STORAGE_KEY = 'app_users';

// Données par défaut pour les portefeuilles
const DEFAULT_WALLETS: Wallet[] = [
  { id: 'user1', balance: 25000, updated_at: new Date().toISOString() },
  { id: 'user2', balance: 15000, updated_at: new Date().toISOString() },
  { id: 'user3', balance: 5000, updated_at: new Date().toISOString() },
  { id: 'user4', balance: 0, updated_at: new Date().toISOString() },
  { id: 'user5', balance: 75000, updated_at: new Date().toISOString() }
];

// Données par défaut pour les transactions
const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: 'trans1',
    user_id: 'user1',
    amount: 10000,
    type: 'topup',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    description: 'Recharge manuelle'
  },
  {
    id: 'trans2',
    user_id: 'user1',
    amount: -5000,
    type: 'bet',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    description: 'Pari sur PSG vs OM'
  },
  {
    id: 'trans3',
    user_id: 'user2',
    amount: 15000,
    type: 'bet_win',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    description: 'Gain pari combiné'
  },
  {
    id: 'trans4',
    user_id: 'user3',
    amount: -2000,
    type: 'withdrawal',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    description: 'Retrait vers Mobile Money'
  },
  {
    id: 'trans5',
    user_id: 'user5',
    amount: 25000,
    type: 'topup',
    created_at: new Date().toISOString(),
    description: 'Recharge via Mobile Money'
  }
];

// Données par défaut pour les profils utilisateurs
const DEFAULT_USER_PROFILES: UserProfile[] = [
  { user_id: 'user1', phone_number: '+228 90 00 00 01', first_name: 'Jean', last_name: 'Dupont' },
  { user_id: 'user2', phone_number: '+228 90 00 00 02', first_name: 'Marie', last_name: 'Koné' },
  { user_id: 'user3', phone_number: '+228 90 00 00 03', first_name: 'Koffi', last_name: 'Amouzou' },
  { user_id: 'user4', phone_number: '+228 90 00 00 04', first_name: 'Aïcha', last_name: 'Diallo' },
  { user_id: 'user5', phone_number: '+228 90 00 00 05', first_name: 'Emmanuel', last_name: 'Soglo' }
];

export const AdminWallets: React.FC<AdminWalletsProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [registeredPhones, setRegisteredPhones] = useState<UserProfile[]>([]);
  const [filteredPhones, setFilteredPhones] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [phoneSearchOpen, setPhoneSearchOpen] = useState(false);
  const [phoneSearchValue, setPhoneSearchValue] = useState('');
  const [walletAction, setWalletAction] = useState({
    phone_number: '',
    amount: '',
    type: 'topup' as 'topup' | 'withdrawal',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  // Filter phones based on search
  useEffect(() => {
    if (!phoneSearchValue) {
      setFilteredPhones(registeredPhones.slice(0, 50));
    } else {
      const filtered = registeredPhones.filter(phone => 
        phone.phone_number?.toLowerCase().includes(phoneSearchValue.toLowerCase()) ||
        `${phone.first_name} ${phone.last_name}`.toLowerCase().includes(phoneSearchValue.toLowerCase())
      ).slice(0, 20);
      setFilteredPhones(filtered);
    }
  }, [phoneSearchValue, registeredPhones]);

  // Fonctions de stockage local
  const getStoredWallets = (): Wallet[] => {
    try {
      const stored = localStorage.getItem(WALLETS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      localStorage.setItem(WALLETS_STORAGE_KEY, JSON.stringify(DEFAULT_WALLETS));
      return DEFAULT_WALLETS;
    } catch (error) {
      console.error('Error reading wallets:', error);
      return DEFAULT_WALLETS;
    }
  };

  const getStoredTransactions = (): Transaction[] => {
    try {
      const stored = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(DEFAULT_TRANSACTIONS));
      return DEFAULT_TRANSACTIONS;
    } catch (error) {
      console.error('Error reading transactions:', error);
      return DEFAULT_TRANSACTIONS;
    }
  };

  const getStoredUsers = (): UserProfile[] => {
    try {
      const stored = localStorage.getItem(USERS_STORAGE_KEY);
      if (stored) {
        const users = JSON.parse(stored);
        // Extraire les profils des utilisateurs
        return users.map((user: any) => ({
          user_id: user.auth_user_id || user.id,
          phone_number: user.phone,
          first_name: user.first_name,
          last_name: user.last_name
        }));
      }
      return DEFAULT_USER_PROFILES;
    } catch (error) {
      console.error('Error reading users:', error);
      return DEFAULT_USER_PROFILES;
    }
  };

  const saveWallets = (updatedWallets: Wallet[]) => {
    try {
      localStorage.setItem(WALLETS_STORAGE_KEY, JSON.stringify(updatedWallets));
      setWallets(updatedWallets);
    } catch (error) {
      console.error('Error saving wallets:', error);
      throw error;
    }
  };

  const saveTransactions = (updatedTransactions: Transaction[]) => {
    try {
      localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(updatedTransactions));
      setTransactions(updatedTransactions);
    } catch (error) {
      console.error('Error saving transactions:', error);
      throw error;
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Simuler un délai de chargement
      await new Promise(resolve => setTimeout(resolve, 600));
      
      const loadedWallets = getStoredWallets();
      const loadedTransactions = getStoredTransactions();
      const loadedUsers = getStoredUsers();
      
      setWallets(loadedWallets);
      setTransactions(loadedTransactions.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      ));
      setUsers(loadedUsers);
      
      // Filtrer les utilisateurs avec numéro de téléphone
      const phones = loadedUsers.filter(u => u.phone_number);
      setRegisteredPhones(phones);
      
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
      
      // Simuler un délai de traitement
      await new Promise(resolve => setTimeout(resolve, 800));

      // Trouver l'utilisateur par numéro de téléphone
      const userProfile = users.find(u => u.phone_number === walletAction.phone_number.trim());
      
      if (!userProfile) {
        toast({
          title: "Erreur",
          description: "Utilisateur non trouvé avec ce numéro de téléphone",
          variant: "destructive"
        });
        return;
      }

      // Trouver ou créer le portefeuille
      let wallet = wallets.find(w => w.id === userProfile.user_id);
      const currentBalance = wallet?.balance || 0;

      // Vérifier si le retrait est possible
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
        : currentBalance - amount;

      // Mettre à jour ou créer le portefeuille
      const updatedWallets = wallet
        ? wallets.map(w => w.id === userProfile.user_id 
            ? { ...w, balance: newBalance, updated_at: new Date().toISOString() }
            : w)
        : [...wallets, { 
            id: userProfile.user_id, 
            balance: newBalance, 
            updated_at: new Date().toISOString() 
          }];

      saveWallets(updatedWallets);

      // Créer la transaction
      const newTransaction: Transaction = {
        id: `trans_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        user_id: userProfile.user_id,
        amount: walletAction.type === 'topup' ? amount : -amount,
        type: walletAction.type,
        created_at: new Date().toISOString(),
        description: walletAction.description || undefined
      };

      const updatedTransactions = [newTransaction, ...transactions];
      saveTransactions(updatedTransactions);

      // Ajouter un log admin
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: `Action portefeuille ${walletAction.type}`,
      //   details: {
      //     phone: walletAction.phone_number,
      //     amount,
      //     previous_balance: currentBalance,
      //     new_balance: newBalance,
      //     description: walletAction.description
      //   }
      // });

      toast({ 
        title: "Succès", 
        description: `${walletAction.type === 'topup' ? 'Crédit' : 'Débit'} de ${formatFCFA(amount)} effectué avec succès pour ${walletAction.phone_number}`
      });
      
      // Réinitialiser le formulaire
      setWalletAction({ phone_number: '', amount: '', type: 'topup', description: '' });
      setPhoneSearchValue('');
      setDialogOpen(false);
      
      // Rafraîchir les données
      onStatsUpdate();
      
    } catch (error) {
      console.error('Error processing wallet action:', error);
      toast({
        title: "Erreur",
        description: "Impossible de traiter l'action sur le portefeuille. Veuillez réessayer.",
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };

  const getUserPhone = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user?.phone_number || 'N/A';
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : '';
  };

  const getTransactionTypeText = (type: string) => {
    const typeMap: { [key: string]: string } = {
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

  const formatFCFA = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('XOF', 'FCFA');
  };

  const formatLocalDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Date invalide';
    }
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
                          onValueChange={(value: 'topup' | 'withdrawal') => setWalletAction(prev => ({ ...prev, type: value }))}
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
                      <TableHead>Utilisateur</TableHead>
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
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {getUserName(wallet.id) || wallet.id.slice(0, 8)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={wallet.balance > 0 ? "default" : "secondary"}>
                            {formatFCFA(wallet.balance)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {formatLocalDate(wallet.updated_at)}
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
                      <TableHead>Utilisateur</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Montant</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.slice(0, 20).map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell>
                          <span className="font-medium">{getUserPhone(transaction.user_id)}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {getUserName(transaction.user_id) || transaction.user_id.slice(0, 8)}
                          </span>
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
                          <span className="text-sm text-muted-foreground">
                            {transaction.description || '-'}
                          </span>
                        </TableCell>
                        <TableCell>
                          {formatLocalDate(transaction.created_at)}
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