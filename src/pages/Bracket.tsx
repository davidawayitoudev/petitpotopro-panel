import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { Trophy, Network, ChevronLeft, ChevronRight, ListOrdered, Medal, Loader2 } from 'lucide-react';
import { TeamAvatar } from '@/components/TeamAvatar';
import { api } from '@/lib/api'; 
import { useNavigate } from 'react-router-dom';


const MatchBox = ({ match, onClick }: { match: any, onClick?: () => void }) => {
  return (
    <div 
      className={`bg-white rounded-xl shadow-sm border border-gray-200 w-48 overflow-hidden shrink-0 relative ${match.isReal ? 'cursor-pointer hover:border-[#1e9647] hover:shadow-md transition-all' : ''}`}
      onClick={match.isReal ? onClick : undefined}
    >
      <div className="bg-gray-50 px-3 py-1.5 border-b border-gray-100 flex justify-between items-center">
        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">{match.time}</span>
      </div>
      
      <div className="flex flex-col">
        <div className={`flex items-center justify-between p-2 border-b border-gray-50 ${match.winner === 1 ? 'bg-green-50/50' : ''}`}>
          <div className="flex items-center gap-2">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] ${match.winner === 1 ? 'bg-[#1e9647] text-white' : 'bg-gray-100'}`}>⚽</div>
            <span className={`text-xs ${match.winner === 1 ? 'font-black text-gray-900' : 'font-medium text-gray-600'}`}>{match.team1}</span>
          </div>
          <span className={`text-sm font-bold ${match.winner === 1 ? 'text-[#1e9647]' : 'text-gray-400'}`}>
            {match.score1 !== null ? match.score1 : '-'}
          </span>
        </div>

        <div className={`flex items-center justify-between p-2 ${match.winner === 2 ? 'bg-green-50/50' : ''}`}>
          <div className="flex items-center gap-2">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] ${match.winner === 2 ? 'bg-[#1e9647] text-white' : 'bg-gray-100'}`}>⚽</div>
            <span className={`text-xs ${match.winner === 2 ? 'font-black text-gray-900' : 'font-medium text-gray-600'}`}>{match.team2}</span>
          </div>
          <span className={`text-sm font-bold ${match.winner === 2 ? 'text-[#1e9647]' : 'text-gray-400'}`}>
            {match.score2 !== null ? match.score2 : '-'}
          </span>
        </div>
      </div>
    </div>
  );
};

const Bracket = () => {
  const [activeTab, setActiveTab] = useState<'poules' | 'tableau'>('poules');
  
  const [poulesData, setPoulesData] = useState<any[]>([]);
  const [loadingPoules, setLoadingPoules] = useState(true);
  const [errorPoules, setErrorPoules] = useState<string | null>(null);
  
  const [tournamentData, setTournamentData] = useState({
    eighths: Array.from({ length: 8 }).map((_, i) => ({ id: `e${i}`, team1: "À définir", team2: "À définir", score1: null, score2: null, winner: null, time: "Bientôt", isReal: false })),
    quarters: Array.from({ length: 4 }).map((_, i) => ({ id: `q${i}`, team1: "À définir", team2: "À définir", score1: null, score2: null, winner: null, time: "Bientôt", isReal: false })),
    semis: Array.from({ length: 2 }).map((_, i) => ({ id: `s${i}`, team1: "À définir", team2: "À définir", score1: null, score2: null, winner: null, time: "Bientôt", isReal: false })),
    final: [{ id: "f1", team1: "À définir", team2: "À définir", score1: null, score2: null, winner: null, time: "Bientôt", isReal: false }]
  });

  const navigate = useNavigate();

  // Fonction pour naviguer directement avec le slug propre
  const navigateToMatch = (match: any) => {
    const home = match.team1 || 'equipe-1';
    const away = match.team2 || 'equipe-2';
    const cleanSlug = `${home}-vs-${away}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    navigate(`/match/${cleanSlug}`, { state: { matchId: match.id } });
  };

  useEffect(() => {
    const fetchPoules = async () => {
      try {
        setLoadingPoules(true);
        setErrorPoules(null);

        const [poulesRes, matchsRes, teamsRes] = await Promise.all([
          api.get('/poules'),
          api.get('/matchs'),
          api.get('/teams')
        ]);
        
        let rawData = [];
        if (Array.isArray(poulesRes.data)) {
            rawData = poulesRes.data;
        } else if (poulesRes.data && Array.isArray(poulesRes.data.data)) {
            rawData = poulesRes.data.data;
        } else {
            throw new Error("Format de donnée API invalide");
        }

        const allTeams = teamsRes.data || (teamsRes.data?.data ? teamsRes.data.data : []);

        const formattedPoules = rawData.map((poule: any) => ({
          name: poule['nom de la poule'] || poule.name ? 
                (String(poule['nom de la poule'] || poule.name).toUpperCase().includes('POULE') ? 
                 String(poule['nom de la poule'] || poule.name) : 
                 `Poule ${poule['nom de la poule'] || poule.name}`) 
                : 'Poule sans nom',
          
          teams: Array.isArray(poule.equipes) ? poule.equipes.map((equipe: any) => {
            const teamId = typeof equipe === 'string' ? equipe : equipe.id;
            const realTeam = allTeams.find((t: any) => t.id === teamId);
            
            if (realTeam) {
              const diffButs = (realTeam.butMarques || 0) - (realTeam.butConcedes || 0);
              return {
                name: realTeam.name || realTeam.nom || 'Équipe inconnue',
                logo: realTeam.logo,
                pts: realTeam.points || 0,
                j: realTeam.matchJoues || 0,
                diff: diffButs
              };
            }
            
            return {
              name: equipe.name || equipe.nom || 'Équipe inconnue',
              logo: equipe.logo,
              pts: equipe.points || equipe.pts || 0,
              j: equipe.matchJoues || equipe.j || 0,
              diff: equipe.diff || 0
            };
          }) : []
        }));

        setPoulesData(formattedPoules);

        // --- TRAITEMENT DES MATCHS POUR L'ARBRE FINAL ---
        const allMatchs = matchsRes.data || (matchsRes.data?.data ? matchsRes.data.data : []);
        
        const formatMatchBox = (m: any, defaultLabel: string) => {
          if (!m) return { id: Math.random().toString(), team1: defaultLabel, team2: defaultLabel, score1: null, score2: null, winner: null, time: "Bientôt", isReal: false };
          
          let winner = null;
          const homeId = m.home?.id || m.home;
          const awayId = m.away?.id || m.away;
          if (m.teamQualify) {
            if (m.teamQualify === homeId || m.teamQualify === m.home?.name || m.teamQualify === m.home?.nom) winner = 1;
            else if (m.teamQualify === awayId || m.teamQualify === m.away?.name || m.teamQualify === m.away?.nom) winner = 2;
          } else if (m.etat === 'TERMINER' || m.etat === 'FINISHED') {
             const s1 = m.scores?.home ?? 0;
             const s2 = m.scores?.away ?? 0;
             if (s1 > s2) winner = 1;
             else if (s2 > s1) winner = 2;
          }

          let dateStr = "Bientôt";
          if (m.date) {
            dateStr = new Date(m.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
          }

          return {
            id: m.id,
            team1: m.home?.name || m.home?.nom || defaultLabel,
            team2: m.away?.name || m.away?.nom || defaultLabel,
            score1: m.scores?.home !== undefined ? m.scores.home : null,
            score2: m.scores?.away !== undefined ? m.scores.away : null,
            winner,
            time: dateStr,
            isReal: true
          };
        };

        const eighths = allMatchs.filter((m: any) => m.type?.toUpperCase().includes('HUITI') || m.type?.toUpperCase().includes('8')).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const quarters = allMatchs.filter((m: any) => m.type?.toUpperCase().includes('QUART')).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const semis = allMatchs.filter((m: any) => m.type?.toUpperCase().includes('DEMI')).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const finals = allMatchs.filter((m: any) => m.type?.toUpperCase() === 'FINALE' || m.type?.toUpperCase() === 'FINAL');

        const eData = Array.from({ length: 8 }).map((_, i) => formatMatchBox(eighths[i], "À définir"));
        const qData = Array.from({ length: 4 }).map((_, i) => formatMatchBox(quarters[i], "À définir"));
        const sData = Array.from({ length: 2 }).map((_, i) => formatMatchBox(semis[i], "À définir"));
        const fData = Array.from({ length: 1 }).map((_, i) => formatMatchBox(finals[i], "À définir"));

        setTournamentData({ eighths: eData, quarters: qData, semis: sData, final: fData });
        
      } catch (error: any) {
        console.error("Erreur de chargement des poules", error);
        setErrorPoules(`Impossible de charger les phases de poule. (Détail pour le dev: Regardez la console)`);
      } finally {
        setLoadingPoules(false);
      }
    };

    fetchPoules();
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F7FE] font-sans">
      <Header showBack title="Le Tournoi" subtitle="Suivi de la compétition" />

      {/* Hero Section */}
      <div className="bg-[#1a2c38] px-4 pt-8 pb-6 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center mb-3 border border-white/20">
            <Medal className="w-8 h-8 text-yellow-400" />
          </div>
          <h1 className="text-2xl font-black text-white uppercase tracking-widest">Route vers la Finale</h1>
        </div>
      </div>

      {/* Sélecteur d'Onglets (Tabs) */}
      <div className="px-4 -mt-5 relative z-20 mb-6">
        <div className="bg-white p-1 rounded-2xl shadow-lg flex items-center">
          <button 
            onClick={() => setActiveTab('poules')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wide transition-all ${activeTab === 'poules' ? 'bg-[#1e9647] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <ListOrdered className="w-4 h-4" /> Phase de Poules
          </button>
          <button 
            onClick={() => setActiveTab('tableau')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wide transition-all ${activeTab === 'tableau' ? 'bg-[#1a2c38] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <Network className="w-4 h-4" /> Tableau Final
          </button>
        </div>
      </div>

      {/* VUE 1 : VRAIE PHASE DE POULES (CONNECTÉE À L'API) */}
      
      {activeTab === 'poules' && (
        <div className="px-4 pb-32 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {loadingPoules ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#1e9647] animate-spin mb-4" />
              <p className="text-gray-500 font-bold text-sm">Chargement des poules...</p>
            </div>
          ) : errorPoules ? (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center font-bold border border-red-100">
              {errorPoules}
            </div>
          ) : poulesData.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-gray-400 font-bold">Aucune poule n'a été créée pour le moment.</p>
            </div>
          ) : (
            poulesData.map((group, index) => (
              <div key={index} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                  <div className="w-2 h-6 bg-[#1e9647] rounded-full"></div>
                  <h3 className="font-black text-gray-900 uppercase tracking-widest">{group.name}</h3>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-[10px] text-gray-400 uppercase bg-white border-b border-gray-50">
                      <tr>
                        <th className="px-4 py-2 font-bold w-6">#</th>
                        <th className="px-2 py-2 font-bold">Équipe</th>
                        <th className="px-2 py-2 font-bold text-center">Pts</th>
                        <th className="px-2 py-2 font-bold text-center">J</th>
                        <th className="px-2 py-2 font-bold text-center">+/-</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* On trie les équipes par points avant de les afficher */}
                      {group.teams.sort((a: any, b: any) => b.pts - a.pts).map((team: any, idx: number) => (
                        <tr key={idx} className={`border-b border-gray-50 last:border-none ${idx < 2 ? 'bg-green-50/30' : ''}`}>
                          <td className="px-4 py-3 font-bold text-gray-400">
                            <span className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] ${idx < 2 ? 'bg-[#1e9647] text-white' : 'bg-gray-100 text-gray-500'}`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="px-2 py-3 font-bold text-gray-900">
                            <div className="flex items-center gap-2">
                              <TeamAvatar logoUrl={team.logo} name={team.name} size="w-5 h-5" textSize="text-[8px]" />
                              <span className="truncate max-w-[100px] inline-block">{team.name}</span>
                            </div>
                          </td>
                          <td className="px-2 py-3 font-black text-[#1a2c38] text-center">{team.pts}</td>
                          <td className="px-2 py-3 font-medium text-gray-500 text-center">{team.j}</td>
                          <td className="px-2 py-3 font-bold text-gray-600 text-center">{team.diff > 0 ? `+${team.diff}` : team.diff}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* VUE 2 : L'ARBRE (FAUSSES DONNÉES EN ATTENDANT LA SUITE) */}
      {activeTab === 'tableau' && (
        <div className="relative z-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-center mb-2 px-4">
            <div className="bg-white/80 backdrop-blur-md px-4 py-1.5 rounded-full shadow-sm text-[10px] font-bold text-gray-500 uppercase flex items-center gap-2 border border-gray-100">
              <ChevronLeft className="w-3 h-3" /> Glissez pour voir la finale <ChevronRight className="w-3 h-3" />
            </div>
          </div>

          <div className="overflow-x-auto pb-32 px-4 pt-4 no-scrollbar">
            <div className="flex gap-12 min-w-max pb-8 items-start">
              
              {/* Colonne 0 : Huitièmes de Finale */}
              <div className="flex flex-col gap-4 relative">
                <h3 className="text-center font-black text-gray-400 uppercase tracking-widest text-xs mb-2 absolute -top-8 w-full">Huitièmes</h3>
                {tournamentData.eighths.map((match, idx) => (
                  <div key={match.id} className="relative">
                    <MatchBox match={match} onClick={() => navigateToMatch(match)} />
                    <div className={`absolute -right-6 w-6 border-t-2 border-gray-300 ${idx % 2 === 0 ? 'top-1/2 border-r-2 h-[calc(50%+0.5rem)] rounded-tr-lg' : 'bottom-1/2 border-r-2 h-[calc(50%+0.5rem)] rounded-br-lg'}`}></div>
                  </div>
                ))}
              </div>

              {/* Colonne 1 : Quarts de Finale */}
              <div className="flex flex-col gap-[7rem] relative mt-12">
                <h3 className="text-center font-black text-gray-400 uppercase tracking-widest text-xs mb-2 absolute -top-20 w-full">Quarts</h3>
                {tournamentData.quarters.map((match, idx) => (
                  <div key={match.id} className="relative">
                    <div className="absolute -left-6 top-1/2 w-6 border-t-2 border-gray-300"></div>
                    <MatchBox match={match} onClick={() => navigateToMatch(match)} />
                    <div className={`absolute -right-6 w-6 border-t-2 border-gray-300 ${idx % 2 === 0 ? 'top-1/2 border-r-2 h-[calc(50%+3.5rem)] rounded-tr-lg' : 'bottom-1/2 border-r-2 h-[calc(50%+3.5rem)] rounded-br-lg'}`}></div>
                  </div>
                ))}
              </div>

              {/* Colonne 2 : Demi-Finales */}
              <div className="flex flex-col gap-[19rem] relative mt-[9rem]">
                <h3 className="text-center font-black text-blue-500 uppercase tracking-widest text-xs mb-2 absolute -top-[11rem] w-full">Demi-Finales</h3>
                {tournamentData.semis.map((match, idx) => (
                  <div key={match.id} className="relative">
                    <div className="absolute -left-6 top-1/2 w-6 border-t-2 border-gray-300"></div>
                    <MatchBox match={match} onClick={() => navigateToMatch(match)} />
                    <div className={`absolute -right-6 w-6 border-t-2 border-blue-300 ${idx % 2 === 0 ? 'top-1/2 border-r-2 h-[calc(50%+9.5rem)] rounded-tr-lg' : 'bottom-1/2 border-r-2 h-[calc(50%+9.5rem)] rounded-br-lg'}`}></div>
                  </div>
                ))}
              </div>

              {/* Colonne 3 : La Finale */}
              <div className="flex flex-col relative mt-[21rem]">
                <h3 className="text-center font-black text-yellow-500 uppercase tracking-widest text-xs mb-2 absolute -top-[23rem] w-full">La Finale</h3>
                <div className="relative scale-110 shadow-xl shadow-yellow-500/20 rounded-xl">
                   <div className="absolute -left-6 top-1/2 w-6 border-t-2 border-blue-300"></div>
                  <MatchBox match={tournamentData.final[0]} onClick={() => navigateToMatch(tournamentData.final[0])} />
                </div>
              </div>

              {/* Le Trophée (Vainqueur) */}
              <div className="flex flex-col items-center justify-center ml-4 mt-[21rem]">
                <div className="w-20 h-20 bg-gradient-to-br from-yellow-300 to-yellow-600 rounded-full flex items-center justify-center shadow-lg shadow-yellow-500/40 mb-3 border-4 border-white animate-pulse">
                  <Trophy className="w-10 h-10 text-white" />
                </div>
                <span className="font-black text-gray-900 uppercase tracking-widest text-sm bg-yellow-100 px-3 py-1 rounded-full text-yellow-800">Champion</span>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bracket;