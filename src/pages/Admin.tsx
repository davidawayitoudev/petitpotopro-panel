import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Users, 
  Trophy, 
  Wallet, 
  Bell, 
  BarChart3, 
  LogOut, 
  Plus, 
  Edit, 
  Upload,
  Save,
  Trash2
} from 'lucide-react';

const Admin = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [matches, setMatches] = useState([]);
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [bets, setBets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);

  // Form states
  const [newMatch, setNewMatch] = useState({
    home_team: '',
    away_team: '',
    start_time: '',
    status: 'upcoming',
    odds_home: '',
    odds_draw: '',
    odds_away: ''
  });
  
  const [newTeam, setNewTeam] = useState({
    name: '',
    logo: null
  });
  
  const [newNotification, setNewNotification] = useState({
    message: '',
    type: 'system',
    match_id: null
  });

  const [walletAction, setWalletAction] = useState({
    user_id: '',
    amount: '',
    type: 'topup'
  });

  // Check admin access
  useEffect(() => {
    const checkAdminAccess = async () => {
      // Check hostname restriction
      const hostname = window.location.hostname;
      if (hostname !== 'updates.petitpoto.pro' && hostname !== 'localhost') {
        toast({
          title: "Access Denied",
          description: "Admin panel is only accessible from updates.petitpoto.pro",
          variant: "destructive"
        });
        navigate('/');
        return;
      }

      if (!user) {
        navigate('/auth');
        return;
      }

      try {
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('is_admin')
          .eq('user_id', user.id)
          .single();

        if (!profile?.is_admin) {
          toast({
            title: "Access Denied",
            description: "You don't have admin privileges",
            variant: "destructive"
          });
          navigate('/');
          return;
        }

        setIsAdmin(true);
        await loadAllData();
      } catch (error) {
        console.error('Error checking admin access:', error);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };

    checkAdminAccess();
  }, [user, navigate]);

  const loadAllData = async () => {
    try {
      // Load all admin data
      const [
        matchesData,
        teamsData,
        usersData,
        betsData,
        transactionsData,
        notificationsData,
        walletsData,
        logsData
      ] = await Promise.all([
        supabase.from('matches').select('*').order('start_time', { ascending: false }),
        supabase.from('teams').select('*').order('name'),
        supabase.from('user_profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('bets').select('*, matches(home_team, away_team)').order('created_at', { ascending: false }),
        supabase.from('transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }),
        supabase.from('wallets').select('*'),
        supabase.from('admin_logs').select('*').order('created_at', { ascending: false }).limit(50)
      ]);

      setMatches(matchesData.data || []);
      setTeams(teamsData.data || []);
      setUsers(usersData.data || []);
      setBets(betsData.data || []);
      setTransactions(transactionsData.data || []);
      setNotifications(notificationsData.data || []);
      setWallets(walletsData.data || []);
      setAdminLogs(logsData.data || []);
    } catch (error) {
      console.error('Error loading admin data:', error);
      toast({
        title: "Error",
        description: "Failed to load admin data",
        variant: "destructive"
      });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const createMatch = async () => {
    try {
      const matchData = {
        ...newMatch,
        odds_home: newMatch.odds_home ? parseFloat(newMatch.odds_home) : null,
        odds_draw: newMatch.odds_draw ? parseFloat(newMatch.odds_draw) : null,
        odds_away: newMatch.odds_away ? parseFloat(newMatch.odds_away) : null
      };
      const { error } = await supabase.from('matches').insert([matchData]);
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Created new match',
        details_json: newMatch
      });

      toast({ title: "Success", description: "Match created successfully" });
      setNewMatch({
        home_team: '',
        away_team: '',
        start_time: '',
        status: 'upcoming',
        odds_home: '',
        odds_draw: '',
        odds_away: ''
      });
      await loadAllData();
    } catch (error) {
      console.error('Error creating match:', error);
      toast({
        title: "Error",
        description: "Failed to create match",
        variant: "destructive"
      });
    }
  };

  const updateMatchStatus = async (matchId, newStatus) => {
    try {
      const { error } = await supabase
        .from('matches')
        .update({ status: newStatus })
        .eq('id', matchId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Updated match status',
        details_json: { match_id: matchId, new_status: newStatus }
      });

      toast({ title: "Success", description: "Match status updated" });
      await loadAllData();
    } catch (error) {
      console.error('Error updating match:', error);
      toast({
        title: "Error",
        description: "Failed to update match",
        variant: "destructive"
      });
    }
  };

  const createTeam = async () => {
    try {
      let logoUrl = null;
      
      if (newTeam.logo) {
        const fileName = `${Date.now()}-${newTeam.logo.name}`;
        const { error: uploadError } = await supabase.storage
          .from('team-logos')
          .upload(fileName, newTeam.logo);
        
        if (uploadError) throw uploadError;
        
        const { data: urlData } = supabase.storage
          .from('team-logos')
          .getPublicUrl(fileName);
        
        logoUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('teams').insert([{
        name: newTeam.name,
        logo_url: logoUrl
      }]);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Created new team',
        details_json: { name: newTeam.name }
      });

      toast({ title: "Success", description: "Team created successfully" });
      setNewTeam({ name: '', logo: null });
      await loadAllData();
    } catch (error) {
      console.error('Error creating team:', error);
      toast({
        title: "Error",
        description: "Failed to create team",
        variant: "destructive"
      });
    }
  };

  const toggleUserAdmin = async (userId, currentStatus) => {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ is_admin: !currentStatus })
        .eq('user_id', userId);
      
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: !currentStatus ? 'Promoted user to admin' : 'Demoted user from admin',
        details_json: { user_id: userId }
      });

      toast({ 
        title: "Success", 
        description: `User ${!currentStatus ? 'promoted to' : 'demoted from'} admin` 
      });
      await loadAllData();
    } catch (error) {
      console.error('Error updating user admin status:', error);
      toast({
        title: "Error",
        description: "Failed to update user status",
        variant: "destructive"
      });
    }
  };

  const processWalletAction = async () => {
    try {
      // Get current wallet balance
      const { data: wallet } = await supabase
        .from('wallets')
        .select('balance')
        .eq('id', walletAction.user_id)
        .single();

      const amount = parseInt(walletAction.amount);
      const newBalance = walletAction.type === 'topup' 
        ? wallet.balance + amount 
        : wallet.balance - amount;

      // Update wallet balance
      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('id', walletAction.user_id);

      if (walletError) throw walletError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert([{
          user_id: walletAction.user_id,
          amount: walletAction.type === 'topup' ? amount : -amount,
          type: walletAction.type
        }]);

      if (transactionError) throw transactionError;

      await supabase.rpc('log_admin_action', {
        action_text: `Processed wallet ${walletAction.type}`,
        details_json: walletAction
      });

      toast({ title: "Success", description: "Wallet action processed successfully" });
      setWalletAction({ user_id: '', amount: '', type: 'topup' });
      await loadAllData();
    } catch (error) {
      console.error('Error processing wallet action:', error);
      toast({
        title: "Error",
        description: "Failed to process wallet action",
        variant: "destructive"
      });
    }
  };

  const sendNotification = async () => {
    try {
      // Get all users if no specific match selected
      let userIds = [];
      if (newNotification.match_id) {
        // Get users who bet on this match
        const { data: betsData } = await supabase
          .from('bets')
          .select('user_id')
          .eq('match_id', newNotification.match_id);
        userIds = [...new Set(betsData.map(bet => bet.user_id))];
      } else {
        // Send to all users
        const { data: usersData } = await supabase
          .from('user_profiles')
          .select('user_id');
        userIds = usersData.map(user => user.user_id);
      }

      // Create notifications for all target users
      const notifications = userIds.map(userId => ({
        user_id: userId,
        message: newNotification.message,
        type: newNotification.type,
        match_id: newNotification.match_id
      }));

      const { error } = await supabase.from('notifications').insert(notifications);
      if (error) throw error;

      await supabase.rpc('log_admin_action', {
        action_text: 'Sent notification',
        details_json: { ...newNotification, user_count: userIds.length }
      });

      toast({ title: "Success", description: `Notification sent to ${userIds.length} users` });
      setNewNotification({ message: '', type: 'system', match_id: null });
      await loadAllData();
    } catch (error) {
      console.error('Error sending notification:', error);
      toast({
        title: "Error",
        description: "Failed to send notification",
        variant: "destructive"
      });
    }
  };

  const updateBetResult = async (betId, result) => {
    try {
      const { error } = await supabase
        .from('bets')
        .update({ result })
        .eq('id', betId);
      
      if (error) throw error;

      // If bet won, process payout
      if (result === 'won') {
        const bet = bets.find(b => b.id === betId);
        const payout = bet.amount * bet.odds;
        
        // Update wallet
        const { data: wallet } = await supabase
          .from('wallets')
          .select('balance')
          .eq('id', bet.user_id)
          .single();

        const { error: walletError } = await supabase
          .from('wallets')
          .update({ balance: wallet.balance + payout })
          .eq('id', bet.user_id);

        if (walletError) throw walletError;

        // Record transaction
        await supabase.from('transactions').insert([{
          user_id: bet.user_id,
          amount: payout,
          type: 'bet_win',
          match_id: bet.match_id
        }]);
      }

      await supabase.rpc('log_admin_action', {
        action_text: 'Updated bet result',
        details_json: { bet_id: betId, result }
      });

      toast({ title: "Success", description: "Bet result updated" });
      await loadAllData();
    } catch (error) {
      console.error('Error updating bet result:', error);
      toast({
        title: "Error",
        description: "Failed to update bet result",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading admin panel...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Zemoz Admin Panel</h1>
          <Button onClick={handleSignOut} variant="outline">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="matches">Matches</TabsTrigger>
            <TabsTrigger value="teams">Teams</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="bets">Bets</TabsTrigger>
            <TabsTrigger value="wallets">Wallets</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          {/* Dashboard */}
          <TabsContent value="dashboard">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Matches</CardTitle>
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{matches.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{users.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Bets</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{bets.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Platform Balance</CardTitle>
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    €{wallets.reduce((sum, wallet) => sum + wallet.balance, 0)}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Admin Logs */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Admin Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {adminLogs.slice(0, 10).map((log) => (
                    <div key={log.id} className="flex justify-between items-center p-2 border rounded">
                      <span>{log.action}</span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Matches Tab */}
          <TabsContent value="matches">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Match</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="home_team">Home Team</Label>
                      <Input
                        id="home_team"
                        value={newMatch.home_team}
                        onChange={(e) => setNewMatch({...newMatch, home_team: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="away_team">Away Team</Label>
                      <Input
                        id="away_team"
                        value={newMatch.away_team}
                        onChange={(e) => setNewMatch({...newMatch, away_team: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="start_time">Start Time</Label>
                      <Input
                        id="start_time"
                        type="datetime-local"
                        value={newMatch.start_time}
                        onChange={(e) => setNewMatch({...newMatch, start_time: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="status">Status</Label>
                      <Select value={newMatch.status} onValueChange={(value) => setNewMatch({...newMatch, status: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="upcoming">Upcoming</SelectItem>
                          <SelectItem value="live">Live</SelectItem>
                          <SelectItem value="finished">Finished</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="odds_home">Home Odds</Label>
                      <Input
                        id="odds_home"
                        type="number"
                        step="0.01"
                        value={newMatch.odds_home}
                        onChange={(e) => setNewMatch({...newMatch, odds_home: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="odds_draw">Draw Odds</Label>
                      <Input
                        id="odds_draw"
                        type="number"
                        step="0.01"
                        value={newMatch.odds_draw}
                        onChange={(e) => setNewMatch({...newMatch, odds_draw: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="odds_away">Away Odds</Label>
                      <Input
                        id="odds_away"
                        type="number"
                        step="0.01"
                        value={newMatch.odds_away}
                        onChange={(e) => setNewMatch({...newMatch, odds_away: e.target.value})}
                      />
                    </div>
                  </div>
                  <Button onClick={createMatch}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Match
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>All Matches</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Home Team</TableHead>
                        <TableHead>Away Team</TableHead>
                        <TableHead>Start Time</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matches.map((match) => (
                        <TableRow key={match.id}>
                          <TableCell>{match.home_team}</TableCell>
                          <TableCell>{match.away_team}</TableCell>
                          <TableCell>{new Date(match.start_time).toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge variant={match.status === 'live' ? 'default' : 'secondary'}>
                              {match.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{match.home_score} - {match.away_score}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateMatchStatus(match.id, 'live')}
                              >
                                Live
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateMatchStatus(match.id, 'finished')}
                              >
                                Finish
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Teams Tab */}
          <TabsContent value="teams">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Team</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="team_name">Team Name</Label>
                    <Input
                      id="team_name"
                      value={newTeam.name}
                      onChange={(e) => setNewTeam({...newTeam, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="team_logo">Team Logo</Label>
                    <Input
                      id="team_logo"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setNewTeam({...newTeam, logo: e.target.files[0]})}
                    />
                  </div>
                  <Button onClick={createTeam}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Team
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>All Teams</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {teams.map((team) => (
                      <div key={team.id} className="border rounded p-4 flex items-center space-x-4">
                        {team.logo_url && (
                          <img src={team.logo_url} alt={team.name} className="w-12 h-12 object-cover rounded" />
                        )}
                        <div>
                          <h3 className="font-medium">{team.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            Created: {new Date(team.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>All Users</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User ID</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead>Admin Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-mono text-xs">{user.user_id.slice(0, 8)}...</TableCell>
                        <TableCell>{user.phone || 'N/A'}</TableCell>
                        <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant={user.is_admin ? 'default' : 'secondary'}>
                            {user.is_admin ? 'Admin' : 'User'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleUserAdmin(user.user_id, user.is_admin)}
                          >
                            {user.is_admin ? 'Remove Admin' : 'Make Admin'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Bets Tab */}
          <TabsContent value="bets">
            <Card>
              <CardHeader>
                <CardTitle>All Bets</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Match</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Prediction</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Odds</TableHead>
                      <TableHead>Result</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bets.map((bet) => (
                      <TableRow key={bet.id}>
                        <TableCell>
                          {bet.matches ? `${bet.matches.home_team} vs ${bet.matches.away_team}` : 'Unknown Match'}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{bet.user_id.slice(0, 8)}...</TableCell>
                        <TableCell>{bet.prediction}</TableCell>
                        <TableCell>€{bet.amount}</TableCell>
                        <TableCell>{bet.odds}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              bet.result === 'won' ? 'default' : 
                              bet.result === 'lost' ? 'destructive' : 'secondary'
                            }
                          >
                            {bet.result}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {bet.result === 'pending' && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateBetResult(bet.id, 'won')}
                              >
                                Won
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateBetResult(bet.id, 'lost')}
                              >
                                Lost
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Wallets Tab */}
          <TabsContent value="wallets">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Wallet Action</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="wallet_user">User</Label>
                      <Select value={walletAction.user_id} onValueChange={(value) => setWalletAction({...walletAction, user_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select user" />
                        </SelectTrigger>
                        <SelectContent>
                          {users.map((user) => (
                            <SelectItem key={user.user_id} value={user.user_id}>
                              {user.user_id.slice(0, 8)}... ({user.phone || 'No phone'})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="wallet_amount">Amount (€)</Label>
                      <Input
                        id="wallet_amount"
                        type="number"
                        value={walletAction.amount}
                        onChange={(e) => setWalletAction({...walletAction, amount: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="wallet_type">Type</Label>
                      <Select value={walletAction.type} onValueChange={(value) => setWalletAction({...walletAction, type: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="topup">Top Up</SelectItem>
                          <SelectItem value="withdrawal">Withdrawal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button onClick={processWalletAction}>
                    <Wallet className="w-4 h-4 mr-2" />
                    Process Wallet Action
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>All Wallets</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User ID</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead>Last Updated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {wallets.map((wallet) => (
                        <TableRow key={wallet.id}>
                          <TableCell className="font-mono text-xs">{wallet.id.slice(0, 8)}...</TableCell>
                          <TableCell>€{wallet.balance}</TableCell>
                          <TableCell>{new Date(wallet.updated_at).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.slice(0, 20).map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="font-mono text-xs">{transaction.user_id.slice(0, 8)}...</TableCell>
                          <TableCell className={transaction.amount > 0 ? 'text-green-600' : 'text-red-600'}>
                            €{transaction.amount}
                          </TableCell>
                          <TableCell>{transaction.type}</TableCell>
                          <TableCell>{new Date(transaction.created_at).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Send Notification</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="notification_message">Message</Label>
                    <Textarea
                      id="notification_message"
                      value={newNotification.message}
                      onChange={(e) => setNewNotification({...newNotification, message: e.target.value})}
                      placeholder="Enter notification message..."
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="notification_type">Type</Label>
                      <Select value={newNotification.type} onValueChange={(value) => setNewNotification({...newNotification, type: value})}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="system">System</SelectItem>
                          <SelectItem value="match">Match</SelectItem>
                          <SelectItem value="wallet">Wallet</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="notification_match">Match (Optional)</Label>
                      <Select value={newNotification.match_id || ''} onValueChange={(value) => setNewNotification({...newNotification, match_id: value || null})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select match (optional)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">All Users</SelectItem>
                          {matches.map((match) => (
                            <SelectItem key={match.id} value={match.id}>
                              {match.home_team} vs {match.away_team}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button onClick={sendNotification}>
                    <Bell className="w-4 h-4 mr-2" />
                    Send Notification
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Notifications</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Read</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {notifications.slice(0, 20).map((notification) => (
                        <TableRow key={notification.id}>
                          <TableCell className="font-mono text-xs">{notification.user_id.slice(0, 8)}...</TableCell>
                          <TableCell className="max-w-xs truncate">{notification.message}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{notification.type}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={notification.is_read ? 'default' : 'secondary'}>
                              {notification.is_read ? 'Read' : 'Unread'}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(notification.created_at).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;