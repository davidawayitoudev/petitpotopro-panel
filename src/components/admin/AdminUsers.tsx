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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Search, Shield, User, Lock, Unlock, RotateCcw, Users, UserCheck, UserX, Calendar, Activity, Mail, Trash2, UserPlus, RefreshCw } from 'lucide-react';

interface AdminUsersProps {
  onStatsUpdate: () => void;
}

export const AdminUsers: React.FC<AdminUsersProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState<any>({});
  const [lockReason, setLockReason] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [fixingAllProfiles, setFixingAllProfiles] = useState(false);

  useEffect(() => {
    loadUsers();
    loadStats();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      // Get all users including those without profiles using the new function
      const { data: allUsers, error } = await supabase.rpc('get_all_users_with_profiles');

      if (error) throw error;

      setUsers(allUsers || []);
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

  const loadStats = async () => {
    try {
      const { data, error } = await supabase.rpc('get_user_statistics');
      if (error) throw error;
      setStats(data || {});
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const toggleUserAdmin = async (userId: string, currentStatus: boolean) => {
    try {
      // Check if user_profiles record exists
      const { data: existingProfile } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (existingProfile) {
        // Update existing profile
        const { error } = await supabase
          .from('user_profiles')
          .update({ is_admin: !currentStatus })
          .eq('user_id', userId);
        
        if (error) throw error;
      } else {
        // Create new profile with all required fields
        const { error } = await supabase
          .from('user_profiles')
          .insert({ 
            user_id: userId, 
            is_admin: !currentStatus,
            is_locked: false,
            failed_login_attempts: 0
          });
        
        if (error) throw error;
      }

      await supabase.rpc('log_admin_action', {
        action_text: !currentStatus ? 'Promu utilisateur admin' : 'Rétrogradé utilisateur admin',
        details_json: { user_id: userId }
      });

      toast({ 
        title: "Succès", 
        description: `Utilisateur ${!currentStatus ? 'promu admin' : 'rétrogradé'}` 
      });
      
      await loadUsers();
      await loadStats();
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

  const toggleUserLock = async (userId: string, isLocked: boolean, reason: string = '') => {
    try {
      const { error } = await supabase.rpc('toggle_user_lock', {
        p_user_id: userId,
        p_is_locked: isLocked,
        p_reason: reason
      });
      
      if (error) throw error;

      toast({ 
        title: "Succès", 
        description: `Compte ${isLocked ? 'verrouillé' : 'déverrouillé'} avec succès` 
      });
      
      setLockReason('');
      setSelectedUser(null);
      await loadUsers();
      await loadStats();
      onStatsUpdate();
    } catch (error) {
      console.error('Error toggling user lock:', error);
      toast({
        title: "Erreur",
        description: "Impossible de modifier le statut du compte",
        variant: "destructive"
      });
    }
  };

  const resetUserPassword = async (email: string) => {
    try {
      // Send password reset email using Supabase
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`
      });
      
      if (error) throw error;

      // Log the action in database
      await supabase.rpc('admin_reset_user_password', {
        p_email: email
      });

      toast({ 
        title: "Succès", 
        description: "Email de réinitialisation envoyé avec succès" 
      });
      
      setResetEmail('');
    } catch (error) {
      console.error('Error resetting password:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'envoyer l'email de réinitialisation",
        variant: "destructive"
      });
    }
  };

  const deleteUser = async (userId: string, userEmail: string) => {
    try {
      const { data, error } = await supabase.rpc('admin_delete_user', {
        p_user_id: userId
      });
      
      if (error) throw error;
      
      if (data && typeof data === 'object' && 'error' in data) {
        throw new Error(data.error as string);
      }

      toast({ 
        title: "Succès", 
        description: "Utilisateur supprimé définitivement" 
      });
      
      await loadUsers();
      await loadStats();
      onStatsUpdate();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({
        title: "Erreur",
        description: "Impossible de supprimer l'utilisateur",
        variant: "destructive"
      });
    }
  };


  const createProfileForUser = async (userId: string, userEmail: string) => {
    try {
      setCreatingProfile(true);
      const { data, error } = await supabase.rpc('create_profile_for_user', {
        p_user_id: userId
      });

      if (error) throw error;
      
      if (data && typeof data === 'object' && 'error' in data) {
        throw new Error(data.error as string);
      }

      toast({
        title: "Succès",
        description: `Profil créé pour ${userEmail}`,
      });

      await loadUsers();
      await loadStats();
      onStatsUpdate();
    } catch (error) {
      console.error('Error creating profile:', error);
      toast({
        title: "Erreur",
        description: "Impossible de créer le profil",
        variant: "destructive"
      });
    } finally {
      setCreatingProfile(false);
    }
  };

  const createAllMissingProfiles = async () => {
    try {
      setFixingAllProfiles(true);
      const { data, error } = await supabase.rpc('create_missing_profiles');

      if (error) throw error;
      
      if (data && typeof data === 'object' && 'error' in data) {
        throw new Error(data.error as string);
      }

      toast({
        title: "Succès",
        description: typeof data === 'object' && data && 'message' in data ? String(data.message) : "Profils créés avec succès",
      });

      await loadUsers();
      await loadStats();
      onStatsUpdate();
    } catch (error) {
      console.error('Error creating missing profiles:', error);
      toast({
        title: "Erreur",
        description: "Impossible de créer les profils manquants",
        variant: "destructive"
      });
    } finally {
      setFixingAllProfiles(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    return (
      (user.first_name?.toLowerCase().includes(searchLower)) ||
      (user.last_name?.toLowerCase().includes(searchLower)) ||
      (user.phone?.toLowerCase().includes(searchLower)) ||
      (user.email?.toLowerCase().includes(searchLower))
    );
  });

  if (loading) {
    return <div className="p-6 text-center">Chargement des utilisateurs...</div>;
  }

  const incompleteProfilesCount = users.filter(user => !user.profile_id).length;

  return (
    <div className="space-y-6">
      {/* Statistiques des utilisateurs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Utilisateurs</p>
                <p className="text-2xl font-bold">{stats.total_users || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Comptes Actifs</p>
                <p className="text-2xl font-bold">{stats.active_users || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserX className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground">Comptes Verrouillés</p>
                <p className="text-2xl font-bold">{stats.locked_users || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Administrateurs</p>
                <p className="text-2xl font-bold">{stats.admin_users || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerte pour les profils incomplets */}
      {incompleteProfilesCount > 0 && (
        <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UserPlus className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="font-medium text-orange-800 dark:text-orange-200">
                    {incompleteProfilesCount} utilisateur(s) avec des profils incomplets
                  </p>
                  <p className="text-sm text-orange-600 dark:text-orange-300">
                    Ces utilisateurs n'ont pas de profil complet dans la base de données.
                  </p>
                </div>
              </div>
              <Button 
                onClick={createAllMissingProfiles}
                disabled={fixingAllProfiles}
                variant="outline"
                className="border-orange-300 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:text-orange-300"
              >
                {fixingAllProfiles ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Création...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Créer tous les profils
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Section principale */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>Gestion des Utilisateurs</span>
            </div>
            <div className="flex items-center space-x-4">
              {/* Réinitialisation de mot de passe */}
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Réinitialiser MDP
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Réinitialiser le mot de passe</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="reset-email">Email de l'utilisateur</Label>
                      <Input
                        id="reset-email"
                        type="email"
                        placeholder="email@exemple.com"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                      />
                    </div>
                    <Button 
                      onClick={() => resetUserPassword(resetEmail)}
                      disabled={!resetEmail}
                      className="w-full"
                    >
                      <Mail className="h-4 w-4 mr-2" />
                      Envoyer email de réinitialisation
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Recherche */}
              <div className="flex items-center space-x-2">
                <Search className="h-4 w-4" />
                <Input
                  placeholder="Rechercher par nom..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-64"
                />
              </div>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Date d'inscription</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => {
                return (
                  <TableRow key={user.auth_user_id} className={user.is_locked ? 'bg-red-50 dark:bg-red-950/20' : (!user.profile_id ? 'bg-orange-50 dark:bg-orange-950/10' : '')}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.email || 'Utilisateur sans nom'}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {user.email}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ID: {user.auth_user_id.slice(0, 8)}...
                        </span>
                        {!user.profile_id && (
                          <Badge variant="outline" className="w-fit mt-1 border-orange-300 text-orange-700 bg-orange-50">
                            <UserPlus className="h-3 w-3 mr-1" />
                            Profil incomplet
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm">{user.phone || user.phone_number || 'N/A'}</span>
                        {user.last_login_at && (
                          <span className="text-xs text-muted-foreground">
                            Dernière connexion: {formatTogoLocalDate(user.last_login_at)}
                          </span>
                        )}
                        {user.last_sign_in_at && (
                          <span className="text-xs text-muted-foreground">
                            Dernière auth: {formatTogoLocalDate(user.last_sign_in_at)}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col space-y-1">
                        <Badge variant={user.is_locked ? "destructive" : "default"}>
                          {user.is_locked ? (
                            <>
                              <Lock className="h-3 w-3 mr-1" />
                              Verrouillé
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3 mr-1" />
                              Actif
                            </>
                          )}
                        </Badge>
                        {user.is_locked && user.lock_reason && (
                          <span className="text-xs text-red-600 dark:text-red-400">
                            {user.lock_reason}
                          </span>
                        )}
                        {user.failed_login_attempts > 0 && (
                          <span className="text-xs text-orange-600 dark:text-orange-400">
                            {user.failed_login_attempts} tentative(s) échouée(s)
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm">{formatTogoLocalDate(user.created_at)}</span>
                      </div>
                      {user.confirmed_at ? (
                        <span className="text-xs text-green-600 dark:text-green-400">✓ Confirmé</span>
                      ) : (
                        <span className="text-xs text-orange-600 dark:text-orange-400">En attente de confirmation</span>
                      )}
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
                        {/* Créer profil si manquant */}
                        {!user.profile_id && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="border-orange-300 text-orange-700 hover:bg-orange-100">
                                <UserPlus className="h-3 w-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Créer un profil</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Créer un profil pour cet utilisateur avec les données disponibles ?
                                  <br /><br />
                                  <strong>Utilisateur : {user.email}</strong>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => createProfileForUser(user.auth_user_id, user.email)}
                                  disabled={creatingProfile}
                                  className="bg-orange-600 hover:bg-orange-700"
                                >
                                  {creatingProfile ? 'Création...' : 'Créer le profil'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}

                        {/* Toggle Admin */}
                        <div className="flex items-center space-x-1">
                          <span className="text-xs">Admin:</span>
                          <Switch
                            checked={user.is_admin || false}
                            onCheckedChange={() => toggleUserAdmin(user.auth_user_id, user.is_admin)}
                            disabled={user.is_locked}
                          />
                        </div>

                        {/* Verrouiller/Déverrouiller le compte */}
                        {user.is_locked ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Unlock className="h-3 w-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Déverrouiller le compte</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Êtes-vous sûr de vouloir déverrouiller ce compte utilisateur ?
                                  L'utilisateur pourra à nouveau se connecter.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => toggleUserLock(user.auth_user_id, false)}
                              >
                                  Déverrouiller
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" onClick={() => setSelectedUser(user)}>
                                <Lock className="h-3 w-3" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Verrouiller le compte</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <p className="text-sm text-muted-foreground">
                                  Verrouiller le compte de: {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.email}
                                </p>
                                <div>
                                  <Label htmlFor="lock-reason">Raison du verrouillage</Label>
                                  <Textarea
                                    id="lock-reason"
                                    placeholder="Entrez la raison du verrouillage du compte..."
                                    value={lockReason}
                                    onChange={(e) => setLockReason(e.target.value)}
                                  />
                                </div>
                                <div className="flex space-x-2">
                                  <Button 
                                    variant="destructive"
                                    onClick={() => toggleUserLock(user.auth_user_id, true, lockReason)}
                                    className="flex-1"
                                  >
                                    <Lock className="h-4 w-4 mr-2" />
                                    Verrouiller
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    onClick={() => {
                                      setSelectedUser(null);
                                      setLockReason('');
                                    }}
                                    className="flex-1"
                                  >
                                    Annuler
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}

                        {/* Bouton de suppression */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Supprimer l'utilisateur</AlertDialogTitle>
                              <AlertDialogDescription>
                                Êtes-vous sûr de vouloir supprimer définitivement cet utilisateur ?
                                Cette action supprimera toutes ses données (compte, paris, transactions, etc.)
                                et ne peut pas être annulée.
                                <br /><br />
                                <strong>Utilisateur : {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.email}</strong>
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteUser(user.auth_user_id, user.email)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Supprimer définitivement
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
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
