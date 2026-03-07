import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import Header from "@/components/Header";
import { WalletProvider } from "@/contexts/WalletContext";
import { Loader2, Calendar, Trophy, Users, Star, LayoutGrid, Network, ShieldCheck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { TeamAvatar } from "@/components/TeamAvatar";
import MatchVoting from "@/components/MatchVoting"; 

const TournamentHub = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("news");

  const [informations, setInformations] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [poules, setPoules] = useState<any[]>([]);
  const [arbitres, setArbitres] = useState<any[]>([]);
  const [players, setPlayers] = useState<any[]>([]);
  
  // Nouveau State pour stocker le dernier match terminé (pour le vote)
  const [latestFinishedMatch, setLatestFinishedMatch] = useState<any>(null);

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        // On rajoute la requête pour récupérer les matchs afin de trouver le dernier match terminé
        const [resInfos, resTeams, resPoules, resArbitres, resPlayers, resMatchs] = await Promise.allSettled([
          api.get('/infos'),
          api.get('/teams'),
          api.get('/poules'),
          api.get('/arbitres/search').catch(() => api.get('/arbitres')),
          api.get('/players'),
          api.get('/matchs') // Fetch des matchs
        ]);

        if (resInfos.status === 'fulfilled' && resInfos.value.data) {
          const mappedInfos = resInfos.value.data.map((info: any) => ({
            id: info.id,
            title: info['titre de la Info'] || 'Sans titre',
            content: info['description de la Info'] || '',
            image_url: info.image,
            created_at: info.createdAt || new Date().toISOString()
          }));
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

        if (resPlayers.status === 'fulfilled' && resPlayers.value.data) {
          setPlayers(resPlayers.value.data);
        }

        // Logique pour isoler le dernier match terminé
        if (resMatchs.status === 'fulfilled' && resMatchs.value.data) {
          const matches = resMatchs.value.data;
          const finishedMatches = matches.filter((m: any) => m.etat === 'TERMINE');
          // On trie du plus récent au plus ancien
          finishedMatches.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
          
          if (finishedMatches.length > 0) {
            setLatestFinishedMatch(finishedMatches[0]);
          }
        }

      } catch (error) {
        console.error('Erreur globale du Fetch:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);

  const sortedTeams = [...teams].sort((a, b) => (b.points || 0) - (a.points || 0));
  // On trie les joueurs par nombre de buts pour les stats globales
  const topScorers = [...players].sort((a, b) => (b.buts || 0) - (a.buts || 0));

  return (
    <WalletProvider>
      <div className="min-h-screen bg-[#f8f9fa] pb-24 font-sans">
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
            <TabsList className="w-full flex justify-start overflow-x-auto no-scrollbar bg-transparent gap-2 h-auto mb-6 p-0">
              {[
                { id: 'news', label: 'Actualités', icon: LayoutGrid },
                { id: 'poules', label: 'Classement', icon: LayoutGrid },
                { id: 'teams', label: 'Équipes & Arbitres', icon: Users },
                { id: 'votes', label: 'Votes & Joueurs', icon: Star },
                { id: 'knockout', label: 'Phases Finales', icon: Network },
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
                          <TeamAvatar logoUrl={arb.avatar} name={arb['nom de la Arbitre'] || 'Arbitre'} size="w-10 h-10" />
                          <div className="flex flex-col">
                            <span className="font-bold text-xs leading-tight">{arb['nom de la Arbitre']}</span>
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
              <div className="bg-orange-500 text-white rounded-3xl p-6 shadow-lg mb-6 text-center">
                <Star className="w-10 h-10 mx-auto mb-2 fill-white opacity-90" />
                <h3 className="font-black text-xl uppercase italic">Homme du Match</h3>
                <p className="text-xs mt-1 text-orange-100">Votez pour le meilleur joueur de la dernière rencontre !</p>
              </div>

              {/* MODULE DE VOTE INTÉGRÉ ICI (Pour le dernier match terminé) */}
              {latestFinishedMatch ? (
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-3 px-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Dernier Match : {latestFinishedMatch.home?.name} vs {latestFinishedMatch.away?.name}</span>
                  </div>
                  <MatchVoting 
                    matchId={latestFinishedMatch.id} 
                    homeTeamId={latestFinishedMatch.home?.id || latestFinishedMatch.home} 
                    awayTeamId={latestFinishedMatch.away?.id || latestFinishedMatch.away} 
                    matchStatus="finished" 
                  />
                </div>
              ) : (
                <div className="text-center py-8 bg-gray-50 rounded-3xl border border-dashed border-gray-200 mb-8">
                  <p className="text-gray-500 text-sm font-medium">Aucun vote ouvert pour le moment.</p>
                  <p className="text-xs text-gray-400 mt-1">Les votes s'activeront à la fin du prochain match.</p>
                </div>
              )}

              {/* CLASSEMENT DES JOUEURS (Top Buteurs/Passeurs) */}
              <h3 className="font-black uppercase italic text-gray-800 mb-4 flex items-center gap-2 mt-8">
                <Trophy className="w-5 h-5 text-green-600" /> Stats Globales
              </h3>
              
              {loading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-green-600" /></div>
              ) : (
                <div className="space-y-3">
                  {topScorers.length > 0 ? topScorers.map((player, idx) => (
                    <div key={player.id || idx} className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className={`font-black w-4 text-center text-sm ${idx < 3 ? 'text-orange-500' : 'text-gray-400'}`}>{idx + 1}</span>
                        <TeamAvatar logoUrl={player.avatar} name={player.lastname || 'Joueur'} size="w-10 h-10" />
                        <div>
                          <h4 className="font-bold text-sm text-gray-900">{player.firstname} <span className="uppercase">{player.lastname}</span></h4>
                          <p className="text-[10px] text-gray-500 font-bold">
                            ⚽ {player.buts || 0} Buts | 🎯 {player.passes || 0} Passes
                          </p>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed text-gray-400 text-sm">Aucun joueur trouvé.</div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* ONGLET 5 : PHASES FINALES */}
            <TabsContent value="knockout" className="animate-in fade-in duration-300">
               <div className="text-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed">
                  <Network className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-400 font-medium text-sm">Arbre de la phase finale bientôt disponible.</p>
               </div>
            </TabsContent>

          </Tabs>
        </div>
      </div>
    </WalletProvider>
  );
};

export default TournamentHub;