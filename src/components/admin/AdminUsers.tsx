import React, { useState, useEffect } from 'react';
import { formatTogoLocalDate } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Shield, User } from 'lucide-react';

interface AdminUsersProps {
  onStatsUpdate: () => void;
}

export const AdminUsers: React.FC<AdminUsersProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      // Get users from auth.users (via profiles table which has user_id reference)
      const { data: profilesData, error: profilesError } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Get additional user data from profiles table
      const { data: additionalProfiles, error: additionalError } = await supabase
        .from('profiles')
        .select('*');

      if (additionalError) throw additionalError;

      setUsers(profilesData || []);
      setProfiles(additionalProfiles || []);
    } catch (error) {
      console.error('Error loading users:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les utilisateurs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleUserAdmin = async (userId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_admin: !currentStatus })
        .eq('user_id', userId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: !currentStatus ? 'Promu utilisateur admin' : 'Rétrogradé utilisateur admin',
        details_json: { user_id: userId }
      });

      toast({ 
        title: "Succès", 
        description: `Utilisateur ${!currentStatus ? 'promu admin' : 'rétrogradé'}` 
      });
      
      await loadUsers();
      onStatsUpdate();
    } catch (error) {
      console.error('Error updating user admin status:', error);
      toast({
        title: "Erreur",
        description: "Impossible de mettre à jour le statut admin",
        variant: "destructive"
      });
    }
  };

  const getUserProfile = (userId: string) => {
    return profiles.find(p => p.user_id === userId);
  };

  const filteredUsers = users.filter(user => {
    const profile = getUserProfile(user.user_id);
    const searchLower = searchTerm.toLowerCase();
    return (
      (profile?.first_name?.toLowerCase().includes(searchLower)) ||
      (profile?.last_name?.toLowerCase().includes(searchLower)) ||
      (user.phone?.toLowerCase().includes(searchLower))
    );
  });

  if (loading) {
    return <div className="p-6 text-center">Chargement des utilisateurs...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>Gestion des Utilisateurs</span>
            </div>
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4" />
              <Input
                placeholder="Rechercher par nom..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64"
              />
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Date d'inscription</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => {
                const profile = getUserProfile(user.user_id);
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {profile ? `${profile.first_name} ${profile.last_name}` : 'N/A'}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          ID: {user.user_id.slice(0, 8)}...
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{user.phone || profile?.phone_number || 'N/A'}</TableCell>
                    <TableCell>
                      {formatTogoLocalDate(user.created_at)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Badge variant={user.is_admin ? "default" : "secondary"}>
                          {user.is_admin ? (
                            <Shield className="h-3 w-3 mr-1" />
                          ) : null}
                          {user.is_admin ? 'Admin' : 'Utilisateur'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm">Admin:</span>
                        <Switch
                          checked={user.is_admin || false}
                          onCheckedChange={() => toggleUserAdmin(user.user_id, user.is_admin)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          
          {filteredUsers.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? 'Aucun utilisateur trouvé' : 'Aucun utilisateur'}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};