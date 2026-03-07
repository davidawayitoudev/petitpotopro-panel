import React, { useState, useEffect } from 'react';
import { formatTogoLocalDateTime } from '@/lib/dateUtils';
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

// Types
interface Notification {
  id: string;
  user_id: string;
  message: string;
  type: 'system' | 'match' | 'wallet';
  match_id: string | null;
  created_at: string;
  is_read: boolean;
}

interface Match {
  id: string;
  home_team: string;
  away_team: string;
  start_time: string;
}

interface Bet {
  user_id: string;
  match_id: string;
}

interface UserProfile {
  user_id: string;
}

// Données mockées
const MOCK_MATCHES: Match[] = [
  {
    id: '1',
    home_team: 'Étoile Filante',
    away_team: 'ASKO',
    start_time: new Date().toISOString()
  },
  {
    id: '2',
    home_team: 'ASC Kara',
    away_team: 'Dynamic Togolais',
    start_time: new Date().toISOString()
  },
  {
    id: '3',
    home_team: 'Gomido',
    away_team: 'Unisport',
    start_time: new Date().toISOString()
  }
];

const MOCK_USER_PROFILES: UserProfile[] = [
  { user_id: 'user1' },
  { user_id: 'user2' },
  { user_id: 'user3' },
  { user_id: 'user4' },
  { user_id: 'user5' }
];

const MOCK_BETS: Bet[] = [
  { user_id: 'user1', match_id: '1' },
  { user_id: 'user2', match_id: '1' },
  { user_id: 'user3', match_id: '2' },
  { user_id: 'user4', match_id: '2' },
  { user_id: 'user5', match_id: '3' }
];

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    user_id: 'user1',
    message: 'Bienvenue sur la plateforme de paris !',
    type: 'system',
    match_id: null,
    created_at: new Date(Date.now() - 3600000).toISOString(),
    is_read: true
  },
  {
    id: '2',
    user_id: 'user2',
    message: 'Votre pari sur le match Étoile Filante vs ASKO a été confirmé',
    type: 'match',
    match_id: '1',
    created_at: new Date(Date.now() - 7200000).toISOString(),
    is_read: false
  },
  {
    id: '3',
    user_id: 'user3',
    message: 'Dépôt de 5000 FCFA effectué avec succès',
    type: 'wallet',
    match_id: null,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    is_read: false
  }
];

export const AdminNotifications: React.FC = () => {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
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
      
      // Simulation d'appels API avec setTimeout
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setNotifications(MOCK_NOTIFICATIONS);
      setMatches(MOCK_MATCHES);
      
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

      // Simulation de récupération des utilisateurs cibles
      let userIds: string[] = [];
      
      if (newNotification.match_id) {
        // Filtrer les paris pour le match sélectionné
        userIds = MOCK_BETS
          .filter(bet => bet.match_id === newNotification.match_id)
          .map(bet => bet.user_id);
      } else {
        // Tous les utilisateurs
        userIds = MOCK_USER_PROFILES.map(user => user.user_id);
      }

      // Supprimer les doublons
      userIds = [...new Set(userIds)];

      if (userIds.length === 0) {
        toast({
          title: "Attention",
          description: "Aucun utilisateur cible trouvé",
          variant: "destructive"
        });
        return;
      }

      // Simulation d'envoi de notifications
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Simulation de log admin
      console.log('Admin action logged:', {
        action_text: 'Envoyé une notification',
        details_json: { ...newNotification, user_count: userIds.length }
      });

      toast({ 
        title: "Succès", 
        description: `Notification envoyée à ${userIds.length} utilisateur(s)` 
      });
      
      // Ajouter une notification mockée à la liste
      const newMockNotification: Notification = {
        id: (notifications.length + 1).toString(),
        user_id: 'admin',
        message: newNotification.message.trim(),
        type: newNotification.type as 'system' | 'match' | 'wallet',
        match_id: newNotification.match_id || null,
        created_at: new Date().toISOString(),
        is_read: false
      };
      
      setNotifications([newMockNotification, ...notifications]);
      setNewNotification({ message: '', type: 'system', match_id: '' });
      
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

  const getMatchDisplay = (matchId: string | null) => {
    if (!matchId) return 'N/A';
    const match = matches.find(m => m.id === matchId);
    return match ? `${match.home_team} vs ${match.away_team}` : 'N/A';
  };

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-2">Chargement des notifications...</p>
      </div>
    );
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