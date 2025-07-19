import React, { useState, useEffect } from 'react';
import { formatTogoLocalDateTime } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Bell, Plus, Send } from 'lucide-react';

export const AdminNotifications: React.FC = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNotification, setNewNotification] = useState({
    message: '',
    type: 'system',
    match_id: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [notificationsResult, matchesResult] = await Promise.all([
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('matches').select('id, home_team, away_team').order('start_time', { ascending: false })
      ]);

      if (notificationsResult.error) throw notificationsResult.error;
      if (matchesResult.error) throw matchesResult.error;

      setNotifications(notificationsResult.data || []);
      setMatches(matchesResult.data || []);
    } catch (error) {
      console.error('Error loading notifications data:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les données des notifications",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const sendNotification = async () => {
    try {
      if (!newNotification.message.trim()) {
        toast({
          title: "Erreur",
          description: "Le message est requis",
          variant: "destructive"
        });
        return;
      }

      // Get target users
      let userIds: string[] = [];
      if (newNotification.match_id) {
        // Get users who bet on this match
        const { data: betsData, error: betsError } = await supabase
          .from('bets')
          .select('user_id')
          .eq('match_id', newNotification.match_id);
        
        if (betsError) throw betsError;
        userIds = [...new Set(betsData.map(bet => bet.user_id))];
      } else {
        // Send to all users
        const { data: usersData, error: usersError } = await supabase
          .from('user_profiles')
          .select('user_id');
        
        if (usersError) throw usersError;
        userIds = usersData.map(user => user.user_id);
      }

      if (userIds.length === 0) {
        toast({
          title: "Attention",
          description: "Aucun utilisateur cible trouvé",
          variant: "destructive"
        });
        return;
      }

      // Create notifications for all target users
      const notifications = userIds.map(userId => ({
        user_id: userId,
        message: newNotification.message.trim(),
        type: newNotification.type,
        match_id: newNotification.match_id || null
      }));

      const { error } = await supabase.from('notifications').insert(notifications);
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Envoyé une notification',
        details_json: { ...newNotification, user_count: userIds.length }
      });

      toast({ 
        title: "Succès", 
        description: `Notification envoyée à ${userIds.length} utilisateur(s)` 
      });
      
      setNewNotification({ message: '', type: 'system', match_id: '' });
      await loadData();
    } catch (error) {
      console.error('Error sending notification:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer la notification",
        variant: "destructive"
      });
    }
  };

  const getNotificationTypeBadgeVariant = (type: string) => {
    switch (type) {
      case 'match': return 'default';
      case 'wallet': return 'secondary';
      case 'system': return 'outline';
      default: return 'outline';
    }
  };

  const getNotificationTypeText = (type: string) => {
    switch (type) {
      case 'match': return 'Match';
      case 'wallet': return 'Portefeuille';
      case 'system': return 'Système';
      default: return type;
    }
  };

  const getMatchDisplay = (matchId: string) => {
    if (!matchId) return 'N/A';
    const match = matches.find(m => m.id === matchId);
    return match ? `${match.home_team} vs ${match.away_team}` : 'N/A';
  };

  if (loading) {
    return <div className="p-6 text-center">Chargement des notifications...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bell className="h-5 w-5" />
              <span>Gestion des Notifications</span>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nouvelle Notification
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Créer une Notification</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Type de notification</Label>
                    <Select
                      value={newNotification.type}
                      onValueChange={(value) => setNewNotification(prev => ({ ...prev, type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="system">Système</SelectItem>
                        <SelectItem value="match">Match</SelectItem>
                        <SelectItem value="wallet">Portefeuille</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label>Match (optionnel)</Label>
                    <Select
                      value={newNotification.match_id}
                      onValueChange={(value) => setNewNotification(prev => ({ ...prev, match_id: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner un match (optionnel)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Tous les utilisateurs</SelectItem>
                        {matches.map(match => (
                          <SelectItem key={match.id} value={match.id}>
                            {match.home_team} vs {match.away_team}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground mt-1">
                      Si un match est sélectionné, seuls les utilisateurs ayant parié sur ce match recevront la notification
                    </p>
                  </div>
                  
                  <div>
                    <Label>Message</Label>
                    <Textarea
                      value={newNotification.message}
                      onChange={(e) => setNewNotification(prev => ({ ...prev, message: e.target.value }))}
                      placeholder="Votre message..."
                      rows={4}
                    />
                  </div>
                  
                  <Button onClick={sendNotification} className="w-full">
                    <Send className="h-4 w-4 mr-2" />
                    Envoyer la Notification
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
                <TableHead>Message</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Match</TableHead>
                <TableHead>Date d'envoi</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notifications.map((notification) => (
                <TableRow key={notification.id}>
                  <TableCell>
                    <div className="max-w-xs">
                      <p className="truncate" title={notification.message}>
                        {notification.message}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getNotificationTypeBadgeVariant(notification.type)}>
                      {getNotificationTypeText(notification.type)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {getMatchDisplay(notification.match_id)}
                    </span>
                  </TableCell>
                  <TableCell>
                    {formatTogoLocalDateTime(notification.created_at)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={notification.is_read ? "secondary" : "default"}>
                      {notification.is_read ? 'Lue' : 'Non lue'}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {notifications.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              Aucune notification envoyée
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};