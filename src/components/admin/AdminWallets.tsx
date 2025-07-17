import React, { useState, useEffect } from 'react';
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
import { Wallet, Plus, ArrowUpDown } from 'lucide-react';
import { formatFCFA } from '@/lib/fcfa';

interface AdminWalletsProps {
  onStatsUpdate: () => void;
}

export const AdminWallets: React.FC<AdminWalletsProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [wallets, setWallets] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [walletAction, setWalletAction] = useState({
    phone_number: '',
    amount: '',
    type: 'topup',
    description: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [walletsResult, transactionsResult, usersResult] = await Promise.all([
        supabase.from('wallets').select('*'),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('user_profiles').select('user_id, phone').order('created_at', { ascending: false })
      ]);

      if (walletsResult.error) throw walletsResult.error;
      if (transactionsResult.error) throw transactionsResult.error;
      if (usersResult.error) throw usersResult.error;

      setWallets(walletsResult.data || []);
      setTransactions(transactionsResult.data || []);
      setUsers(usersResult.data || []);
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
    try {
      if (!walletAction.phone_number || !walletAction.amount) {
        toast({
          title: "Erreur",
          description: "Veuillez remplir tous les champs obligatoires",
          variant: "destructive"
        });
        return;
      }

      // Find user by phone number
      const { data: userProfile, error: userError } = await supabase
        .from('user_profiles')
        .select('user_id')
        .eq('phone', walletAction.phone_number)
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
        .single();

      if (walletError) throw walletError;

      const amount = parseInt(walletAction.amount);
      const newBalance = walletAction.type === 'topup' 
        ? wallet.balance + amount 
        : Math.max(0, wallet.balance - amount); // Prevent negative balance

      // Update wallet balance
      const { error: updateError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('id', userProfile.user_id);

      if (updateError) throw updateError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: userProfile.user_id,
          amount: walletAction.type === 'topup' ? amount : -amount,
          type: walletAction.type
        }]);

      if (transactionError) throw transactionError;

      await supabase.rpc('log_admin_action', {
        action_text: `Traitement portefeuille ${walletAction.type}`,
        details_json: { ...walletAction, user_id: userProfile.user_id }
      });

      toast({ 
        title: "Succès", 
        description: `${walletAction.type === 'topup' ? 'Crédit' : 'Débit'} effectué avec succès` 
      });
      
      setWalletAction({ phone_number: '', amount: '', type: 'topup', description: '' });
      await loadData();
      onStatsUpdate();
    } catch (error) {
      console.error('Error processing wallet action:', error);
      toast({
        title: "Erreur",
        description: "Impossible de traiter l'action sur le portefeuille",
        variant: "destructive"
      });
    }
  };

  const getUserPhone = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user?.phone || 'N/A';
  };

  const getTransactionTypeText = (type: string) => {
    switch (type) {
      case 'topup': return 'Crédit';
      case 'bet': return 'Pari';
      case 'bet_win': return 'Gain';
      case 'withdrawal': return 'Retrait';
      default: return type;
    }
  };

  const getTransactionBadgeVariant = (type: string) => {
    switch (type) {
      case 'topup': 
      case 'bet_win': 
        return 'default';
      case 'bet': 
      case 'withdrawal': 
        return 'destructive';
      default: 
        return 'secondary';
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des portefeuilles...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Wallet Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Wallet className="h-5 w-5" />
              <span>Gestion des Portefeuilles</span>
            </div>
            <Dialog>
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
                    <Input
                      type="tel"
                      value={walletAction.phone_number}
                      onChange={(e) => setWalletAction(prev => ({ ...prev, phone_number: e.target.value }))}
                      placeholder="Entrer le numéro de téléphone"
                    />
                  </div>
                  <div>
                    <Label>Type d'action</Label>
                    <Select
                      value={walletAction.type}
                      onValueChange={(value) => setWalletAction(prev => ({ ...prev, type: value }))}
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
                      value={walletAction.amount}
                      onChange={(e) => setWalletAction(prev => ({ ...prev, amount: e.target.value }))}
                      placeholder="Montant en FCFA"
                    />
                  </div>
                  <div>
                    <Label>Description (optionnel)</Label>
                    <Input
                      value={walletAction.description}
                      onChange={(e) => setWalletAction(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Description de l'action"
                    />
                  </div>
                  <Button onClick={processWalletAction} className="w-full">
                    Exécuter l'Action
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardTitle>
        </CardHeader>
        <CardContent>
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
                      <span>{getUserPhone(wallet.id)}</span>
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
                    {new Date(wallet.updated_at).toLocaleDateString('fr-FR')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <ArrowUpDown className="h-5 w-5" />
            <span>Historique des Transactions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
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
                      <span>{getUserPhone(transaction.user_id)}</span>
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
                    <span className={transaction.amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                      {transaction.amount >= 0 ? '+' : ''}{formatFCFA(Math.abs(transaction.amount))}
                    </span>
                  </TableCell>
                  <TableCell>
                    {new Date(transaction.created_at).toLocaleString('fr-FR')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};