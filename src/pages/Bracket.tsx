import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { Trophy, Network, ChevronLeft, ChevronRight, ListOrdered, Medal, Loader2 } from 'lucide-react';
import { TeamAvatar } from '@/components/TeamAvatar';
import { api } from '@/lib/api'; 
import { useNavigate } from 'react-router-dom';

const TrophyConfetti = () => {
  const colors = ['#eab308', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899'];
  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none z-0">
      <style>{`
        @keyframes confetti-pop {
          0% { transform: translate(0, 0) scale(0) rotate(0deg); opacity: 0; }
          15% { transform: translate(calc(var(--tx) * 0.15), calc(var(--ty) * 0.15)) scale(1) rotate(45deg); opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) scale(0.5) rotate(720deg); opacity: 0; }
        }
        .confetti-particle {
          position: absolute;
          top: 50%;
          left: 50%;
          animation: confetti-pop 2.5s infinite cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
      `}</style>
      {[...Array(24)].map((_, i) => {
        const angle = i * 15 * (Math.PI / 180);
        const distance = i % 2 === 0 ? 90 : 140;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance - 30; // Légère inclinaison vers le haut
        
        return (
          <div
            key={i}
            className="confetti-particle"
            style={{
              width: i % 3 === 0 ? '8px' : '6px',
              height: i % 3 === 0 ? '8px' : '12px',
              backgroundColor: colors[i % colors.length],
              borderRadius: i % 3 === 0 ? '50%' : '2px',
              animationDelay: `${(i % 5) * 0.4}s`,
              '--tx': `${tx}px`,
              '--ty': `${ty}px`
            } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
};

const MatchBox = ({ match, onClick }: { match: any, onClick?: () => void }) => {
  return (
    <div 
      className={`bg-white rounded-xl shadow-sm border border-gray-200 w-48 h-[104px] flex flex-col overflow-hidden shrink-0 relative z-10 ${match.isReal ? 'cursor-pointer hover:border-[hsl(var(--primary))] hover:shadow-md transition-all' : ''}`}
      onClick={match.isReal ? onClick : undefined}
    >
      <div className="bg-gray-50 px-3 py-1 border-b border-gray-100 flex justify-between items-center shrink-0">
        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">{match.time}</span>
      </div>
      
      <div className="flex flex-col flex-1">
        <div className={`flex items-center justify-between px-2 py-1.5 flex-1 border-b border-gray-50 ${match.winner === 1 ? 'bg-green-50/50' : ''}`}>
          <div className="flex items-center gap-2">
            {match.team1 === "À définir" ? (
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] ${match.winner === 1 ? 'bg-[hsl(var(--primary))] text-white' : 'bg-gray-100'}`}>⚽</div>
            ) : (
              <TeamAvatar logoUrl={match.logo1} name={match.team1} size="w-5 h-5" textSize="text-[8px]" />
            )}
            <span className={`text-xs truncate max-w-[100px] ${match.winner === 1 ? 'font-black text-gray-900' : 'font-medium text-gray-600'}`}>{match.team1}</span>
          </div>
          <span className={`text-sm font-bold ${match.winner === 1 ? 'text-[hsl(var(--primary))]' : 'text-gray-400'}`}>
            {match.score1 !== null ? match.score1 : '-'}
          </span>
        </div>

        <div className={`flex items-center justify-between px-2 py-1.5 flex-1 ${match.winner === 2 ? 'bg-green-50/50' : ''}`}>
          <div className="flex items-center gap-2">
            {match.team2 === "À définir" ? (
              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[8px] ${match.winner === 2 ? 'bg-[hsl(var(--primary))] text-white' : 'bg-gray-100'}`}>⚽</div>
            ) : (
              <TeamAvatar logoUrl={match.logo2} name={match.team2} size="w-5 h-5" textSize="text-[8px]" />
            )}
            <span className={`text-xs truncate max-w-[100px] ${match.winner === 2 ? 'font-black text-gray-900' : 'font-medium text-gray-600'}`}>{match.team2}</span>
          </div>
          <span className={`text-sm font-bold ${match.winner === 2 ? 'text-[hsl(var(--primary))]' : 'text-gray-400'}`}>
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
    eighths: Array.from({ length: 8 }).map((_, i) => ({ id: `e${i}`, team1: "À définir", team2: "À définir", logo1: null, logo2: null, score1: null, score2: null, winner: null, time: "Bientôt", isReal: false })),
    quarters: Array.from({ length: 4 }).map((_, i) => ({ id: `q${i}`, team1: "À définir", team2: "À définir", logo1: null, logo2: null, score1: null, score2: null, winner: null, time: "Bientôt", isReal: false })),
    semis: Array.from({ length: 2 }).map((_, i) => ({ id: `s${i}`, team1: "À définir", team2: "À définir", logo1: null, logo2: null, score1: null, score2: null, winner: null, time: "Bientôt", isReal: false })),
    final: [{ id: "f1", team1: "À définir", team2: "À définir", logo1: null, logo2: null, score1: null, score2: null, winner: null, time: "Bientôt", isReal: false }]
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
          if (!m) return { id: Math.random().toString(), team1: defaultLabel, team2: defaultLabel, logo1: null, logo2: null, score1: null, score2: null, winner: null, time: "Bientôt", isReal: false };
          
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
            logo1: m.home?.logo || null,
            logo2: m.away?.logo || null,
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
        setErrorPoules(`Impossible de charger les phases de poule. (Détail pour le dev: Regardez la console)`);
      } finally {
        setLoadingPoules(false);
      }
    };

    fetchPoules();
  }, []);

  return (
    <div className="min-h-screen bg-background font-sans">
      <Header showBack title="Le Tournoi" subtitle="Suivi de la compétition" />

      {/* Hero Section */}
      <div className="bg-primary px-4 pt-8 pb-6 text-center relative overflow-hidden">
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
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wide transition-all ${activeTab === 'poules' ? 'bg-[hsl(var(--primary))] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <ListOrdered className="w-4 h-4" /> Phase de Poules
          </button>
          <button 
            onClick={() => setActiveTab('tableau')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-wide transition-all ${activeTab === 'tableau' ? 'bg-primary text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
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
              <Loader2 className="w-8 h-8 text-[hsl(var(--primary))] animate-spin mb-4" />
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
                  <div className="w-2 h-6 bg-[hsl(var(--primary))] rounded-full"></div>
                  <h3 className="font-black text-gray-900 uppercase tracking-widest">{group.name}</h3>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-[10px] text-gray-400 uppercase bg-white border-b border-gray-50">
                      <tr>
                        <th className="px-4 py-2 font-bold w-6">#</th>
                        <th className="px-2 py-2 font-bold">Équipe</th>
                      <th className="px-2 py-2 font-bold text-center">MJ</th>
                      <th className="px-2 py-2 font-bold text-center">Diff</th>
                      <th className="px-2 py-2 font-bold text-center text-green-700">Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* On trie les équipes par points avant de les afficher */}
                      {group.teams.sort((a: any, b: any) => b.pts - a.pts).map((team: any, idx: number) => (
                        <tr key={idx} className={`border-b border-gray-50 last:border-none ${idx < 2 ? 'bg-green-50/30' : ''}`}>
                          <td className="px-4 py-3 font-bold text-gray-400">
                            <span className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] ${idx < 2 ? 'bg-[hsl(var(--primary))] text-white' : 'bg-gray-100 text-gray-500'}`}>
                              {idx + 1}
                            </span>
                          </td>
                          <td className="px-2 py-3 font-bold text-gray-900">
                            <div className="flex items-center gap-2">
                              <TeamAvatar logoUrl={team.logo} name={team.name} size="w-5 h-5" textSize="text-[8px]" />
                              <span className="truncate max-w-[100px] inline-block">{team.name}</span>
                            </div>
                          </td>
                          <td className="px-2 py-3 font-medium text-gray-500 text-center">{team.j}</td>
                          <td className="px-2 py-3 font-bold text-gray-600 text-center">{team.diff > 0 ? `+${team.diff}` : team.diff}</td>
                        <td className="px-2 py-3 font-black text-green-700 text-center">{team.pts}</td>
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
          {(() => {
            const finalMatch = tournamentData.final[0];
            let championName = "À définir";
            if (finalMatch.winner === 1) championName = finalMatch.team1;
            else if (finalMatch.winner === 2) championName = finalMatch.team2;
            let championLogo = null;
            if (finalMatch.winner === 1) {
              championName = finalMatch.team1;
              championLogo = finalMatch.logo1;
            } else if (finalMatch.winner === 2) {
              championName = finalMatch.team2;
              championLogo = finalMatch.logo2;
            }
            
            return (
              <>
          <div className="flex justify-center mb-2 px-4">
            <div className="bg-white/80 backdrop-blur-md px-4 py-1.5 rounded-full shadow-sm text-[10px] font-bold text-gray-500 uppercase flex items-center gap-2 border border-gray-100">
              <ChevronLeft className="w-3 h-3" /> Glissez pour voir la finale <ChevronRight className="w-3 h-3" />
            </div>
          </div>

          <div className="overflow-x-auto pb-32 px-4 pt-12 no-scrollbar">
            <div className="flex gap-12 min-w-max pb-8 items-start">
              
              {/* Colonne 0 : Huitièmes de Finale */}
              <div className="flex flex-col gap-[16px] relative">
                <h3 className="text-center font-black text-gray-400 uppercase tracking-widest text-xs absolute -top-[32px] w-full">Huitièmes</h3>
                {tournamentData.eighths.map((match, idx) => (
                  <div key={match.id} className="relative">
                    <MatchBox match={match} onClick={() => navigateToMatch(match)} />
                    <div className={`absolute -right-6 w-6 border-gray-300 z-0 ${idx % 2 === 0 ? 'top-[50%] border-r-2 border-t-2 h-[60px] rounded-tr-lg' : 'bottom-[50%] border-r-2 border-b-2 h-[60px] rounded-br-lg'}`}></div>
                  </div>
                ))}
              </div>

              {/* Colonne 1 : Quarts de Finale */}
              <div className="flex flex-col gap-[136px] relative mt-[60px]">
                <h3 className="text-center font-black text-gray-400 uppercase tracking-widest text-xs absolute -top-[92px] w-full">Quarts</h3>
                {tournamentData.quarters.map((match, idx) => (
                  <div key={match.id} className="relative">
                    <div className="absolute -left-6 top-[50%] w-6 border-t-2 border-gray-300 z-0"></div>
                    <MatchBox match={match} onClick={() => navigateToMatch(match)} />
                    <div className={`absolute -right-6 w-6 border-gray-300 z-0 ${idx % 2 === 0 ? 'top-[50%] border-r-2 border-t-2 h-[120px] rounded-tr-lg' : 'bottom-[50%] border-r-2 border-b-2 h-[120px] rounded-br-lg'}`}></div>
                  </div>
                ))}
              </div>

              {/* Colonne 2 : Demi-Finales */}
              <div className="flex flex-col gap-[376px] relative mt-[180px]">
                <h3 className="text-center font-black text-blue-500 uppercase tracking-widest text-xs absolute -top-[212px] w-full">Demi-Finales</h3>
                {tournamentData.semis.map((match, idx) => (
                  <div key={match.id} className="relative">
                    <div className="absolute -left-6 top-[50%] w-6 border-t-2 border-gray-300 z-0"></div>
                    <MatchBox match={match} onClick={() => navigateToMatch(match)} />
                    <div className={`absolute -right-6 w-6 border-blue-300 z-0 ${idx % 2 === 0 ? 'top-[50%] border-r-2 border-t-2 h-[240px] rounded-tr-lg' : 'bottom-[50%] border-r-2 border-b-2 h-[240px] rounded-br-lg'}`}></div>
                  </div>
                ))}
              </div>

              {/* Colonne 3 : La Finale */}
              <div className="flex flex-col relative mt-[420px]">
                <h3 className="text-center font-black text-yellow-500 uppercase tracking-widest text-xs absolute -top-[452px] w-full">La Finale</h3>
                <div className="relative shadow-xl shadow-yellow-500/20 rounded-xl">
                   <div className="absolute -left-6 top-[50%] w-6 border-t-2 border-blue-300 z-0"></div>
                   <div className="absolute -right-6 top-[50%] w-6 border-t-2 border-yellow-400 z-0"></div>
                  <MatchBox match={tournamentData.final[0]} onClick={() => navigateToMatch(tournamentData.final[0])} />
                </div>
              </div>

              {/* Le Trophée (Vainqueur) */}
              <div className="flex flex-col items-center justify-center ml-2 mt-[412px] h-[120px] relative">
                <TrophyConfetti />
                <div className="w-24 h-24 bg-gradient-to-br from-yellow-300 to-yellow-600 rounded-full flex items-center justify-center shadow-lg shadow-yellow-500/40 border-4 border-white animate-pulse relative z-10">
                  <Trophy className="w-12 h-12 text-white" />
                </div>
                <div className="flex items-center gap-2 bg-yellow-100 px-4 py-1.5 rounded-full border border-yellow-300 shadow-sm relative z-20 -mt-3 max-w-[200px]">
                  {championName !== "À définir" && (
                    <TeamAvatar logoUrl={championLogo} name={championName} size="w-5 h-5 shrink-0" textSize="text-[8px]" />
                  )}
                  <span className="font-black text-yellow-800 uppercase tracking-widest text-[11px] truncate">
                    {championName !== "À définir" ? championName : "Champion"}
                  </span>
                </div>
              </div>

            </div>
          </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default Bracket;