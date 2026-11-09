import { useState, useEffect, useMemo } from "react";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import { WalletProvider } from "@/contexts/WalletContext";
import { Loader2, Calendar, Trophy, Users, Star, LayoutGrid, ShieldCheck, ListOrdered } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { TeamAvatar } from "@/components/TeamAvatar";
import MatchVoting from "@/components/MatchVoting";
import { Toaster } from "@/components/ui/toaster";

const TournamentHub = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("news");

  const [informations, setInformations] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [poules, setPoules] = useState<any[]>([]);
  const [arbitres, setArbitres] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        const [resInfos, resTeams, resPoules, resArbitres, resPlayers, resMvps] = await Promise.allSettled([
          api.get('/infos'),
          api.get('/teams'),
          api.get('/poules'),
          api.get('/arbitres/search').catch(() => api.get('/arbitres')),
          api.get('/players'),
          api.get('/mvp').catch(() => ({ data: [] })) // Récupération des votes
        ]);

        if (resInfos.status === 'fulfilled' && resInfos.value.data) {
          const infosData = Array.isArray(resInfos.value.data) ? resInfos.value.data : (resInfos.value.data?.data || []);
          
          const mappedInfos = infosData.map((info: any) => {
            // Recherche agressive de la clé de description au cas où la casse changerait
            const descKey = Object.keys(info).find(k => k.toLowerCase().includes('desc'));
            return {
              id: info.id,
              title: info.title || info.titre || info['titre de la Info'] || info['titre de la info'] || 'Sans titre',
              content: info.content || info.description || info['description de la Info'] || info['description de la info'] || (descKey ? info[descKey] : ''),
              image_url: info.image_url || info.image,
              created_at: info.created_at || info.createdAt || new Date().toISOString()
            };
          });
          setInformations(mappedInfos);
        }

        if (resTeams.status === 'fulfilled' && resTeams.value.data) {
          setTeams(resTeams.value.data);
        }

        if (resPoules.status === 'fulfilled' && resPoules.value.data) {
          setPoules(resPoules.value.data);
        }

        if (resArbitres.status === 'fulfilled' && resArbitres.value.data) {
          setArbitres(resArbitres.value.data);
        }

        if (resPlayers.status === 'fulfilled') {
          const fetchedPlayers = resPlayers.value.data?.data || resPlayers.value.data || [];
          const fetchedMvps = resMvps.status === 'fulfilled' ? (resMvps.value.data?.data || resMvps.value.data || []) : [];
          
          // Comptage des votes par joueur
          const voteCounts: Record<string, number> = {};
          fetchedMvps.forEach((v: any) => {
            const pid = v.playerId;
            if (pid) voteCounts[pid] = (voteCounts[pid] || 0) + 1;
          });

          const playersWithVotes = fetchedPlayers.map((p: any) => ({ 
            ...p, 
            votes: voteCounts[p.id || p._id] || p.votes || 0 
          }));
          setPlayers(playersWithVotes);
        }

      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);

  // OPTIMISATION: Le classement n'est recalculé que si les équipes sont re-fetchées
  const sortedTeams = useMemo(() => {
    return [...teams].sort((a, b) => (b.points || 0) - (a.points || 0));
  }, [teams]);

  const refreshPlayers = async () => {
    try {
      const [resPlayers, resMvps] = await Promise.all([
        api.get('/players'),
        api.get('/mvp').catch(() => ({ data: [] }))
      ]);
      
      const fetchedPlayers = resPlayers.data?.data || resPlayers.data || [];
      const fetchedMvps = resMvps.data?.data || resMvps.data || [];
      
      const voteCounts: Record<string, number> = {};
      fetchedMvps.forEach((v: any) => {
        const pid = v.playerId;
        if (pid) voteCounts[pid] = (voteCounts[pid] || 0) + 1;
      });

      const playersWithVotes = fetchedPlayers.map((p: any) => ({ ...p, votes: voteCounts[p.id || p._id] || p.votes || 0 }));
      setPlayers(playersWithVotes);
    } catch (error) {
    }
  };

  return (
    <WalletProvider>
      <div className="min-h-screen bg-background pb-24 font-sans">
        <Header showBack title="Zemoz Tournaments" subtitle="Hub Compétition" />
        
        <div className="container mx-auto max-w-2xl px-4 py-6">
          
          <div className="bg-gradient-to-br from-green-700 to-green-900 rounded-3xl p-6 text-white mb-6 shadow-xl relative overflow-hidden">
            <Trophy className="absolute -right-6 -bottom-6 w-32 h-32 text-white opacity-10" />
            <div className="relative z-10">
              <span className="bg-white/20 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest backdrop-blur-sm">Saison 2026</span>
              <h1 className="text-3xl font-black italic uppercase tracking-tighter mt-3 mb-1">Coupe Zemoz</h1>
              <p className="text-green-100 text-sm">Suivez toute l'évolution du tournoi en temps réel.</p>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full flex justify-start overflow-x-auto bg-transparent gap-2 h-auto mb-6 p-0 pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {[
                { id: 'news', label: 'Actualités', icon: LayoutGrid },
                { id: 'poules', label: 'Classement', icon: ListOrdered }, 
                { id: 'teams', label: 'Équipes & Arbitres', icon: Users },
                { id: 'votes', label: 'Votes & Stats', icon: Star },
                
              ].map((tab) => (
                <TabsTrigger 
                  key={tab.id} 
                  value={tab.id}
                  className="rounded-full px-4 py-2 text-xs font-bold border bg-white data-[state=active]:bg-green-600 data-[state=active]:border-green-600 data-[state=active]:text-white transition-all shadow-sm flex items-center gap-2 whitespace-nowrap"
                >
                  <tab.icon className="w-3 h-3" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* ONGLET 1 : ACTUALITÉS */}
            <TabsContent value="news" className="space-y-6 animate-in fade-in duration-300">
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-green-600" /></div>
              ) : informations.length > 0 ? (
                informations.map((info) => (
                  <article key={info.id} className="bg-white rounded-[2rem] overflow-hidden shadow-sm border border-gray-100">
                    {info.image_url && (
                      <div className="relative h-48 w-full overflow-hidden">
                        <img src={info.image_url} alt={info.title} className="w-full h-full object-cover" />
                        <span className="absolute top-4 left-4 bg-orange-500 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase">Flash</span>
                      </div>
                    )}
                    <div className="p-5">
                      <div className="flex items-center gap-2 text-gray-400 text-[10px] font-bold uppercase mb-2">
                        <Calendar className="w-3 h-3" /> {new Date(info.created_at).toLocaleDateString()}
                      </div>
                      <h2 className="text-lg font-bold mb-2 text-gray-800 leading-tight">{info.title}</h2>
                      <p className="text-gray-600 text-sm line-clamp-3">{info.content}</p>
                    </div>
                  </article>
                ))
              ) : (
                <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed text-gray-400 text-sm">Aucune info disponible.</div>
              )}
            </TabsContent>

            {/* ONGLET 2 : POULES / CLASSEMENT */}
            <TabsContent value="poules" className="animate-in fade-in duration-300">
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-green-600" /></div>
              ) : sortedTeams.length > 0 ? (
                <Card className="rounded-[2rem] shadow-sm border-none overflow-hidden bg-white">
                  <div className="bg-green-50 px-4 py-3 flex justify-between text-[10px] font-bold text-green-800 uppercase tracking-widest">
                    <span>Club</span>
                    <div className="flex gap-4 w-32 justify-end">
                      <span title="Matchs Joués">MJ</span>
                      <span title="Différence de buts">Diff</span>
                      <span className="text-green-700">Pts</span>
                    </div>
                  </div>
                  <CardContent className="p-0">
                    {sortedTeams.map((team, idx) => {
                      const diffButs = (team.butMarques || 0) - (team.butConcedes || 0);
                      const diffStr = diffButs > 0 ? `+${diffButs}` : diffButs;

                      return (
                        <div key={team.id || idx} className="flex items-center justify-between p-4 border-b border-gray-50 last:border-none hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <span className={`font-black w-4 text-center text-sm ${idx < 2 ? 'text-green-600' : 'text-gray-400'}`}>{idx + 1}</span>
                            <TeamAvatar logoUrl={team.logo} name={team.name} size="w-8 h-8" />
                            <div className="flex flex-col">
                              <span className="font-bold text-sm text-gray-800">{team.name}</span>
                              <span className="text-[10px] text-gray-400 uppercase">{team.commune || 'Local'}</span>
                            </div>
                          </div>
                          <div className="flex gap-4 w-32 justify-end text-sm font-medium text-gray-600">
                            <span className="w-6 text-center">{team.matchJoues || 0}</span>
                            <span className="w-6 text-center">{diffStr}</span>
                            <span className="w-6 text-center font-black text-green-700">{team.points || 0}</span>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              ) : (
                <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed text-gray-400 text-sm">Aucune équipe classée.</div>
              )}
            </TabsContent>

            {/* ONGLET 3 : ÉQUIPES ET ARBITRES */}
            <TabsContent value="teams" className="animate-in fade-in duration-300 space-y-6">
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-green-600" /></div>
              ) : (
                <>
                  <div>
                    <h3 className="font-black uppercase italic text-gray-800 mb-3 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-green-600" /> Les Officiels
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {arbitres.length > 0 ? arbitres.map((arb, idx) => (
                        <div key={arb.id || idx} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-3">
                          <TeamAvatar logoUrl={arb.avatar} name={arb.name || arb['nom de la Arbitre'] || arb.nom || 'Arbitre'} size="w-10 h-10" />
                          <div className="flex flex-col">
                            <span className="font-bold text-xs leading-tight">{arb.name || arb['nom de la Arbitre'] || arb.nom || 'Arbitre inconnu'}</span>
                            <span className="text-[10px] text-orange-500 font-bold uppercase">{arb.role || 'Principal'}</span>
                          </div>
                        </div>
                      )) : <p className="text-xs text-gray-400 col-span-2">Aucun arbitre enregistré.</p>}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-black uppercase italic text-gray-800 mb-3 flex items-center gap-2">
                      <Users className="w-5 h-5 text-green-600" /> Les Clubs Engagés
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                      {teams.length > 0 ? teams.map((team, idx) => (
                        <div key={team.id || idx} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <TeamAvatar logoUrl={team.logo} name={team.name} size="w-12 h-12" />
                            <div>
                              <h4 className="font-bold text-gray-900">{team.name}</h4>
                              <p className="text-xs text-gray-500">Coach: <span className="font-medium text-gray-800">{team.coach || 'N/A'}</span></p>
                            </div>
                          </div>
                        </div>
                      )) : <p className="text-xs text-gray-400">Aucune équipe trouvée.</p>}
                    </div>
                  </div>
                </>
              )}
            </TabsContent>

            {/* ONGLET 4 : VOTES ET STATS DES JOUEURS */}
            <TabsContent value="votes" className="animate-in fade-in duration-300">
              <MatchVoting players={players} loading={loading} onVoteSuccess={refreshPlayers} />
            </TabsContent>
          </Tabs>
        </div>
        
        <Toaster />
      </div>
    </WalletProvider>
  );
};

export default TournamentHub;