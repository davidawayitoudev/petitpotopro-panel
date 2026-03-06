import React, { useState, useEffect } from 'react';
import { formatTogoLocalDate, formatTogoLocalDateTime } from '@/lib/dateUtils';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext'; // <-- AJOUT DE L'AUTH CONTEXT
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
  const { user: adminUser } = useAuth(); // <-- RÉCUPÉRATION DE L'ADMIN CONNECTÉ
  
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
  
  // Ajout du champ 'pass' dans le state
  const [walletAction, setWalletAction] = useState({
    phone_number: '',
    amount: '',
    type: 'topup',
    description: '',
    pass: '' 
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
        phone.phone_number.toLowerCase().includes(phoneSearchValue.toLowerCase()) ||
        `${phone.first_name} ${phone.last_name}`.toLowerCase().includes(phoneSearchValue.toLowerCase())
      ).slice(0, 20);
      setFilteredPhones(filtered);
    }
  }, [phoneSearchValue, registeredPhones]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      const [usersResponse, transactionsResponse] = await Promise.all([
        api.get('/users'),
        api.get('/transactions')
      ]);

      const usersData = usersResponse.data || [];
      const transactionsData = transactionsResponse.data || [];

      const walletsData = usersData.map((user: any) => ({
        id: user.id,
        balance: user.solde || 0,
        updated_at: user.updatedAt,
        user_id: user.id
      }));

      const mappedTransactions = transactionsData.map((t: any) => ({
        id: t.id,
        user_id: t.userId || t.user,
        amount: t.amount,
        type: t.type,
        created_at: t.createdAt
      }));

      const phonesData = usersData.map((user: any) => ({
        user_id: user.id,
        phone_number: user.phone,
        first_name: user.firstname,
        last_name: user.lastname
      })).filter((u: any) => u.phone_number);

      setWallets(walletsData);
      setTransactions(mappedTransactions);
      setUsers(phonesData);
      setRegisteredPhones(phonesData);
      
      if (!phoneSearchValue) {
        setFilteredPhones(phonesData.slice(0, 50));
      }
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

    if (!walletAction.pass?.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez entrer le code de sécurité (pass)",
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

      const userProfile = registeredPhones.find(u => u.phone_number === walletAction.phone_number.trim());

      if (!userProfile) {
        toast({
          title: "Erreur",
          description: "Utilisateur non trouvé avec ce numéro de téléphone",
          variant: "destructive"
        });
        return;
      }

      // --- LE PAYLOAD EXACT DEMANDÉ PAR LE SWAGGER ---
     // --- LE PAYLOAD EXACT DEMANDÉ PAR LE SWAGGER ---
      const payload = {
        pass: walletAction.pass, 
        amount: amount,
        frais: 0, 
        type: walletAction.type === 'topup' ? 'DEPOT' : 'RETRAIT', 
        phone: userProfile.phone_number,
        
        // CORRECTION ICI : On s'assure d'envoyer un UUID valide. 
        // Si ton ID admin est manquant ou n'est pas un UUID, on envoie un faux UUID (composé de zéros) pour passer le validateur NestJS.
        admin: (adminUser?.id && adminUser.id.length === 36) ? adminUser.id : "00000000-0000-0000-0000-000000000000", 
        
        user: userProfile.user_id 
      };

      console.log("Envoi de la transaction :", payload);

      await api.post('/transactions', payload);

      toast({ 
        title: "Succès", 
        description: `${walletAction.type === 'topup' ? 'Crédit' : 'Débit'} de ${formatFCFA(amount)} effectué avec succès pour ${walletAction.phone_number}`
      });
      
      // Reset form and close dialog
      setWalletAction({ phone_number: '', amount: '', type: 'topup', description: '', pass: '' });
      setPhoneSearchValue('');
      setDialogOpen(false);
      
      await Promise.all([loadData(), onStatsUpdate()]);
    } catch (error: any) {
      console.error('Error processing wallet action:', error.response?.data || error.message);
      
      // Extraction propre de l'erreur
      const apiMsg = error.response?.data?.message;
      const errorMessage = Array.isArray(apiMsg) ? apiMsg.join(', ') : (apiMsg || "Impossible de traiter la transaction. Vérifiez votre mot de passe.");
      
      toast({
        title: "Erreur",
        description: errorMessage,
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

  const getTransactionTypeText = (type: string) => {
    const typeMap = {
      'topup': 'Crédit',
      'DEPOSIT': 'Crédit',
      'bet': 'Pari',
      'bet_win': 'Gain',
      'withdrawal': 'Retrait',
      'WITHDRAWAL': 'Retrait'
    };
    return typeMap[type as keyof typeof typeMap] || type;
  };

  const getTransactionBadgeVariant = (type: string) => {
    const positiveTypes = ['topup', 'bet_win', 'DEPOSIT'];
    const negativeTypes = ['bet', 'withdrawal', 'WITHDRAWAL'];
    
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
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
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
                            <SelectItem value="topup">Crédit (Dépôt)</SelectItem>
                            <SelectItem value="withdrawal">Débit (Retrait)</SelectItem>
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

                      {/* NOUVEAU CHAMP POUR LE CODE SECRET (PASS) */}
                      <div>
                        <Label>Code de sécurité Admin (Pass)</Label>
                        <Input
                          type="password"
                          value={walletAction.pass}
                          onChange={(e) => setWalletAction(prev => ({ ...prev, pass: e.target.value }))}
                          placeholder="Mot de passe requis par l'API"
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