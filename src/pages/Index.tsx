
import { useState, useEffect } from "react";
import Header from "@/components/Header";
import MatchCard from "@/components/MatchCard";
import MatchFilters from "@/components/MatchFilters";
import { type Match } from "@/data/mockMatches";
import { WalletDisplay } from "@/components/WalletDisplay";
import { BettingHistory } from "@/components/BettingHistory";
import { FloatingComboBet } from "@/components/FloatingComboBet";
import { WalletProvider } from "@/contexts/WalletContext";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useNotificationSimulator } from "@/hooks/useNotificationSimulator";
import { supabase } from "@/integrations/supabase/client";
import { useFavorites } from "@/hooks/useFavorites";
import { Loader2 } from "lucide-react";

const Index = () => {
  const [activeFilter, setActiveFilter] = useState<"all" | "live" | "upcoming" | "finished">("all");
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { favorites } = useFavorites();
  
  // Simulate real-time notifications for demo
  useNotificationSimulator();

  // Fetch matches from Supabase
  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const { data, error } = await supabase
          .from('matches')
          .select(`
            *,
            home_team_rel:teams!matches_home_team_id_fkey(name, logo_url),
            away_team_rel:teams!matches_away_team_id_fkey(name, logo_url)
          `)
          .order('start_time', { ascending: true });

        if (error) {
          console.error('Error fetching matches:', error);
          setError('Impossible de charger les matchs. Veuillez réessayer.');
          return;
        }

        // Transform Supabase data to Match interface
        const transformedMatches: Match[] = (data || []).map(match => {
          const matchDate = new Date(match.start_time);
          let startTime = '';
          
          // Format time based on match status
          if (match.status === 'upcoming') {
            // Show date and time for upcoming matches
            startTime = matchDate.toLocaleString('fr-FR', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit'
            });
          } else if (match.status === 'finished') {
            // Show only date for finished matches
            startTime = matchDate.toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: '2-digit'
            });
          } else {
            // For live matches, show time only
            startTime = matchDate.toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit'
            });
          }

          return {
            id: match.id,
            homeTeam: match.home_team_rel?.name || match.home_team,
            awayTeam: match.away_team_rel?.name || match.away_team,
            homeTeamLogo: match.home_team_rel?.logo_url,
            awayTeamLogo: match.away_team_rel?.logo_url,
            homeScore: match.home_score,
            awayScore: match.away_score,
            status: match.status as "upcoming" | "live" | "finished",
            startTime,
            minute: match.minute,
            leagueName: match.league_name || "Championnat National",
            odds: match.odds_home && match.odds_draw && match.odds_away ? {
              home: Number(match.odds_home),
              draw: Number(match.odds_draw),
              away: Number(match.odds_away)
            } : undefined,
            // Store original date for sorting
            originalStartTime: match.start_time
          };
        });

        setMatches(transformedMatches);
      } catch (error) {
        console.error('Error fetching matches:', error);
        setError('Une erreur est survenue lors du chargement des matchs.');
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();

    // Set up real-time subscription for match updates
    const channel = supabase
      .channel('matches-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'matches'
      }, () => {
        // Refetch matches when changes occur
        fetchMatches();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filter and sort matches based on active filter
  const filteredMatches = matches
    .filter(match => {
      if (activeFilter === "all") return true;
      return match.status === activeFilter;
    })
    .sort((a, b) => {
      // Define status priority: live > upcoming > finished
      const statusPriority = { live: 3, upcoming: 2, finished: 1 };
      
      // For "all" filter, sort by status priority first
      if (activeFilter === "all") {
        const statusDiff = statusPriority[b.status] - statusPriority[a.status];
        if (statusDiff !== 0) return statusDiff;
      }
      
      // Within same status, favorites come first
      const aIsFavorite = favorites.includes(a.id);
      const bIsFavorite = favorites.includes(b.id);
      
      if (aIsFavorite && !bIsFavorite) return -1;
      if (!aIsFavorite && bIsFavorite) return 1;
      
      // Finally sort by start time (earliest first for upcoming, latest first for finished)
      const aTime = new Date(a.originalStartTime || a.startTime).getTime();
      const bTime = new Date(b.originalStartTime || b.startTime).getTime();
      
      if (a.status === 'finished') {
        return bTime - aTime; // Latest finished matches first
      }
      return aTime - bTime; // Earliest upcoming matches first
    });

  // Count matches by status
  const liveCount = matches.filter(m => m.status === "live").length;
  const upcomingCount = matches.filter(m => m.status === "upcoming").length;
  const finishedCount = matches.filter(m => m.status === "finished").length;

  const handleRetry = () => {
    setError(null);
    window.location.reload();
  };

  return (
    <WalletProvider>
      <div className="min-h-screen bg-background">
        <Header />
        
        <div className="container mx-auto max-w-md">
          {/* Welcome Section */}
          <div className="bg-gradient-to-r from-primary to-primary-hover text-primary-foreground p-6 mx-4 mt-4 rounded-xl shadow-card">
            <h2 className="text-lg font-bold mb-1">
              Bienvenue {user?.user_metadata?.first_name || 'sur Zemoz'}!
            </h2>
            <p className="text-sm opacity-90">Pariez sur vos équipes préférées du Tournoi</p>
            <div className="flex items-center gap-4 mt-3 text-sm">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-warning rounded-full animate-pulse"></div>
                <span>{liveCount} matchs en direct</span>
              </div>
              <div>
                <span>{upcomingCount} matchs à venir</span>
              </div>
            </div>
          </div>

          {/* Login CTA for non-authenticated users */}
          {!user && (
            <div className="px-4 mt-4">
              <div className="text-center mb-4">
                <Button onClick={() => navigate('/auth')} className="w-full">
                  Se connecter pour parier
                </Button>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="px-4 mt-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-center">
                <p className="text-destructive mb-3">{error}</p>
                <Button variant="outline" onClick={handleRetry}>
                  Réessayer
                </Button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Chargement des matchs...</span>
            </div>
          )}

          {/* Match Filters */}
          {!loading && !error && (
            <div className="mt-6">
              <MatchFilters 
                activeFilter={activeFilter}
                onFilterChange={setActiveFilter}
                liveCount={liveCount}
                upcomingCount={upcomingCount}
                finishedCount={finishedCount}
                totalCount={matches.length}
              />
            </div>
          )}

          {/* Matches List */}
          {!loading && !error && (
            <div className="px-4 py-4 space-y-4">
              {filteredMatches.length > 0 ? (
                filteredMatches.map((match) => (
                  <MatchCard key={match.id} {...match} matchId={match.id} />
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">
                    {activeFilter === "all" 
                      ? "Aucun match disponible"
                      : `Aucun match ${activeFilter === "live" ? "en direct" : activeFilter === "upcoming" ? "à venir" : "terminé"}`
                    }
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Betting History */}
          {user && !loading && (
            <div className="px-4 pb-4">
              <BettingHistory />
            </div>
          )}

          {/* Quick Stats */}
          {!loading && !error && matches.length > 0 && (
            <div className="px-4 pb-6">
              <div className="bg-card border border-border rounded-lg p-4">
                <h3 className="font-semibold text-sm mb-3">Statistiques du jour</h3>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-primary">{matches.length}</div>
                    <div className="text-xs text-muted-foreground">Total matchs</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-warning">{liveCount}</div>
                    <div className="text-xs text-muted-foreground">En direct</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-accent">{upcomingCount}</div>
                    <div className="text-xs text-muted-foreground">À venir</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <FloatingComboBet />
        <Toaster />
      </div>
    </WalletProvider>
  );
};

export default Index;
