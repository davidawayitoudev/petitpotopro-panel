import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, TrendingUp, Target, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import { WalletProvider } from "@/contexts/WalletContext";

interface Bet {
  id: string;
  prediction: string;
  amount: number;
  odds: number;
  result: string;
  created_at: string;
  match: {
    id: string;
    home_team: string;
    away_team: string;
    status: string;
    home_score?: number;
    away_score?: number;
  };
}

export default function Bets() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bets, setBets] = useState<Bet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchBets();
    }
  }, [user]);

  const fetchBets = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('bets')
        .select(`
          *,
          matches:match_id (
            id,
            home_team,
            away_team,
            status,
            home_score,
            away_score
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform data to match our interface
      const transformedBets = (data || []).map(bet => ({
        ...bet,
        match: bet.matches
      }));
      
      setBets(transformedBets);
    } catch (error) {
      console.error('Error fetching bets:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger vos paris",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const pendingBets = bets.filter(bet => bet.result === 'pending');
  const settledBets = bets.filter(bet => bet.result !== 'pending');

  const totalPotentialWinnings = pendingBets.reduce((sum, bet) => sum + (bet.amount * bet.odds), 0);
  const totalStaked = pendingBets.reduce((sum, bet) => sum + bet.amount, 0);

  const wonBets = settledBets.filter(bet => bet.result === 'won');
  const lostBets = settledBets.filter(bet => bet.result === 'lost');
  const totalWinnings = wonBets.reduce((sum, bet) => sum + (bet.amount * bet.odds), 0);
  const totalLost = lostBets.reduce((sum, bet) => sum + bet.amount, 0);

  const getPredictionLabel = (prediction: string) => {
    switch (prediction) {
      case 'home':
        return 'Victoire domicile';
      case 'away':
        return 'Victoire extérieur';
      case 'draw':
        return 'Match nul';
      default:
        return prediction;
    }
  };

  const getResultBadge = (result: string) => {
    switch (result) {
      case 'won':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">✅ Gagné</Badge>;
      case 'lost':
        return <Badge variant="destructive">❌ Perdu</Badge>;
      case 'pending':
        return <Badge variant="secondary">⏳ En attente</Badge>;
      default:
        return <Badge variant="outline">{result}</Badge>;
    }
  };

  const getMatchScore = (match: Bet['match']) => {
    if (match.status === 'upcoming') {
      return 'À venir';
    }
    if (match.home_score !== null && match.away_score !== null) {
      return `${match.home_score} - ${match.away_score}`;
    }
    return match.status;
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Vous devez être connecté pour voir vos paris.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <WalletProvider>
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto p-4 space-y-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Trophy className="h-6 w-6" />
          Mes Paris
        </h1>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Gains potentiels
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {totalPotentialWinnings.toLocaleString()} FCFA
              </div>
              <p className="text-xs text-muted-foreground">
                {pendingBets.length} paris en cours
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Target className="h-4 w-4" />
                Misé en cours
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {totalStaked.toLocaleString()} FCFA
              </div>
              <p className="text-xs text-muted-foreground">
                Total des mises actives
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                Bilan total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${totalWinnings - totalLost >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {(totalWinnings - totalLost >= 0 ? '+' : '')}{(totalWinnings - totalLost).toLocaleString()} FCFA
              </div>
              <p className="text-xs text-muted-foreground">
                {wonBets.length}G / {lostBets.length}P
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Bets Tabs */}
        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pending">
              <Clock className="h-4 w-4 mr-2" />
              En cours ({pendingBets.length})
            </TabsTrigger>
            <TabsTrigger value="history">
              <Trophy className="h-4 w-4 mr-2" />
              Historique ({settledBets.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4">
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 bg-muted animate-pulse rounded" />
                ))}
              </div>
            ) : pendingBets.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">Aucun pari en cours</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Placez votre premier pari sur un match !
                  </p>
                </CardContent>
              </Card>
            ) : (
              pendingBets.map((bet) => (
                <Card key={bet.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">
                            {bet.match.home_team} vs {bet.match.away_team}
                          </h3>
                          <Badge variant="outline" className="text-xs">
                            🏆
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Prédiction: {getPredictionLabel(bet.prediction)}</span>
                          <span>Cote: {bet.odds}</span>
                          <span>Score: {getMatchScore(bet.match)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Placé {formatDistanceToNow(new Date(bet.created_at), {
                            addSuffix: true,
                            locale: fr
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        {getResultBadge(bet.result)}
                        <div className="mt-2">
                          <div className="text-sm text-muted-foreground">Mise</div>
                          <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
                        </div>
                        <div className="mt-1">
                          <div className="text-sm text-muted-foreground">Gain potentiel</div>
                          <div className="font-semibold text-green-600">
                            {(bet.amount * bet.odds).toLocaleString()} FCFA
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            {loading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 bg-muted animate-pulse rounded" />
                ))}
              </div>
            ) : settledBets.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Trophy className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">Aucun pari terminé</p>
                </CardContent>
              </Card>
            ) : (
              settledBets.map((bet) => (
                <Card key={bet.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">
                            {bet.match.home_team} vs {bet.match.away_team}
                          </h3>
                          <Badge variant="outline" className="text-xs">
                            🏆
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Prédiction: {getPredictionLabel(bet.prediction)}</span>
                          <span>Cote: {bet.odds}</span>
                          <span>Score: {getMatchScore(bet.match)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Placé {formatDistanceToNow(new Date(bet.created_at), {
                            addSuffix: true,
                            locale: fr
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        {getResultBadge(bet.result)}
                        <div className="mt-2">
                          <div className="text-sm text-muted-foreground">Mise</div>
                          <div className="font-semibold">{bet.amount.toLocaleString()} FCFA</div>
                        </div>
                        {bet.result === 'won' && (
                          <div className="mt-1">
                            <div className="text-sm text-muted-foreground">Gain</div>
                            <div className="font-semibold text-green-600">
                              +{(bet.amount * bet.odds).toLocaleString()} FCFA
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
        </div>
      </div>
    </WalletProvider>
  );
}