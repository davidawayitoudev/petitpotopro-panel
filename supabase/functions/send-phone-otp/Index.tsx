import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useRealtimeMatches } from '@/hooks/useRealtimeMatches';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, Calendar, Clock, ChevronRight, Star, Users, Flame } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { matches } = useRealtimeMatches();
  const [activeTab, setActiveTab] = useState<'live' | 'upcoming'>('live');

  // Filter matches
  const liveMatches = matches.filter(m => m.status === 'live');
  const upcomingMatches = matches.filter(m => m.status === 'upcoming');
  
  // Determine which tab to show initially
  useEffect(() => {
    if (liveMatches.length === 0 && upcomingMatches.length > 0) {
      setActiveTab('upcoming');
    }
  }, [matches]);

  const displayMatches = activeTab === 'live' ? liveMatches : upcomingMatches;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 font-sans">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-green-900 via-green-800 to-green-900 text-white overflow-hidden rounded-b-[2.5rem] shadow-2xl">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white/10 to-transparent" />
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1555862124-a4ebf42165bd?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-10 mix-blend-overlay" />
        
        <div className="relative px-6 pt-14 pb-20 max-w-md mx-auto text-center z-10">
          <div className="flex justify-center mb-6">
            <div className="bg-white/10 p-4 rounded-full backdrop-blur-md border border-white/20 shadow-inner">
              <Trophy className="w-10 h-10 text-yellow-400 drop-shadow-md" />
            </div>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-extrabold mb-3 tracking-tight leading-tight">
            Bienvenue sur <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-yellow-500">Zemoz</span>
          </h1>
          
          <p className="text-green-100/90 text-lg mb-8 font-medium max-w-xs mx-auto leading-relaxed">
            La plateforme de paris sportifs premium pour le tournoi de quartier.
          </p>
          
          {!user ? (
            <Button 
              onClick={() => navigate('/auth')}
              className="bg-white text-green-900 hover:bg-gray-100 hover:scale-105 transition-all duration-300 font-bold px-10 py-7 rounded-full shadow-xl text-lg border-4 border-green-900/20"
            >
              Se connecter
            </Button>
          ) : (
            <div className="flex gap-4 justify-center">
              <Button 
                onClick={() => navigate('/wallet')}
                className="bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-black font-bold rounded-full shadow-lg transition-transform hover:scale-105 border-none"
              >
                Mon Portefeuille
              </Button>
              <Button 
                onClick={() => navigate('/bets')}
                variant="outline"
                className="bg-white/10 border-white/30 text-white hover:bg-white/20 rounded-full backdrop-blur-sm hover:border-white/50"
              >
                Mes Paris
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Prix Amégan Banner - Floating */}
      <div className="max-w-md mx-auto px-4 -mt-8 relative z-20">
        <Card className="bg-gradient-to-r from-gray-900 to-gray-800 border-none shadow-xl overflow-hidden rounded-2xl group cursor-pointer" onClick={() => navigate('/amegan')}>
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/10 rounded-full -mr-10 -mt-10 blur-xl group-hover:bg-yellow-500/20 transition-all" />
          
          <CardContent className="p-4 flex items-center justify-between relative">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 p-2.5 rounded-xl shadow-lg">
                <Star className="w-5 h-5 text-white fill-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-base tracking-wide">Prix Amégan</h3>
                <p className="text-gray-400 text-xs font-medium">Élisez l'homme du match</p>
              </div>
            </div>
            <div className="bg-white/5 p-2 rounded-full group-hover:bg-white/10 transition-colors">
              <ChevronRight className="w-5 h-5 text-yellow-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Matches Section */}
      <div className="max-w-md mx-auto px-4 mt-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <div className="bg-orange-100 p-1.5 rounded-lg">
              <Flame className="w-5 h-5 text-orange-500 fill-orange-500" />
            </div>
            Matchs
          </h2>
          
          <div className="flex bg-gray-100 p-1 rounded-full shadow-inner">
            <button
              onClick={() => setActiveTab('live')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-1.5 ${
                activeTab === 'live' 
                  ? 'bg-white text-gray-900 shadow-sm scale-105' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              En direct
              {liveMatches.length > 0 && (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                activeTab === 'upcoming' 
                  ? 'bg-white text-gray-900 shadow-sm scale-105' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              À venir
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {displayMatches.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-sm">
              <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
                <Calendar className="w-8 h-8 text-gray-300" />
              </div>
              <h3 className="text-gray-900 font-bold text-lg mb-2">Aucun match {activeTab === 'live' ? 'en direct' : 'prévu'}</h3>
              <p className="text-gray-500 text-sm max-w-[200px] mx-auto">Revenez plus tard pour suivre les prochaines rencontres du tournoi.</p>
            </div>
          ) : (
            displayMatches.map((match) => (
              <Card key={match.id} className="overflow-hidden border-none shadow-md hover:shadow-xl transition-all duration-300 group bg-white rounded-3xl">
                <CardContent className="p-0">
                  {/* Header with League/Time */}
                  <div className="bg-gray-50/80 px-5 py-3 flex justify-between items-center border-b border-gray-100">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      {match.leagueName || 'TOURNOI ZEMOZ'}
                    </span>
                    {match.status === 'live' ? (
                      <Badge className="bg-red-500 text-white hover:bg-red-600 border-none px-2.5 py-0.5 gap-1.5 rounded-full shadow-sm shadow-red-200">
                        <span className="animate-pulse w-1.5 h-1.5 bg-white rounded-full" />
                        LIVE • {match.minute}'
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-white text-gray-500 border-gray-200 font-medium rounded-full px-2.5">
                        <Clock className="w-3 h-3 mr-1.5" />
                        {formatDate(match.startTime)}
                      </Badge>
                    )}
                  </div>

                  {/* Teams & Score */}
                  <div className="p-6">
                    <div className="flex justify-between items-center relative">
                      {/* VS Background Text */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none opacity-[0.03]">
                        <span className="text-8xl font-black text-gray-900">VS</span>
                      </div>

                      {/* Home Team */}
                      <div className="flex flex-col items-center w-1/3 z-10">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-2 mb-3 shadow-sm border border-gray-100 group-hover:scale-110 transition-transform duration-300 flex items-center justify-center">
                          {match.homeTeamLogo ? (
                            <img src={match.homeTeamLogo} alt={match.homeTeam} className="w-full h-full object-contain" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-green-50 rounded-xl text-green-700 font-black text-2xl">
                              {match.homeTeam.charAt(0)}
                            </div>
                          )}
                        </div>
                        <span className="text-sm font-bold text-center text-gray-900 leading-tight line-clamp-2 px-1">
                          {match.homeTeam}
                        </span>
                      </div>

                      {/* Score/VS Badge */}
                      <div className="flex flex-col items-center justify-center w-1/3 z-10">
                        {match.status === 'upcoming' ? (
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400 shadow-inner">
                            VS
                          </div>
                        ) : (
                          <div className="bg-gray-900 text-white px-4 py-1.5 rounded-xl font-mono text-2xl font-bold shadow-lg shadow-gray-200 tracking-widest">
                            {match.homeScore}-{match.awayScore}
                          </div>
                        )}
                      </div>

                      {/* Away Team */}
                      <div className="flex flex-col items-center w-1/3 z-10">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-2 mb-3 shadow-sm border border-gray-100 group-hover:scale-110 transition-transform duration-300 flex items-center justify-center">
                          {match.awayTeamLogo ? (
                            <img src={match.awayTeamLogo} alt={match.awayTeam} className="w-full h-full object-contain" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-blue-50 rounded-xl text-blue-700 font-black text-2xl">
                              {match.awayTeam.charAt(0)}
                            </div>
                          )}
                        </div>
                        <span className="text-sm font-bold text-center text-gray-900 leading-tight line-clamp-2 px-1">
                          {match.awayTeam}
                        </span>
                      </div>
                    </div>

                    {/* Odds / Action */}
                    <div className="mt-6">
                      {match.status === 'upcoming' && match.odds ? (
                        <div className="grid grid-cols-3 gap-3">
                          <Button variant="outline" className="h-auto py-2.5 flex flex-col gap-0.5 border-gray-200 hover:border-green-500 hover:bg-green-50 rounded-xl transition-colors">
                            <span className="text-[10px] text-gray-400 font-bold">1</span>
                            <span className="font-bold text-green-700 text-base">{match.odds.home}</span>
                          </Button>
                          <Button variant="outline" className="h-auto py-2.5 flex flex-col gap-0.5 border-gray-200 hover:border-green-500 hover:bg-green-50 rounded-xl transition-colors">
                            <span className="text-[10px] text-gray-400 font-bold">N</span>
                            <span className="font-bold text-green-700 text-base">{match.odds.draw}</span>
                          </Button>
                          <Button variant="outline" className="h-auto py-2.5 flex flex-col gap-0.5 border-gray-200 hover:border-green-500 hover:bg-green-50 rounded-xl transition-colors">
                            <span className="text-[10px] text-gray-400 font-bold">2</span>
                            <span className="font-bold text-green-700 text-base">{match.odds.away}</span>
                          </Button>
                        </div>
                      ) : (
                        <Button 
                          className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl py-6 shadow-lg shadow-gray-200 font-bold tracking-wide transition-all active:scale-95"
                          onClick={() => navigate(`/match/${match.id}`)}
                        >
                          {match.status === 'live' ? 'Parier en Direct' : 'Voir les détails'}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
      
      {/* Community Section */}
      <div className="max-w-md mx-auto px-4 mt-10">
        <div className="bg-gradient-to-br from-green-50 to-white rounded-3xl p-6 border border-green-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-100 rounded-full -mr-10 -mt-10 opacity-50 blur-2xl" />
          
          <div className="flex items-center gap-4 mb-3 relative z-10">
            <div className="bg-green-100 p-2.5 rounded-xl">
              <Users className="w-6 h-6 text-green-700" />
            </div>
            <h3 className="font-bold text-green-900 text-lg">Communauté Zemoz</h3>
          </div>
          <p className="text-green-800/80 text-sm mb-5 relative z-10 leading-relaxed">
            Rejoignez plus de 5000 passionnés, partagez vos pronostics et vivez le tournoi ensemble !
          </p>
          <Button variant="outline" className="w-full border-green-200 text-green-700 hover:bg-green-50 hover:text-green-800 hover:border-green-300 rounded-xl font-bold bg-white relative z-10">
            Rejoindre le groupe
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Index;