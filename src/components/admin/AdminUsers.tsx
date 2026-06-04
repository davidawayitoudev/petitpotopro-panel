import React, { useState, useEffect } from 'react';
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
import { LoadingData } from '@/components/ui/LoadingData';
// import { addAdminLog } from './AdminLogs';

interface AdminUsersProps {
  onStatsUpdate: () => void;
}

// Types
interface UserProfile {
  id: string;
  auth_user_id: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  email: string;
  is_admin: boolean;
  is_locked: boolean;
  lock_reason?: string;
  failed_login_attempts: number;
  created_at: string;
  last_login_at?: string;
  confirmed_at?: string;
  profile_id?: string;
}

// Clé pour le stockage local
const USERS_STORAGE_KEY = 'app_users';

// Données par défaut pour les utilisateurs
const DEFAULT_USERS: UserProfile[] = [
  {
    id: 'profile1',
    auth_user_id: 'user1',
    first_name: 'Jean',
    last_name: 'Dupont',
    phone: '+228 90 00 00 01',
    email: 'jean.dupont@email.com',
    is_admin: true,
    is_locked: false,
    failed_login_attempts: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(), // 30 jours
    last_login_at: new Date().toISOString(),
    confirmed_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 29).toISOString(),
    profile_id: 'profile1'
  },
  {
    id: 'profile2',
    auth_user_id: 'user2',
    first_name: 'Marie',
    last_name: 'Koné',
    phone: '+228 90 00 00 02',
    email: 'marie.kone@email.com',
    is_admin: false,
    is_locked: false,
    failed_login_attempts: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 15).toISOString(), // 15 jours
    last_login_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    confirmed_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
    profile_id: 'profile2'
  },
  {
    id: 'profile3',
    auth_user_id: 'user3',
    first_name: 'Koffi',
    last_name: 'Amouzou',
    phone: '+228 90 00 00 03',
    email: 'koffi.amouzou@email.com',
    is_admin: false,
    is_locked: true,
    lock_reason: 'Tentatives de connexion suspectes',
    failed_login_attempts: 5,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 45).toISOString(), // 45 jours
    last_login_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
    confirmed_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 44).toISOString(),
    profile_id: 'profile3'
  },
  {
    id: 'profile4',
    auth_user_id: 'user4',
    first_name: 'Aïcha',
    last_name: 'Diallo',
    phone: '+228 90 00 00 04',
    email: 'aicha.diallo@email.com',
    is_admin: true,
    is_locked: false,
    failed_login_attempts: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(), // 10 jours
    last_login_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
    confirmed_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 9).toISOString(),
    profile_id: 'profile4'
  },
  {
    id: 'profile5',
    auth_user_id: 'user5',
    first_name: 'Emmanuel',
    last_name: 'Soglo',
    email: 'emmanuel.soglo@email.com',
    is_admin: false,
    is_locked: false,
    failed_login_attempts: 2,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), // 5 jours
    last_login_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
    // Non confirmé
    profile_id: 'profile5'
  }
];

export const AdminUsers: React.FC<AdminUsersProps> = ({ onStatsUpdate }) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    total_users: 0,
    active_users: 0,
    locked_users: 0,
    admin_users: 0,
    unconfirmed_users: 0
  });
  const [lockReason, setLockReason] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [fixingAllProfiles, setFixingAllProfiles] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  // Fonction pour récupérer les utilisateurs depuis le localStorage
  const getStoredUsers = (): UserProfile[] => {
    try {
      const stored = localStorage.getItem(USERS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
      return DEFAULT_USERS;
    } catch (error) {
      console.error('Error reading users:', error);
      return DEFAULT_USERS;
    }
  };

  // Fonction pour sauvegarder les utilisateurs
  const saveUsers = (updatedUsers: UserProfile[]) => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updatedUsers));
      setUsers(updatedUsers);
      calculateStats(updatedUsers);
    } catch (error) {
      console.error('Error saving users:', error);
      throw error;
    }
  };

  const calculateStats = (usersList: UserProfile[]) => {
    const stats = {
      total_users: usersList.length,
      active_users: usersList.filter(u => !u.is_locked).length,
      locked_users: usersList.filter(u => u.is_locked).length,
      admin_users: usersList.filter(u => u.is_admin).length,
      unconfirmed_users: usersList.filter(u => !u.confirmed_at).length
    };
    setStats(stats);
  };

  const loadUsers = () => {
    try {
      setLoading(true);
      
      // Simuler un délai de chargement
      setTimeout(() => {
        const storedUsers = getStoredUsers();
        setUsers(storedUsers);
        calculateStats(storedUsers);
        setLoading(false);
      }, 500);
      
    } catch (error) {
      console.error('Error loading users:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les utilisateurs",
        variant: "destructive"
      });
      setLoading(false);
    }
  };

  const toggleUserAdmin = async (userId: string, currentStatus: boolean) => {
    try {
      const updatedUsers = users.map(user => 
        user.auth_user_id === userId 
          ? { ...user, is_admin: !currentStatus }
          : user
      );

      saveUsers(updatedUsers);

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: !currentStatus ? 'Promu utilisateur admin' : 'Rétrogradé utilisateur admin',
      //   details: { user_id: userId }
      // });

      toast({ 
        title: "Succès", 
        description: `Utilisateur ${!currentStatus ? 'promu admin' : 'rétrogradé'}` 
      });
      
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
      const updatedUsers = users.map(user => 
        user.auth_user_id === userId 
          ? { ...user, is_locked: isLocked, lock_reason: reason }
          : user
      );

      saveUsers(updatedUsers);

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: isLocked ? 'Verrouillage compte' : 'Déverrouillage compte',
      //   details: { user_id: userId, reason }
      // });

      toast({ 
        title: "Succès", 
        description: `Compte ${isLocked ? 'verrouillé' : 'déverrouillé'} avec succès` 
      });
      
      setLockReason('');
      setSelectedUser(null);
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
      // Simuler l'envoi d'un email de réinitialisation
      console.log(`[SIMULATION] Email de réinitialisation envoyé à ${email}`);
      
      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Réinitialisation mot de passe',
      //   details: { email }
      // });

      toast({ 
        title: "Succès", 
        description: "Email de réinitialisation envoyé avec succès (simulation)" 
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
      const updatedUsers = users.filter(user => user.auth_user_id !== userId);
      saveUsers(updatedUsers);

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Suppression utilisateur',
      //   details: { user_id: userId, email: userEmail }
      // });

      toast({ 
        title: "Succès", 
        description: "Utilisateur supprimé définitivement" 
      });
      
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
      
      // Simuler un délai
      await new Promise(resolve => setTimeout(resolve, 500));

      const updatedUsers = users.map(user => 
        user.auth_user_id === userId 
          ? { ...user, profile_id: `profile_${Date.now()}` }
          : user
      );

      saveUsers(updatedUsers);

      toast({
        title: "Succès",
        description: `Profil créé pour ${userEmail}`,
      });

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Création profil',
      //   details: { user_id: userId, email: userEmail }
      // });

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
      
      // Simuler un délai
      await new Promise(resolve => setTimeout(resolve, 800));

      const updatedUsers = users.map(user => 
        !user.profile_id 
          ? { ...user, profile_id: `profile_${Date.now()}_${Math.random().toString(36).substr(2, 5)}` }
          : user
      );

      saveUsers(updatedUsers);

      toast({
        title: "Succès",
        description: "Tous les profils manquants ont été créés",
      });

      // Ajouter un log
      // addAdminLog({
      //   admin_user_id: 'admin_001',
      //   action: 'Création profils manquants',
      //   details: { count: users.filter(u => !u.profile_id).length }
      // });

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

  const formatLocalDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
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
    return <LoadingData message="Chargement des utilisateurs..." />;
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
                        <span className="text-sm">{user.phone || 'N/A'}</span>
                        {user.last_login_at && (
                          <span className="text-xs text-muted-foreground">
                            Dernière connexion: {formatLocalDate(user.last_login_at)}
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
                        <span className="text-sm">{formatLocalDate(user.created_at)}</span>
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

          <div className="mt-4 text-xs text-muted-foreground text-center">
            <p>Total: {users.length} utilisateur(s) • Stockage local</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};