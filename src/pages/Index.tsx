import { useState } from "react";
import Header from "@/components/Header";
import MatchCard from "@/components/MatchCard";
import MatchFilters from "@/components/MatchFilters";
import { mockMatches, type Match } from "@/data/mockMatches";
import { WalletDisplay } from "@/components/WalletDisplay";
import { BettingHistory } from "@/components/BettingHistory";
import { WalletProvider } from "@/contexts/WalletContext";
import { Toaster } from "@/components/ui/toaster";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const [activeFilter, setActiveFilter] = useState<"all" | "live" | "upcoming" | "finished">("all");
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  // Filter matches based on active filter
  const filteredMatches = mockMatches.filter(match => {
    if (activeFilter === "all") return true;
    return match.status === activeFilter;
  });

  // Count matches by status
  const liveCount = mockMatches.filter(m => m.status === "live").length;
  const upcomingCount = mockMatches.filter(m => m.status === "upcoming").length;

  return (
    <WalletProvider>
      <div className="min-h-screen bg-background">
        <Header />
        
        <div className="container mx-auto max-w-md">
          {/* Welcome Section */}
          <div className="bg-gradient-to-r from-primary to-primary-hover text-primary-foreground p-6 mx-4 mt-4 rounded-xl shadow-card">
            <h2 className="text-lg font-bold mb-1">Bienvenue sur Zemoz!</h2>
            <p className="text-sm opacity-90">Pariez sur vos équipes préférées du Togo</p>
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

          {/* User Section */}
          <div className="px-4 mt-4">
            {user ? (
              <div className="flex justify-between items-center mb-4">
                <WalletDisplay />
                <div className="flex gap-2 items-center">
                  <span className="text-sm text-muted-foreground">
                    {user.email}
                  </span>
                  <Button variant="outline" size="sm" onClick={signOut}>
                    Déconnexion
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center mb-4">
                <Button onClick={() => navigate('/auth')} className="w-full">
                  Se connecter pour parier
                </Button>
              </div>
            )}
          </div>

          {/* Match Filters */}
          <div className="mt-6">
            <MatchFilters 
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              liveCount={liveCount}
              upcomingCount={upcomingCount}
            />
          </div>

          {/* Matches List */}
          <div className="px-4 py-4 space-y-4">
            {filteredMatches.length > 0 ? (
              filteredMatches.map((match) => (
                <MatchCard key={match.id} {...match} />
              ))
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Aucun match trouvé</p>
              </div>
            )}
          </div>

          {/* Betting History */}
          {user && (
            <div className="px-4 pb-4">
              <BettingHistory />
            </div>
          )}

          {/* Quick Stats */}
          <div className="px-4 pb-6">
            <div className="bg-card border border-border rounded-lg p-4">
              <h3 className="font-semibold text-sm mb-3">Statistiques du jour</h3>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-primary">{mockMatches.length}</div>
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
        </div>
        
        <Toaster />
      </div>
    </WalletProvider>
  );
};

export default Index;
