import React, { useState, useEffect } from 'react';
import { formatTogoDate } from '@/lib/dateUtils';
import { api } from '@/lib/api';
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
import { Search, Shield, User, Lock, Unlock, RotateCcw, Users, UserCheck, UserX, Calendar, Activity, Mail, Trash2, UserPlus, RefreshCw, AlertTriangle } from 'lucide-react';

interface AdminUsersProps {
  onStatsUpdate: () => void;
}

export const AdminUsers: React.FC<AdminUsersProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState<any>({
    total_users: 0,
    active_users: 0,
    locked_users: 0,
    admin_users: 0
  });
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
      
      // Get all users from API
      const result = await api.get('/users');

      if (result.status !== 200) throw new Error('Failed to fetch users');

      setUsers(result.data || []);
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
      const result = await api.get('/users');
      if (result.status === 200) {
        const usersList = result.data || [];
        setStats({
          total_users: usersList.length,
          active_users: usersList.filter((u: any) => !u.locked).length,
          locked_users: usersList.filter((u: any) => u.locked).length,
          admin_users: usersList.filter((u: any) => u.is_admin).length
        });
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const toggleUserAdmin = async (userId: string, currentStatus: boolean) => {
    try {
      // Update user admin status
      const result = await api.patch('/users', {
        id: userId,
        is_admin: !currentStatus
      });
      
      if (result.status !== 200) throw new Error('Failed to update user');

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
      const result = await api.patch('/users/state/' + userId, {
        locked: isLocked,
        reason: reason
      });
      
      if (result.status !== 200) throw new Error('Failed to update user lock status');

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
      // Send password reset using API
      const result = await api.post('/auth/reset-password', {
        email: email
      });
      
      if (result.status !== 200) throw new Error('Failed to reset password');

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
      const result = await api.delete('/users/' + userId);
      
      if (result.status !== 200) throw new Error('Failed to delete user');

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
      const result = await api.post('/users/create-profile', {
        user_id: userId
      });

      if (result.status !== 201) throw new Error('Failed to create profile');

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
      const result = await api.post('/users/create-missing-profiles', {});

      if (result.status !== 200) throw new Error('Failed to create profiles');
      
      toast({
        title: "Succès",
        description: result.data?.message || "Profils créés avec succès",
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

  try {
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
              {filteredUsers.filter(user => user && (user.email || user.auth_user_id)).map((user) => {
                return (
                  <TableRow key={user.auth_user_id || user.email} className={user.is_locked ? 'bg-red-50 dark:bg-red-950/20' : (!user.profile_id ? 'bg-orange-50 dark:bg-orange-950/10' : '')}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.email || 'Utilisateur sans nom'}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {user.email}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ID: {user.auth_user_id ? user.auth_user_id.slice(0, 8) : 'N/A'}...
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
                            Dernière connexion: {formatTogoDate(user.last_login_at)}
                          </span>
                        )}
                        {user.last_sign_in_at && (
                          <span className="text-xs text-muted-foreground">
                            Dernière auth: {formatTogoDate(user.last_sign_in_at)}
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
                        <span className="text-sm">{user.created_at ? formatTogoDate(user.created_at) : 'N/A'}</span>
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
                                  onClick={() => user.auth_user_id && createProfileForUser(user.auth_user_id, user.email)}
                                  disabled={creatingProfile || !user.auth_user_id}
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
                            onCheckedChange={() => user.auth_user_id && toggleUserAdmin(user.auth_user_id, user.is_admin)}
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
                                onClick={() => user.auth_user_id && toggleUserLock(user.auth_user_id, false)}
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
                                    onClick={() => user.auth_user_id && toggleUserLock(user.auth_user_id, true, lockReason)}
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
                                onClick={() => user.auth_user_id && deleteUser(user.auth_user_id, user.email)}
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
  } catch (error) {
    console.error('Erreur dans AdminUsers:', error);
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-2">
                Erreur de chargement
              </h3>
              <p className="text-muted-foreground mb-4">
                Une erreur s'est produite lors du chargement de la page des utilisateurs.
              </p>
              <Button onClick={() => window.location.reload()}>
                Recharger la page
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
};
