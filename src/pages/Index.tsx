import React, { useState, useEffect } from "react";
import Header from "@/components/Header";
import MatchCard from "@/components/MatchCard";
import { type Match } from "@/data/mockMatches";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { api } from '@/lib/api';
import { Loader2, Trophy, MonitorPlay, Gamepad2, Dribbble, Circle, Info, Ticket, ChevronRight, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";

const Index = () => {
  const [initialMatches, setInitialMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeSport, setActiveSport] = useState("football");

  const sports = [
    { id: 'football', label: 'Football', icon: Trophy },
    { id: 'basket', label: 'Basket', icon: Dribbble },
    { id: 'tennis', label: 'Tennis', icon: Circle },
    { id: 'esports', label: 'Esports', icon: Gamepad2 },
    { id: 'volley', label: 'Volley', icon: Circle },
  ];

  const handleSportClick = (sportId: string) => {
    if (['football', 'basket'].includes(sportId)) {
      setActiveSport(sportId);
    } else {
      toast({
        title: "En travaux",
        description: "Cette section sera bientôt disponible.",
      });
    }
  };

  const transformMatch = (match: any): any => {
    const matchDate = new Date(match.date);
    let startTime = '';
    
    const statusMap: Record<string, string> = {
      'A_VENIR': 'upcoming',
      'EN_COURS': 'live',
      'TERMINE': 'finished'
    };
    const status = statusMap[match.etat] || 'upcoming';

    if (status === 'upcoming') {
      startTime = matchDate.toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
      });
    } else if (status === 'finished') {
      startTime = matchDate.toLocaleDateString('fr-FR', {
        day: '2-digit', month: '2-digit'
      });
    } else {
      startTime = matchDate.toLocaleTimeString('fr-FR', {
        hour: '2-digit', minute: '2-digit'
      });
    }

    const computeMinute = () => {
      if (typeof match.minute === 'number' && match.minute >= 0) return match.minute;
      if (status === 'live') {
        const start = new Date(match.date).getTime();
        const now = Date.now();
        return now < start ? 0 : Math.floor((now - start) / 60000);
      }
      return 0;
    };

    let oddsObject = { home: 1.0, draw: 1.0, away: 1.0 };
    if (match.odds) {
      oddsObject = {
        home: Number(match.odds.V1) || 0,
        draw: Number(match.odds.X) || 0,
        away: Number(match.odds.V2) || 0,
      };
    } else if (match.odds_home != null) {
      oddsObject = {
        home: Number(match.odds_home) || 0,
        draw: Number(match.odds_draw) || 0,
        away: Number(match.odds_away) || 0,
      };
    }

    return {
      id: match.id,
      homeTeam: match.home?.name || 'Équipe inconnue',
      awayTeam: match.away?.name || 'Équipe inconnue',
      homeTeamLogo: match.home?.logo,
      awayTeamLogo: match.away?.logo,
      homeScore: match.scores?.home || 0,
      awayScore: match.scores?.away || 0,
      status: status,
      startTime: startTime,
      minute: computeMinute(),
      leagueName: match.type || "Championnat National",
      odds: oddsObject,
      originalStartTime: match.date,
      sport: 'football',
      stats: match.stats,
      events: match.events
    };
  };

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get('/matchs');
        setInitialMatches(response.data || []);
      } catch (error) {
        setError('Impossible de charger les matchs.');
      } finally {
        setLoading(false);
      }
    };
    fetchMatches();
  }, []);

  const matches = initialMatches.map(transformMatch);
  const filteredMatches = matches.filter(match => match.sport === activeSport);
  
  const liveMatches = filteredMatches.filter(m => m.status === 'live');
  const upcomingMatches = filteredMatches.filter(m => m.status === 'upcoming');

  const handleRetry = () => {
    setError(null);
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-[#f0f2f5] pb-24 font-sans animate-in fade-in duration-500">
      <Header />

      <div className="mb-2 overflow-x-auto no-scrollbar px-4 py-3 bg-white shadow-sm">
        <div className="flex gap-6">
          {sports.map((sport) => {
            const isActive = activeSport === sport.id;
            return (
              <div 
                key={sport.id} 
                className={`flex flex-col items-center gap-1 cursor-pointer transition-all ${!isActive ? 'opacity-50 grayscale hover:grayscale-0' : ''}`}
                onClick={() => handleSportClick(sport.id)}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${isActive ? 'bg-green-600 shadow-md border-green-100' : 'bg-gray-100 border-gray-200'}`}>
                  <sport.icon className={`w-5 h-5 ${isActive ? 'text-white animate-bounce' : 'text-gray-400'}`} />
                </div>
                <span className={`text-[10px] font-bold uppercase ${isActive ? 'text-green-700' : 'text-gray-500 font-medium'}`}>{sport.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="container mx-auto max-w-md px-2">
        {!user && (
          <div className="mb-4 mt-2">
            <Button onClick={() => navigate('/auth')} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold shadow-sm">
              Se connecter pour parier
            </Button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-6">
      {/* Bouton Espace Tournoi (Le Hub) */}
          <button 
            onClick={() => navigate('/informations')}
            className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-gray-100 hover:border-green-200 transition-all group text-left"
          >
            <div className="flex flex-col">
              <div className="p-2 bg-green-50 rounded-lg mb-2 text-green-600 w-fit">
                <Trophy className="w-5 h-5" />
              </div>
              <span className="font-bold text-[11px] uppercase text-gray-800 leading-none">Espace<br/>Tournoi</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-green-500 transition-colors" />
          </button>

          {/* Bouton Acheter Ticket  */}
          <button 
            onClick={() => navigate('/tickets')}
            className="flex items-center justify-between p-4 bg-white rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-all group text-left"
          >
            <div className="flex flex-col">
              <div className="p-2 bg-amber-50 rounded-lg mb-2 text-amber-600 w-fit">
                <Ticket className="w-5 h-5" />
              </div>
              <span className="font-bold text-[11px] uppercase text-gray-800 leading-none">Acheter<br/>Ticket</span>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-amber-500 transition-colors" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center mb-4">
            <p className="text-red-600 mb-2 text-sm">{error}</p>
            <Button variant="outline" size="sm" onClick={handleRetry}>Réessayer</Button>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <h2 className="font-bold text-gray-800 uppercase text-sm tracking-wide">En Direct</h2>
              </div>
            </div>

            {liveMatches.length > 0 ? (
              liveMatches.map(match => <MatchCard key={match.id} {...match} matchId={match.id} />)
            ) : (
              <div className="text-center py-10 bg-white rounded-xl border border-gray-100 shadow-sm">
                <MonitorPlay className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm text-gray-500">Aucun match en direct pour le moment</p>
              </div>
            )}

            <div className="pt-4">
              <div className="flex items-center gap-2 px-2 mb-3">
                <Calendar className="w-4 h-4 text-gray-600" />
                <h2 className="font-bold text-gray-800 uppercase text-sm tracking-wide">À Venir</h2>
              </div>
              <div className="space-y-3">
                {upcomingMatches.length > 0 ? (
                  upcomingMatches.map(match => <MatchCard key={match.id} {...match} matchId={match.id} />)
                ) : (
                  <div className="text-center py-6 text-gray-400 text-sm">Plus aucun match aujourd'hui</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      
      <Toaster />
    </div>
  );
};

export default Index;