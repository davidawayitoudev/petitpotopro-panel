// import React, { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useAuth } from '@/contexts/AuthContext';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { Badge } from '@/components/ui/badge';
// import { LogOut, Users, Trophy, Wallet, Bell, Activity, Shield } from 'lucide-react';
// import { formatFCFA } from '@/lib/fcfa';

// // Component imports for each admin section
// import { AdminMatches } from '@/components/admin/AdminMatches';
// import { AdminUsers } from '@/components/admin/AdminUsers';
// import { AdminWallets } from '@/components/admin/AdminWallets';
// import { AdminBets } from '@/components/admin/AdminBets';
// import { AdminTeams } from '@/components/admin/AdminTeams';
// import { AdminNotifications } from '@/components/admin/AdminNotifications';
// import { AdminLogs } from '@/components/admin/AdminLogs';
// import { AdminInformations } from '@/components/admin/AdminInformations';

// const Admin = () => {
//   const { user, signOut, loading: authLoading } = useAuth();
//   const navigate = useNavigate();
//   const { toast } = useToast();
//   const [isAdmin, setIsAdmin] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [stats, setStats] = useState({
//     totalUsers: 0,
//     totalMatches: 0,
//     totalBets: 0,
//     totalWalletBalance: 0,
//     totalPendingBets: 0,
//     totalPotentialWinnings: 0,
//     effectiveBalance: 0
//   });

//   // Check if admin and hostname
//   useEffect(() => {
//     const checkAdminAccess = async () => {
//       try {
//         // Wait for auth loading to complete
//         if (authLoading) {
//           return;
//         }

//         // Enhanced security checks - Allow all domains for development
//         const hostname = window.location.hostname;
//         const isSecureDomain = hostname === 'updates.petitpoto.pro' ||
//                               hostname === 'petitpoto.pro' ||
//                               hostname === 'localhost' ||
//                               hostname.includes('lovableproject.com') ||
//                               hostname.includes('lovable.app'); // Allow Lovable preview domains
        
//         if (!isSecureDomain) {
//           console.log('Current hostname:', hostname);
//           toast({
//             title: "Accès refusé",
//             description: "Cette page n'est accessible que depuis un domaine autorisé",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         // Check if user is authenticated FIRST
//         if (!user) {
//           toast({
//             title: "Connexion requise",
//             description: "Vous devez être connecté pour accéder à cette page",
//             variant: "destructive"
//           });
//           navigate('/auth');
//           return;
//         }

//         // Verify admin status with database function
//         const { data: isAdminData, error: adminError } = await supabase
//           .rpc('is_admin' as any);

//         if (adminError) {
//           console.error('Admin check error:', adminError);
//           toast({
//             title: "Erreur de vérification",
//             description: "Impossible de vérifier les permissions d'administration",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         if (!isAdminData) {
//           toast({
//             title: "Accès refusé",
//             description: "Vous n'avez pas les permissions d'administration",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         setIsAdmin(true);
//         await loadStats();
//       } catch (error) {
//         console.error('Error checking admin access:', error);
//         navigate('/');
//       } finally {
//         setLoading(false);
//       }
//     };

//     checkAdminAccess();
//   }, [user, authLoading, navigate, toast]);

//   const loadStats = async () => {
//     try {
//       // Load dashboard statistics and betting statistics
//       const [usersResult, matchesResult, betsResult, walletsResult, bettingStatsResult] = await Promise.all([
//         supabase.from('user_profiles').select('id', { count: 'exact' }),
//         supabase.from('matches').select('id', { count: 'exact' }),
//         supabase.from('bets').select('id', { count: 'exact' }),
//         supabase.from('wallets').select('balance'),
//         supabase.rpc('get_betting_statistics' as any)
//       ]);

//       const totalWalletBalance = walletsResult.data?.reduce((sum, wallet) => sum + (wallet.balance || 0), 0) || 0;
      
//       // Extract betting statistics
//       const bettingStats = bettingStatsResult.data || {};

//       setStats({
//         totalUsers: usersResult.count || 0,
//         totalMatches: matchesResult.count || 0,
//         totalBets: betsResult.count || 0,
//         totalWalletBalance,
//         totalPendingBets: bettingStats.total_pending_bets || 0,
//         totalPotentialWinnings: bettingStats.total_potential_winnings || 0,
//         effectiveBalance: bettingStats.effective_balance || 0
//       });
//     } catch (error) {
//       console.error('Error loading stats:', error);
//     }
//   };

//   const handleSignOut = async () => {
//     try {
//       await signOut();
//       navigate('/');
//     } catch (error) {
//       console.error('Error signing out:', error);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="min-h-screen flex items-center justify-center">
//         <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
//       </div>
//     );
//   }

//   if (!isAdmin) {
//     return null;
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
//       {/* Header */}
//       <header className="bg-card border-b border-border/10 shadow-lg">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <div className="flex justify-between items-center h-16">
//             <div className="flex items-center space-x-4">
//               <Shield className="h-8 w-8 text-primary" />
//               <h1 className="text-2xl font-bold text-primary">Panneau d'Administration</h1>
//               <Badge variant="secondary">Zemoz</Badge>
//             </div>
//             <Button onClick={handleSignOut} variant="outline" size="sm">
//               <LogOut className="h-4 w-4 mr-2" />
//               Déconnexion
//             </Button>
//           </div>
//         </div>
//       </header>

//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* Dashboard Stats */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Utilisateurs Total</CardTitle>
//               <Users className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalUsers}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Matchs Total</CardTitle>
//               <Trophy className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalMatches}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Paris Total</CardTitle>
//               <Activity className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalBets}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Solde Total</CardTitle>
//               <Wallet className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{formatFCFA(stats.totalWalletBalance)}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Paris Total en Cours</CardTitle>
//               <Bell className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-lg font-bold text-orange-600">{formatFCFA(stats.totalPendingBets)}</div>
//               <div className="text-xs text-muted-foreground">
//                 Gains potentiels: {formatFCFA(stats.totalPotentialWinnings)}
//               </div>
//             </CardContent>
//           </Card>
//         </div>

//         {/* Admin Tabs */}
//         <Tabs defaultValue="matches" className="space-y-6">
//           <TabsList className="grid w-full grid-cols-3 lg:grid-cols-8">
//             <TabsTrigger value="matches">Matchs</TabsTrigger>
//             <TabsTrigger value="bets">Paris</TabsTrigger>
//             <TabsTrigger value="teams">Équipes</TabsTrigger>
//             <TabsTrigger value="informations">Actualités</TabsTrigger>
//             <TabsTrigger value="users">Utilisateurs</TabsTrigger>
//             <TabsTrigger value="wallets">Portefeuilles</TabsTrigger>
//             <TabsTrigger value="notifications">Notifications</TabsTrigger>
//             <TabsTrigger value="logs">Logs</TabsTrigger>
//           </TabsList>

//           <TabsContent value="matches">
//             <AdminMatches onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="bets">
//             <AdminBets onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="teams">
//             <AdminTeams />
//           </TabsContent>

//           <TabsContent value="informations">
//             <AdminInformations />
//           </TabsContent>

//           <TabsContent value="users">
//             <AdminUsers onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="wallets">
//             <AdminWallets onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="notifications">
//             <AdminNotifications />
//           </TabsContent>

//           <TabsContent value="logs">
//             <AdminLogs />
//           </TabsContent>
//         </Tabs>
//       </div>
//     </div>
//   );
// };

// export default Admin;




// import React, { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useAuth } from '@/contexts/AuthContext';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { Badge } from '@/components/ui/badge';
// import { LogOut, Users, Trophy, Wallet, Bell, Activity, Shield, TrendingUp } from 'lucide-react';
// import { formatFCFA } from '@/lib/fcfa';

// // Component imports for each admin section
// import { AdminMatches } from '@/components/admin/AdminMatches';
// import { AdminUsers } from '@/components/admin/AdminUsers';
// import { AdminWallets } from '@/components/admin/AdminWallets';
// import { AdminBets } from '@/components/admin/AdminBets';
// import { AdminTeams } from '@/components/admin/AdminTeams';
// import { AdminNotifications } from '@/components/admin/AdminNotifications';
// import { AdminLogs } from '@/components/admin/AdminLogs';
// import { AdminInformations } from '@/components/admin/AdminInformations';

// const Admin = () => {
//   const { user, signOut, loading: authLoading } = useAuth();
//   const navigate = useNavigate();
//   const { toast } = useToast();
//   const [isAdmin, setIsAdmin] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [stats, setStats] = useState({
//     totalUsers: 0,
//     totalMatches: 0,
//     totalBets: 0,
//     totalWalletBalance: 0,
//     totalPendingBets: 0,
//     totalPotentialWinnings: 0,
//     effectiveBalance: 0,
//     platformGains: 0,     // Mises des paris perdus
//     platformLosses: 0,    // Gains nets payés aux joueurs
//     platformProfit: 0     // Bénéfice net de la plateforme
//   });

//   // Check if admin and hostname
//   useEffect(() => {
//     const checkAdminAccess = async () => {
//       try {
//         // Wait for auth loading to complete
//         if (authLoading) {
//           return;
//         }

//         // Enhanced security checks - Allow all domains for development
//         const hostname = window.location.hostname;
//         const isSecureDomain = hostname === 'updates.petitpoto.pro' ||
//                               hostname === 'petitpoto.pro' ||
//                               hostname === 'localhost' ||
//                               hostname.includes('lovableproject.com') ||
//                               hostname.includes('lovable.app'); // Allow Lovable preview domains
        
//         if (!isSecureDomain) {
//           console.log('Current hostname:', hostname);
//           toast({
//             title: "Accès refusé",
//             description: "Cette page n'est accessible que depuis un domaine autorisé",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         // Check if user is authenticated FIRST
//         if (!user) {
//           toast({
//             title: "Connexion requise",
//             description: "Vous devez être connecté pour accéder à cette page",
//             variant: "destructive"
//           });
//           navigate('/auth');
//           return;
//         }

//         // Verify admin status with database function
//         const { data: isAdminData, error: adminError } = await supabase
//           .rpc('is_admin' as any);

//         if (adminError) {
//           console.error('Admin check error:', adminError);
//           toast({
//             title: "Erreur de vérification",
//             description: "Impossible de vérifier les permissions d'administration",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         if (!isAdminData) {
//           toast({
//             title: "Accès refusé",
//             description: "Vous n'avez pas les permissions d'administration",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         setIsAdmin(true);
//         await loadStats();
//       } catch (error) {
//         console.error('Error checking admin access:', error);
//         navigate('/');
//       } finally {
//         setLoading(false);
//       }
//     };

//     checkAdminAccess();
//   }, [user, authLoading, navigate, toast]);

//   const loadStats = async () => {
//     try {
//       // Load dashboard statistics and betting statistics
//       const [usersResult, matchesResult, betsResult, walletsResult, bettingStatsResult, platformStatsResult] = await Promise.all([
//         supabase.from('user_profiles').select('id', { count: 'exact' }),
//         supabase.from('matches').select('id', { count: 'exact' }),
//         supabase.from('bets').select('id', { count: 'exact' }),
//         supabase.from('wallets').select('balance'),
//         supabase.rpc('get_betting_statistics' as any),
//         supabase.rpc('get_platform_financial_stats' as any) // Nouvelle fonction RPC pour les stats financières
//       ]);

//       const totalWalletBalance = walletsResult.data?.reduce((sum, wallet) => sum + (wallet.balance || 0), 0) || 0;
      
//       // Extract betting statistics
//       const bettingStats = bettingStatsResult.data || {};
      
//       // Extract platform financial statistics
//       const platformStats = platformStatsResult.data || {};

//       setStats({
//         totalUsers: usersResult.count || 0,
//         totalMatches: matchesResult.count || 0,
//         totalBets: betsResult.count || 0,
//         totalWalletBalance,
//         totalPendingBets: bettingStats.total_pending_bets || 0,
//         totalPotentialWinnings: bettingStats.total_potential_winnings || 0,
//         effectiveBalance: bettingStats.effective_balance || 0,
//         platformGains: platformStats.platform_gains || 0,
//         platformLosses: platformStats.platform_losses || 0,
//         platformProfit: (platformStats.platform_gains || 0) - (platformStats.platform_losses || 0)
//       });
//     } catch (error) {
//       console.error('Error loading stats:', error);
//     }
//   };

//   const handleSignOut = async () => {
//     try {
//       await signOut();
//       navigate('/');
//     } catch (error) {
//       console.error('Error signing out:', error);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="min-h-screen flex items-center justify-center">
//         <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
//       </div>
//     );
//   }

//   if (!isAdmin) {
//     return null;
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
//       {/* Header */}
//       <header className="bg-card border-b border-border/10 shadow-lg">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <div className="flex justify-between items-center h-16">
//             <div className="flex items-center space-x-4">
//               <Shield className="h-8 w-8 text-primary" />
//               <h1 className="text-2xl font-bold text-primary">Panneau d'Administration</h1>
//               <Badge variant="secondary">Zemoz</Badge>
//             </div>
//             <Button onClick={handleSignOut} variant="outline" size="sm">
//               <LogOut className="h-4 w-4 mr-2" />
//               Déconnexion
//             </Button>
//           </div>
//         </div>
//       </header>

//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* Dashboard Stats */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Utilisateurs Total</CardTitle>
//               <Users className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalUsers}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Matchs Total</CardTitle>
//               <Trophy className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalMatches}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Paris Total</CardTitle>
//               <Activity className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalBets}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Solde Total</CardTitle>
//               <Wallet className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{formatFCFA(stats.totalWalletBalance)}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Paris Total en Cours</CardTitle>
//               <Bell className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-lg font-bold text-orange-600">{formatFCFA(stats.totalPendingBets)}</div>
//               <div className="text-xs text-muted-foreground">
//                 Gains potentiels: {formatFCFA(stats.totalPotentialWinnings)}
//               </div>
//             </CardContent>
//           </Card>

//           {/* Nouvelle carte pour les bénéfices de la plateforme */}
//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
//               <CardTitle className="text-xs font-medium">Bilan Financier</CardTitle>
//               <TrendingUp className="h-3 w-3 text-muted-foreground" />
//             </CardHeader>
//             <CardContent className="pt-2">
//               <div className="space-y-0.5">
//                 <div className="text-xs">
//                   <span className="text-muted-foreground text-xs">Gains:</span>
//                   <span className="font-medium text-green-600 ml-1 text-xs">{formatFCFA(stats.platformGains)}</span>
//                 </div>
//                 <div className="text-xs">
//                   <span className="text-muted-foreground text-xs">Pertes:</span>
//                   <span className="font-medium text-red-600 ml-1 text-xs">{formatFCFA(stats.platformLosses)}</span>
//                 </div>
//                 <div className="text-xs border-t pt-0.5">
//                   <span className="text-muted-foreground text-xs">Bénéfice:</span>
//                   <span className={`font-semibold ml-1 text-xs ${stats.platformProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
//                     {formatFCFA(stats.platformProfit)}
//                   </span>
//                 </div>
//               </div>
//             </CardContent>
//           </Card>
//         </div>

//         {/* Admin Tabs */}
//         <Tabs defaultValue="matches" className="space-y-6">
//           <TabsList className="grid w-full grid-cols-3 lg:grid-cols-8">
//             <TabsTrigger value="matches">Matchs</TabsTrigger>
//             <TabsTrigger value="bets">Paris</TabsTrigger>
//             <TabsTrigger value="teams">Équipes</TabsTrigger>
//             <TabsTrigger value="informations">Actualités</TabsTrigger>
//             <TabsTrigger value="users">Utilisateurs</TabsTrigger>
//             <TabsTrigger value="wallets">Portefeuilles</TabsTrigger>
//             <TabsTrigger value="notifications">Notifications</TabsTrigger>
//             <TabsTrigger value="logs">Logs</TabsTrigger>
//           </TabsList>

//           <TabsContent value="matches">
//             <AdminMatches onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="bets">
//             <AdminBets onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="teams">
//             <AdminTeams />
//           </TabsContent>

//           <TabsContent value="informations">
//             <AdminInformations />
//           </TabsContent>

//           <TabsContent value="users">
//             <AdminUsers onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="wallets">
//             <AdminWallets onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="notifications">
//             <AdminNotifications />
//           </TabsContent>

//           <TabsContent value="logs">
//             <AdminLogs />
//           </TabsContent>
//         </Tabs>
//       </div>
//     </div>
//   );
// };

// export default Admin;




// import React, { useState, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useAuth } from '@/contexts/AuthContext';
// import { supabase } from '@/integrations/supabase/client';
// import { useToast } from '@/hooks/use-toast';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { Badge } from '@/components/ui/badge';
// import { LogOut, Users, Trophy, Wallet, Bell, Activity, Shield, TrendingUp } from 'lucide-react';
// import { formatFCFA } from '@/lib/fcfa';

// // Component imports for each admin section
// import { AdminMatches } from '@/components/admin/AdminMatches';
// import { AdminUsers } from '@/components/admin/AdminUsers';
// import { AdminWallets } from '@/components/admin/AdminWallets';
// import { AdminBets } from '@/components/admin/AdminBets';
// import { AdminTeams } from '@/components/admin/AdminTeams';
// import { AdminNotifications } from '@/components/admin/AdminNotifications';
// import { AdminLogs } from '@/components/admin/AdminLogs';
// import { AdminInformations } from '@/components/admin/AdminInformations';

// const Admin = () => {
//   const { user, signOut, loading: authLoading } = useAuth();
//   const navigate = useNavigate();
//   const { toast } = useToast();
//   const [isAdmin, setIsAdmin] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [stats, setStats] = useState({
//     totalUsers: 0,
//     totalMatches: 0,
//     totalBets: 0,
//     totalWalletBalance: 0,
//     totalPendingBets: 0,
//     totalPotentialWinnings: 0,
//     effectiveBalance: 0,
//     // Stats spécifiques aux paris combinés
//     comboPlatformGains: 0,     // Mises des paris combinés perdus
//     comboPlatformLosses: 0,    // Gains nets payés aux joueurs (combinés)
//     comboPlatformProfit: 0     // Bénéfice net de la plateforme (combinés uniquement)
//   });

//   // Check if admin and hostname
//   useEffect(() => {
//     const checkAdminAccess = async () => {
//       try {
//         // Wait for auth loading to complete
//         if (authLoading) {
//           return;
//         }

//         // Enhanced security checks - Allow all domains for development
//         const hostname = window.location.hostname;
//         const isSecureDomain = hostname === 'updates.petitpoto.pro' ||
//                               hostname === 'petitpoto.pro' ||
//                               hostname === 'localhost' ||
//                               hostname.includes('lovableproject.com') ||
//                               hostname.includes('lovable.app'); // Allow Lovable preview domains
        
//         if (!isSecureDomain) {
//           console.log('Current hostname:', hostname);
//           toast({
//             title: "Accès refusé",
//             description: "Cette page n'est accessible que depuis un domaine autorisé",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         // Check if user is authenticated FIRST
//         if (!user) {
//           toast({
//             title: "Connexion requise",
//             description: "Vous devez être connecté pour accéder à cette page",
//             variant: "destructive"
//           });
//           navigate('/auth');
//           return;
//         }

//         // Verify admin status with database function
//         const { data: isAdminData, error: adminError } = await supabase
//           .rpc('is_admin' as any);

//         if (adminError) {
//           console.error('Admin check error:', adminError);
//           toast({
//             title: "Erreur de vérification",
//             description: "Impossible de vérifier les permissions d'administration",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         if (!isAdminData) {
//           toast({
//             title: "Accès refusé",
//             description: "Vous n'avez pas les permissions d'administration",
//             variant: "destructive",
//           });
//           navigate('/');
//           return;
//         }

//         setIsAdmin(true);
//         await loadStats();
//       } catch (error) {
//         console.error('Error checking admin access:', error);
//         navigate('/');
//       } finally {
//         setLoading(false);
//       }
//     };

//     checkAdminAccess();
//   }, [user, authLoading, navigate, toast]);

//   const loadStats = async () => {
//     try {
//       // Load dashboard statistics and betting statistics
//       const [usersResult, matchesResult, betsResult, walletsResult, bettingStatsResult, comboStatsResult] = await Promise.all([
//         supabase.from('user_profiles').select('id', { count: 'exact' }),
//         supabase.from('matches').select('id', { count: 'exact' }),
//         supabase.from('bets').select('id', { count: 'exact' }),
//         supabase.from('wallets').select('balance'),
//         supabase.rpc('get_betting_statistics' as any),
//         supabase.rpc('get_combo_platform_financial_stats' as any) // Nouvelle fonction RPC pour les stats des combinés uniquement
//       ]);

//       const totalWalletBalance = walletsResult.data?.reduce((sum, wallet) => sum + (wallet.balance || 0), 0) || 0;
      
//       // Extract betting statistics
//       const bettingStats = bettingStatsResult.data || {};
      
//       // Extract combo platform financial statistics
//       const comboStats = comboStatsResult.data || {};

//       setStats({
//         totalUsers: usersResult.count || 0,
//         totalMatches: matchesResult.count || 0,
//         totalBets: betsResult.count || 0,
//         totalWalletBalance,
//         totalPendingBets: bettingStats.total_pending_bets || 0,
//         totalPotentialWinnings: bettingStats.total_potential_winnings || 0,
//         effectiveBalance: bettingStats.effective_balance || 0,
//         comboPlatformGains: comboStats.combo_platform_gains || 0,
//         comboPlatformLosses: comboStats.combo_platform_losses || 0,
//         comboPlatformProfit: (comboStats.combo_platform_gains || 0) - (comboStats.combo_platform_losses || 0)
//       });
//     } catch (error) {
//       console.error('Error loading stats:', error);
//     }
//   };

//   const handleSignOut = async () => {
//     try {
//       await signOut();
//       navigate('/');
//     } catch (error) {
//       console.error('Error signing out:', error);
//     }
//   };

//   if (loading) {
//     return (
//       <div className="min-h-screen flex items-center justify-center">
//         <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
//       </div>
//     );
//   }

//   if (!isAdmin) {
//     return null;
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
//       {/* Header */}
//       <header className="bg-card border-b border-border/10 shadow-lg">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <div className="flex justify-between items-center h-16">
//             <div className="flex items-center space-x-4">
//               <Shield className="h-8 w-8 text-primary" />
//               <h1 className="text-2xl font-bold text-primary">Panneau d'Administration</h1>
//               <Badge variant="secondary">Zemoz</Badge>
//             </div>
//             <Button onClick={handleSignOut} variant="outline" size="sm">
//               <LogOut className="h-4 w-4 mr-2" />
//               Déconnexion
//             </Button>
//           </div>
//         </div>
//       </header>

//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* Dashboard Stats */}
//         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Utilisateurs Total</CardTitle>
//               <Users className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalUsers}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Matchs Total</CardTitle>
//               <Trophy className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalMatches}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Paris Total</CardTitle>
//               <Activity className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{stats.totalBets}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Solde Total</CardTitle>
//               <Wallet className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-2xl font-bold">{formatFCFA(stats.totalWalletBalance)}</div>
//             </CardContent>
//           </Card>

//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//               <CardTitle className="text-sm font-medium">Paris Total en Cours</CardTitle>
//               <Bell className="h-4 w-4 text-muted-foreground" />
//             </CardHeader>
//             <CardContent>
//               <div className="text-lg font-bold text-orange-600">{formatFCFA(stats.totalPendingBets)}</div>
//               <div className="text-xs text-muted-foreground">
//                 Gains potentiels: {formatFCFA(stats.totalPotentialWinnings)}
//               </div>
//             </CardContent>
//           </Card>

//           {/* Carte modifiée pour les bénéfices des paris combinés uniquement */}
//           <Card>
//             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
//               <CardTitle className="text-xs font-medium">Bilan Financier</CardTitle>
//               <TrendingUp className="h-3 w-3 text-muted-foreground" />
//             </CardHeader>
//             <CardContent className="pt-2">
//               <div className="space-y-0.5">
//                 <div className="text-xs">
//                   <span className="text-muted-foreground text-xs">Gains:</span>
//                   <span className="font-medium text-green-600 ml-1 text-xs">{formatFCFA(stats.comboPlatformGains)}</span>
//                 </div>
//                 <div className="text-xs">
//                   <span className="text-muted-foreground text-xs">Pertes:</span>
//                   <span className="font-medium text-red-600 ml-1 text-xs">{formatFCFA(stats.comboPlatformLosses)}</span>
//                 </div>
//                 <div className="text-xs border-t pt-0.5">
//                   <span className="text-muted-foreground text-xs">Bénéfice:</span>
//                   <span className={`font-semibold ml-1 text-xs ${stats.comboPlatformProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
//                     {formatFCFA(stats.comboPlatformProfit)}
//                   </span>
//                 </div>
//               </div>
//             </CardContent>
//           </Card>
//         </div>

//         {/* Admin Tabs */}
//         <Tabs defaultValue="matches" className="space-y-6">
//           <TabsList className="grid w-full grid-cols-3 lg:grid-cols-8">
//             <TabsTrigger value="matches">Matchs</TabsTrigger>
//             <TabsTrigger value="bets">Paris</TabsTrigger>
//             <TabsTrigger value="teams">Équipes</TabsTrigger>
//             <TabsTrigger value="informations">Actualités</TabsTrigger>
//             <TabsTrigger value="users">Utilisateurs</TabsTrigger>
//             <TabsTrigger value="wallets">Portefeuilles</TabsTrigger>
//             <TabsTrigger value="notifications">Notifications</TabsTrigger>
//             <TabsTrigger value="logs">Logs</TabsTrigger>
//           </TabsList>

//           <TabsContent value="matches">
//             <AdminMatches onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="bets">
//             <AdminBets onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="teams">
//             <AdminTeams />
//           </TabsContent>

//           <TabsContent value="informations">
//             <AdminInformations />
//           </TabsContent>

//           <TabsContent value="users">
//             <AdminUsers onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="wallets">
//             <AdminWallets onStatsUpdate={loadStats} />
//           </TabsContent>

//           <TabsContent value="notifications">
//             <AdminNotifications />
//           </TabsContent>

//           <TabsContent value="logs">
//             <AdminLogs />
//           </TabsContent>
//         </Tabs>
//       </div>
//     </div>
//   );
// };

// export default Admin;




// le bilan financier qui fonctionne depouis le debut des phases finales
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { LogOut, Users, Trophy, Wallet, Bell, Activity, Shield, TrendingUp } from 'lucide-react';
import { formatFCFA } from '@/lib/fcfa';

// Component imports for each admin section
import { AdminMatches } from '@/components/admin/AdminMatches';
import { AdminUsers } from '@/components/admin/AdminUsers';
import { AdminWallets } from '@/components/admin/AdminWallets';
import { AdminBets } from '@/components/admin/AdminBets';
import { AdminTeams } from '@/components/admin/AdminTeams';
import { AdminNotifications } from '@/components/admin/AdminNotifications';
import { AdminLogs } from '@/components/admin/AdminLogs';
import { AdminInformations } from '@/components/admin/AdminInformations';

const Admin = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalMatches: 0,
    totalBets: 0,
    totalWalletBalance: 0,
    // Statistiques spécifiques aux paris combinés en attente
    totalPendingComboBets: 0,          // Nombre de paris combinés en attente
    totalPendingComboAmount: 0,        // Somme des mises des paris combinés en attente
    totalPendingComboPotential: 0,     // Gains potentiels des paris combinés en attente
    effectiveBalance: 0,
    // Stats spécifiques aux paris combinés
    comboPlatformGains: 0,     // Mises des paris combinés perdus
    comboPlatformLosses: 0,    // Gains nets payés aux joueurs (combinés)
    comboPlatformProfit: 0     // Bénéfice net de la plateforme (combinés uniquement)
  });

  // Check if admin and hostname
  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        // Wait for auth loading to complete
        if (authLoading) {
          return;
        }

        // Enhanced security checks - Allow all domains for development
        const hostname = window.location.hostname;
        const isSecureDomain = hostname === 'updates.petitpoto.pro' ||
                              hostname === 'petitpoto.pro' ||
                              hostname === 'localhost' ||
                              hostname.includes('lovableproject.com') ||
                              hostname.includes('lovable.app'); // Allow Lovable preview domains
        
        if (!isSecureDomain) {
          console.log('Current hostname:', hostname);
          toast({
            title: "Accès refusé",
            description: "Cette page n'est accessible que depuis un domaine autorisé",
            variant: "destructive",
          });
          navigate('/');
          return;
        }

        // Check if user is authenticated FIRST
        if (!user) {
          toast({
            title: "Connexion requise",
            description: "Vous devez être connecté pour accéder à cette page",
            variant: "destructive"
          });
          navigate('/auth');
          return;
        }

        // Verify admin status with database function
        const { data: isAdminData, error: adminError } = await supabase
          .rpc('is_admin' as any);

        if (adminError) {
          console.error('Admin check error:', adminError);
          toast({
            title: "Erreur de vérification",
            description: "Impossible de vérifier les permissions d'administration",
            variant: "destructive",
          });
          navigate('/');
          return;
        }

        if (!isAdminData) {
          toast({
            title: "Accès refusé",
            description: "Vous n'avez pas les permissions d'administration",
            variant: "destructive",
          });
          navigate('/');
          return;
        }

        setIsAdmin(true);
        await loadStats();
      } catch (error) {
        console.error('Error checking admin access:', error);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    checkAdminAccess();
  }, [user, authLoading, navigate, toast]);

  // load state des phases finales (8è de finale 4 premier match)
  // const loadStats = async () => {
  //   try {
  //     // Load dashboard statistics and betting statistics
  //     const [
  //       usersResult, 
  //       matchesResult, 
  //       betsResult, 
  //       walletsResult, 
  //       pendingComboBetsResult,
  //       comboStatsResult
  //     ] = await Promise.all([
  //       supabase.from('user_profiles').select('id', { count: 'exact' }),
  //       supabase.from('matches').select('id', { count: 'exact' }),
  //       supabase.from('bets').select('id', { count: 'exact' }),
  //       supabase.from('wallets').select('balance'),
  //       // Récupérer les paris combinés en attente avec leurs montants
  //       supabase
  //         .from('combo_bets')
  //         .select('amount, potential_win, total_odds')
  //         .eq('status', 'pending'),
  //       supabase.rpc('get_combo_platform_financial_stats' as any) // Fonction RPC pour les stats des combinés
  //     ]);

  //     const totalWalletBalance = walletsResult.data?.reduce((sum, wallet) => sum + (wallet.balance || 0), 0) || 0;
      
  //     // Calculer les statistiques des paris combinés en attente
  //     const pendingComboBets = pendingComboBetsResult.data || [];
  //     const totalPendingComboBets = pendingComboBets.length;
  //     const totalPendingComboAmount = pendingComboBets.reduce((sum, bet) => sum + (bet.amount || 0), 0);
  //     const totalPendingComboPotential = pendingComboBets.reduce((sum, bet) => {
  //       // Utiliser potential_win si disponible, sinon calculer avec amount * total_odds
  //       return sum + (bet.potential_win || (bet.amount * bet.total_odds) || 0);
  //     }, 0);
      
  //     // Extract combo platform financial statistics
  //     const comboStats = comboStatsResult.data || {};

  //     setStats({
  //       totalUsers: usersResult.count || 0,
  //       totalMatches: matchesResult.count || 0,
  //       totalBets: betsResult.count || 0,
  //       totalWalletBalance,
  //       totalPendingComboBets,
  //       totalPendingComboAmount,
  //       totalPendingComboPotential,
  //       effectiveBalance: totalWalletBalance - totalPendingComboPotential, // Balance effective = solde total - gains potentiels
  //       comboPlatformGains: comboStats.combo_platform_gains || 0,
  //       comboPlatformLosses: comboStats.combo_platform_losses || 0,
  //       comboPlatformProfit: (comboStats.combo_platform_gains || 0) - (comboStats.combo_platform_losses || 0)
  //     });
  //   } catch (error) {
  //     console.error('Error loading stats:', error);
  //   }
  // };


  const loadStats = async () => {
    try {
      // Load dashboard statistics and betting statistics
      const [
        usersResult, 
        matchesResult, 
        betsResult, 
        walletsResult, 
        pendingComboBetsResult,
        // Remplacer l'appel RPC par une requête directe avec filtre de date
        wonComboBetsResult,
        lostComboBetsResult
      ] = await Promise.all([
        supabase.from('user_profiles').select('id', { count: 'exact' }),
        supabase.from('matches').select('id', { count: 'exact' }),
        supabase.from('bets').select('id', { count: 'exact' }),
        supabase.from('wallets').select('balance'),
        // Récupérer les paris combinés en attente avec leurs montants
        supabase
          .from('combo_bets')
          .select('amount, potential_win, total_odds')
          .eq('status', 'pending'),
        // Paris combinés gagnés depuis le 4 août 2025
        supabase
          .from('combo_bets')
          .select('potential_win')
          .eq('status', 'won')
          .gte('created_at', '2025-08-04T00:00:00'),
        // Paris combinés perdus depuis le 4 août 2025
        supabase
          .from('combo_bets')
          .select('amount')
          .eq('status', 'lost')
          .gte('created_at', '2025-08-04T00:00:00')
      ]);

      const totalWalletBalance = walletsResult.data?.reduce((sum, wallet) => sum + (wallet.balance || 0), 0) || 0;
      
      // Calculer les statistiques des paris combinés en attente
      const pendingComboBets = pendingComboBetsResult.data || [];
      const totalPendingComboBets = pendingComboBets.length;
      const totalPendingComboAmount = pendingComboBets.reduce((sum, bet) => sum + (bet.amount || 0), 0);
      const totalPendingComboPotential = pendingComboBets.reduce((sum, bet) => {
        // Utiliser potential_win si disponible, sinon calculer avec amount * total_odds
        return sum + (bet.potential_win || (bet.amount * bet.total_odds) || 0);
      }, 0);
      
      // Calculer les statistiques financières des paris combinés depuis le 4 août 2025
      const comboPlatformGains = lostComboBetsResult.data?.reduce((sum, bet) => sum + (bet.amount || 0), 0) || 0;
      const comboPlatformLosses = wonComboBetsResult.data?.reduce((sum, bet) => sum + (bet.potential_win || 0), 0) || 0;
      const comboPlatformProfit = comboPlatformGains - comboPlatformLosses;

      setStats({
        totalUsers: usersResult.count || 0,
        totalMatches: matchesResult.count || 0,
        totalBets: betsResult.count || 0,
        totalWalletBalance,
        totalPendingComboBets,
        totalPendingComboAmount,
        totalPendingComboPotential,
        effectiveBalance: totalWalletBalance - totalPendingComboPotential, // Balance effective = solde total - gains potentiels
        comboPlatformGains,
        comboPlatformLosses,
        comboPlatformProfit
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
      {/* Header */}
      <header className="bg-card border-b border-border/10 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Shield className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold text-primary">Panneau d'Administration</h1>
              <Badge variant="secondary">Zemoz</Badge>
            </div>
            <Button onClick={handleSignOut} variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Utilisateurs Total</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Matchs Total</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalMatches}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Paris Total</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalBets}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Solde Total</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatFCFA(stats.totalWalletBalance)}</div>
              {/* <div className="text-xs text-muted-foreground">
                Effectif: {formatFCFA(stats.effectiveBalance)}
              </div> */}
            </CardContent>
          </Card>

          {/* Carte modifiée pour afficher uniquement les paris combinés en attente */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Paris en Cours</CardTitle>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold text-orange-600">{formatFCFA(stats.totalPendingComboAmount)}</div>
              <div className="text-xs text-muted-foreground">
                {stats.totalPendingComboBets} paris • Gains potentiels: {formatFCFA(stats.totalPendingComboPotential)}
              </div>
            </CardContent>
          </Card>

          {/* Carte pour les bénéfices des paris combinés uniquement */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
              <CardTitle className="text-xs font-medium">Bilan Financier</CardTitle>
              <TrendingUp className="h-3 w-3 text-muted-foreground" />
            </CardHeader>
            <CardContent className="pt-2">
              <div className="space-y-0.5">
                <div className="text-xs">
                  <span className="text-muted-foreground text-xs">Gains:</span>
                  <span className="font-medium text-green-600 ml-1 text-xs">{formatFCFA(stats.comboPlatformGains)}</span>
                </div>
                <div className="text-xs">
                  <span className="text-muted-foreground text-xs">Pertes:</span>
                  <span className="font-medium text-red-600 ml-1 text-xs">{formatFCFA(stats.comboPlatformLosses)}</span>
                </div>
                <div className="text-xs border-t pt-0.5">
                  <span className="text-muted-foreground text-xs">Bénéfice:</span>
                  <span className={`font-semibold ml-1 text-xs ${stats.comboPlatformProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatFCFA(stats.comboPlatformProfit)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Admin Tabs */}
        <Tabs defaultValue="matches" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-8">
            <TabsTrigger value="matches">Matchs</TabsTrigger>
            <TabsTrigger value="bets">Paris</TabsTrigger>
            <TabsTrigger value="teams">Équipes</TabsTrigger>
            <TabsTrigger value="informations">Actualités</TabsTrigger>
            <TabsTrigger value="users">Utilisateurs</TabsTrigger>
            <TabsTrigger value="wallets">Portefeuilles</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="matches">
            <AdminMatches onStatsUpdate={loadStats} />
          </TabsContent>

          <TabsContent value="bets">
            <AdminBets onStatsUpdate={loadStats} />
          </TabsContent>

          <TabsContent value="teams">
            <AdminTeams />
          </TabsContent>

          <TabsContent value="informations">
            <AdminInformations />
          </TabsContent>

          <TabsContent value="users">
            <AdminUsers onStatsUpdate={loadStats} />
          </TabsContent>

          <TabsContent value="wallets">
            <AdminWallets onStatsUpdate={loadStats} />
          </TabsContent>

          <TabsContent value="notifications">
            <AdminNotifications />
          </TabsContent>

          <TabsContent value="logs">
            <AdminLogs />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;