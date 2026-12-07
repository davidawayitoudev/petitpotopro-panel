// AdminMatches.tsx - Version avec useAdminToast()
import { useState, useEffect } from "react";
import {
  Plus, Edit, Trash2, Play, Clock, CheckCircle,
  Search, Grid3x3, List, ChevronLeft, ChevronRight,
  Trophy, AlertCircle, Calendar, MapPin, Activity,
  Maximize2, Minimize2, Eye, Radio, Ticket, Loader
} from "lucide-react";
import matchService from "@/api/services/matchService";
import { LoadingData } from "@/components/ui/LoadingData";
import { useMatches } from "@/hooks/useAdminQueries";
import betService from "@/api/services/betService";
import { EventType, Match, MatchDisplay, MatchState } from "@/data/models/Match";
import { CreateBetDTO, getCategoryLabel, getOrderedBetOdds } from "@/data/models/Bet";
import MatchForm from "./components/matchs/MatchForm";
import DeleteMatchModal from "./components/matchs/DeleteMatchModal";
import BetFormModal from "./components/bets/BetForm.tsx";
import ViewMatchDialog from "./components/matchs/ViewMatchDialog";
import LiveMatchControl from "./components/matchs/LiveMatchControl";
import { useAdminToast } from "@/components/ui/AdminToast";
import { useWebSocket } from "@/contexts/WebSocketContext.tsx";
import { useTournament } from "@/contexts/TournamentContext";
import { useGenerateTournamentMatches } from "@/hooks/useGroups";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { can } from "@/auth/permissions";
import { StatCard, StatsGrid } from "@/components/admin/StatCard";

const statusConfig = {
  [MatchState.EN_COURS]: {
    label: "En cours",
    icon: Play,
    color: "text-green-600 bg-green-50 border-green-200",
    dot: "bg-green-500 animate-pulse",
  },
  [MatchState.TERMINER]: {
    label: "Terminé",
    icon: CheckCircle,
    color: "text-gray-600 bg-gray-50 border-gray-200",
    dot: "bg-gray-400",
  },
  [MatchState.A_VENIR]: {
    label: "À venir",
    icon: Clock,
    color: "text-blue-600 bg-blue-50 border-blue-200",
    dot: "bg-blue-400",
  },
};

const EMPTY_MATCHES: MatchDisplay[] = [];

const getMatchBetSummaries = (match: MatchDisplay) =>
  (match.bets ?? match.availableBets ?? []).map((bet) => {
    return {
      id: bet.id,
      category: getCategoryLabel(bet.category),
      isActive: bet.isActive,
      odds: getOrderedBetOdds(bet.category, bet.odds),
    };
  });

const AdminMatches = () => {
  const { activeTournoi, activeOrganization } = useTournament();
  const { role } = useAdminAuth();
  const effectiveTournoiId = activeTournoi?.id;
  const effectiveOrganizationId = activeTournoi?.id === effectiveTournoiId
    ? activeTournoi.organizationId || activeTournoi.organization?.id || activeOrganization?.id
    : activeOrganization?.id;

  const { data: matchesData = EMPTY_MATCHES, isLoading, isError, error, refetch } =
    useMatches(effectiveTournoiId, effectiveOrganizationId);
  const [matches, setMatches] = useState<MatchDisplay[]>(matchesData);
  const [filteredMatches, setFilteredMatches] = useState<MatchDisplay[]>([]);
  
  const toast = useAdminToast(); // ✅ Utilisation de useAdminToast
  const generateMatches = useGenerateTournamentMatches();
  const { isConnected, matchesById, subscribeMatch, subscribeTournament, startMatch } = useWebSocket();
  const [liveMatchId, setLiveMatchId] = useState<string | null>(null);
  const [showLiveControl, setShowLiveControl] = useState(false);

  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [filterStatus, setFilterStatus] = useState<MatchState | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState<MatchDisplay | null>(null);
  const [matchToView, setMatchToView] = useState<MatchDisplay | null>(null);
  const [formTitle, setFormTitle] = useState("");

  // Modal de création de bet
  const [showBetModal, setShowBetModal] = useState(false);
  const [betTargetMatch, setBetTargetMatch] = useState<MatchDisplay | null>(null);

  const itemsPerPage = viewMode === "list" ? 5 : 6;

  useEffect(() => { setMatches(matchesData); }, [matchesData]);
  useEffect(() => { filterMatches(); }, [matches, filterStatus, searchQuery]);

  useEffect(() => {
    setMatches((current) => current.map((match) => {
      const update = matchesById[match.id];
      if (!update) return match;
      return {
        ...match,
        ...update,
        scoreText: update.scores
          ? `${update.scores.home} - ${update.scores.away}`
          : match.scoreText,
      };
    }));
  }, [matchesById]);

  useEffect(() => {
    const matchIds = matchesData.map((match) => match.id);
    const unsubscribeMatches = subscribeMatch(matchIds);
    const unsubscribeTournament = effectiveTournoiId
      ? subscribeTournament([effectiveTournoiId])
      : () => undefined;
    return () => {
      unsubscribeMatches();
      unsubscribeTournament();
    };
  }, [matchesData, effectiveTournoiId, subscribeMatch, subscribeTournament]);

  const handleMatchUpdate = (updatedMatch: Match) => {
    setMatches(prev =>
      prev.map(m =>
        m.id === updatedMatch.id
          ? {
              ...m,
              scores: updatedMatch.scores,
              scoreText: updatedMatch.scores
                ? `${updatedMatch.scores.home} - ${updatedMatch.scores.away}`
                : m.scoreText,
              etat: updatedMatch.etat ?? m.etat,
            }
          : m
      )
    );
  };

  const handleLiveControl = (match: MatchDisplay) => {
    setLiveMatchId(match.id);
    setShowLiveControl(true);
  };

  const handleStartMatch = (matchId: string) => {
    if (!isConnected) { 
      toast.error('WebSocket non connecté'); 
      return; 
    }
    startMatch(matchId);
    toast.success('Match démarré avec succès');
  };

  // Ouvrir le modal bet
  const handleOpenBetModal = (match: MatchDisplay) => {
    const check = betService.canCreateBetForMatch(match as unknown as Match);
    if (!check.allowed) {
      toast.error(check.reason ?? 'Impossible de créer un bet pour ce match.');
      return;
    }
    setBetTargetMatch(match);
    setShowBetModal(true);
  };

  const handleBetSubmit = async (bets: CreateBetDTO[]) => {
    if (!betTargetMatch || bets.length === 0) return;
    if (role !== "SUPER_ADMIN" && (!effectiveOrganizationId || !effectiveTournoiId)) {
      toast.error('Impossible de déterminer l’organisation et le tournoi du match.');
      return;
    }

    const results = {
      success: [] as string[],
      exists: [] as string[],
      error: [] as string[],
    };

    try {
      // Créer chaque bet individuellement
      for (const bet of bets) {
        try {
          if (role === "SUPER_ADMIN") {
            await betService.createBet(bet, betTargetMatch as unknown as Match);
          } else {
            await betService.createOrganizationMatchBet(
              effectiveOrganizationId!,
              effectiveTournoiId!,
              betTargetMatch.id,
              bet,
              betTargetMatch as unknown as Match,
            );
          }
          results.success.push(getCategoryLabel(bet.category));
        } catch (error: any) {
          // Vérifier si c'est une erreur de conflit (bet déjà existant)
          if (error?.response?.status === 409) {
            results.exists.push(getCategoryLabel(bet.category));
          } else {
            results.error.push(getCategoryLabel(bet.category));
          }
          console.error(`Erreur création bet ${bet.category}:`, error);
        }
      }

      // Construire le message de résumé
      const totalCreated = results.success.length;
      const totalExists = results.exists.length;
      const totalErrors = results.error.length;

      if (totalCreated > 0) {
        let msg = `${totalCreated} bet(s) créé(s) avec succès`;
        if (totalExists > 0) msg += ` · ${totalExists} déjà existant(s)`;
        if (totalErrors > 0) msg += ` · ${totalErrors} erreur(s)`;
        toast.success(msg);

        // Fermer le modal et recharger
        setShowBetModal(false);
        setBetTargetMatch(null);
        await loadMatches();
      } else if (totalExists > 0 && totalCreated === 0) {
        toast.error(`Tous les bets (${totalExists}) existent déjà pour ce match`);
      } else {
        toast.error("Échec de la création des bets");
      }

    } catch (error) {
      console.error("Erreur lors de la création multiple:", error);
      toast.error("Erreur lors de la création des bets");
    }
  };

  const loadMatches = () => refetch();

  const handleGenerateMatches = async () => {
    if (!effectiveTournoiId) return;
    try {
      await generateMatches.mutateAsync(effectiveTournoiId);
      toast.success('Le calendrier des matchs a été généré ou existait déjà.');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Impossible de générer le calendrier des matchs.');
    }
  };

  const filterMatches = () => {
    let filtered = [...matches];
    
    // Filtrer par statut
    if (filterStatus !== "all") filtered = filtered.filter(m => m.etat === filterStatus);
    
    // Filtrer par recherche
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(m =>
        m.homeName.toLowerCase().includes(q) ||
        m.awayName.toLowerCase().includes(q) ||
        m.lieu.toLowerCase().includes(q)
      );
    }

    // 🔥 TRIER LES MATCHS TERMINÉS PAR DATE DÉCROISSANTE (du plus récent au plus ancien)
    if (filterStatus === MatchState.TERMINER) {
      filtered.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateB - dateA; // Décroissant : du plus récent au plus ancien
      });
    } else {
      // Pour les autres statuts, tri par date croissante (optionnel)
      filtered.sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return dateA - dateB;
      });
    }

    setFilteredMatches(filtered);
    setCurrentPage(1);
  };

  const paginatedMatches = filteredMatches.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const expandedMatchData = matches.find((match) => match.id === expandedMatch);
  const expandedMatchBets = expandedMatchData ? getMatchBetSummaries(expandedMatchData) : [];
  const totalPages = Math.ceil(filteredMatches.length / itemsPerPage);
  const toggleExpand = (id: string) => setExpandedMatch(expandedMatch === id ? null : id);

  const handleCreate = () => { 
    setSelectedMatch(null); 
    setFormTitle("Nouveau match"); 
    setShowForm(true); 
  };
  
  const handleEdit = (match: MatchDisplay) => { 
    setSelectedMatch(match); 
    setFormTitle("Modifier le match"); 
    setShowForm(true); 
  };
  
  const handleDelete = (match: MatchDisplay) => { 
    setSelectedMatch(match); 
    setShowDeleteModal(true); 
  };

  const handleFormSubmit = async (data: any) => {
    try {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de ce match.');
      }
      if (selectedMatch) {
        await matchService.updateOrganizationTournamentMatch(
          effectiveOrganizationId,
          effectiveTournoiId,
          data,
        );
        toast.success('Match modifié avec succès');
      } else {
        await matchService.createOrganizationTournamentMatch(
          effectiveOrganizationId,
          effectiveTournoiId,
          data,
        );
        toast.success('Match créé avec succès');
      }
      await loadMatches();
      setShowForm(false);
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de l\'opération');
      console.error(error);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedMatch) return;
    try {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de ce match.');
      }
      await matchService.deleteOrganizationTournamentMatch(
        effectiveOrganizationId,
        effectiveTournoiId,
        selectedMatch.id,
      );
      await loadMatches();
      setShowDeleteModal(false);
      toast.success(`Match "${selectedMatch.homeName} vs ${selectedMatch.awayName}" supprimé avec succès`);
      setSelectedMatch(null);
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la suppression');
      console.error(error);
    }
  };

  const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const formatTime = (date: string | Date) =>
    new Date(date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  const stats = matchService.calculateGlobalStats(matches);

  // ── LIST VIEW ──
  const ListView = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50/50">
            <tr>
              {["Match", "Score", "Date", "Statut", "Actions"].map((h, i) => (
                <th key={h} className={`py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider ${i === 4 ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {paginatedMatches.map((match) => {
              const cfg = statusConfig[match.etat || MatchState.A_VENIR];
              return (
                <tr key={match.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {[{ logo: match.homeLogo, name: match.homeName }, { logo: match.awayLogo, name: match.awayName }].map((t, i) => (
                          <div key={i} className="w-8 h-8 rounded-full bg-[hsl(var(--primary))]/10 flex items-center justify-center border-2 border-white">
                            {t.logo
                              ? <img src={t.logo} alt={t.name} className="w-6 h-6 object-contain" />
                              : <span className="text-xs font-bold text-[hsl(var(--primary))]">{t.name.charAt(0)}</span>
                            }
                          </div>
                        ))}
                      </div>
                      <div>
                        <p className="font-semibold text-[#1E293B]">{match.homeName} vs {match.awayName}</p>
                        {(match.bets?.length ?? match.availableBets?.length ?? 0) > 0 && (
                          <p className="mt-1 text-xs text-gray-500">
                            {match.bets?.length ?? match.availableBets?.length} marché(s) associé(s)
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    {match.etat !== MatchState.A_VENIR
                      ? <span className="text-lg font-bold text-[#1E293B]">{match.scoreText}</span>
                      : <span className="text-sm text-gray-400">—</span>
                    }
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-sm text-[#1E293B]">{formatDate(match.date)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{formatTime(match.date)}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${cfg.color}`}>
                      <cfg.icon className="w-3 h-3" />
                      {cfg.label}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {match.etat === MatchState.A_VENIR && (
                        <>
                          <button
                            onClick={() => handleStartMatch(match.id)}
                            disabled={!isConnected}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors disabled:opacity-50"
                            title="Démarrer le match"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenBetModal(match)}
                            className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors"
                            title="Créer un bet"
                          >
                            <Ticket className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {match.etat === MatchState.EN_COURS && (
                        <button
                          onClick={() => handleLiveControl(match)}
                          disabled={!isConnected}
                          className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors animate-pulse disabled:opacity-50"
                          title="Contrôle en direct"
                        >
                          <Radio className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => setMatchToView(match)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors" title="Voir le match">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleEdit(match)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors" title="Modifier">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(match)} className="p-2 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors" title="Supprimer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {expandedMatch && (
        <div className="border-t border-gray-100 bg-gray-50/50 p-6">
          {expandedMatchData?.events?.length ? (
            <div className="mb-5">
              <h4 className="text-sm font-semibold text-[#1E293B] mb-3 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[hsl(var(--primary))]" /> Événements du match
              </h4>
              <div className="space-y-2">
                {expandedMatchData.events.map((event, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-sm">
                    <span className="w-12 text-gray-400">{event.minute}'</span>
                    <span className={`w-2 h-2 rounded-full ${event.type === EventType.BUT ? 'bg-green-500' : 'bg-yellow-500'}`} />
                    <span className="text-gray-700">{event.player}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          <div>
            <h4 className="text-sm font-semibold text-[#1E293B] mb-3 flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[hsl(var(--primary))]" />
              Marchés associés ({expandedMatchBets.length})
            </h4>
            {expandedMatchBets.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {expandedMatchBets.map((bet) => (
                  <div key={bet.id} className="rounded-lg border border-gray-200 bg-white p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-gray-900">{bet.category}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${bet.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                        {bet.isActive ? "Actif" : "Inactif"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {bet.odds.map(({ key, value }) => (
                        <span key={key} className="rounded bg-gray-50 px-2 py-1 text-xs text-gray-600">
                          {key}: <strong>{value.toFixed(2)}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">Aucun marché associé à ce match</p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // ── GRID VIEW ──
  const GridView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {paginatedMatches.map((match) => {
        const cfg = statusConfig[match.etat || MatchState.A_VENIR];
        const isExpanded = expandedMatch === match.id;
        const matchBets = getMatchBetSummaries(match);
        return (
          <div key={match.id} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.color}`}>{cfg.label}</span>
                  {match.pouleName && (
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Poule {match.pouleName}</span>
                  )}
                  {matchBets.length > 0 && (
                    <span className="text-xs text-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10 px-2 py-0.5 rounded-full">
                      {matchBets.length} marché(s)
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setMatchToView(match)}
                  title="Voir le match"
                  aria-label={`Voir ${match.homeName} contre ${match.awayName}`}
                  className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[hsl(var(--primary))]"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button onClick={() => toggleExpand(match.id)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[hsl(var(--primary))]">
                  {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between mb-4">
                {[{ logo: match.homeLogo, name: match.homeName }, null, { logo: match.awayLogo, name: match.awayName }].map((t, i) => {
                  if (t === null) return (
                    <div key="vs" className="px-4">
                      {match.etat !== MatchState.A_VENIR
                        ? <span className="text-2xl font-black text-[hsl(var(--primary))]">{match.scoreText}</span>
                        : <span className="text-lg font-bold text-[hsl(var(--primary))]">VS</span>
                      }
                    </div>
                  );
                  return (
                    <div key={i} className="flex-1 text-center">
                      <div className="w-16 h-16 mx-auto mb-2 rounded-full bg-[hsl(var(--primary))]/10 flex items-center justify-center">
                        {t.logo
                          ? <img src={t.logo} alt={t.name} className="w-12 h-12 object-contain" />
                          : <span className="text-xl font-bold text-[hsl(var(--primary))]">{t.name.charAt(0)}</span>
                        }
                      </div>
                      <p className="font-semibold text-[#1E293B] text-sm">{t.name}</p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{formatDate(match.date)}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatTime(match.date)}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{match.lieu}</span>
              </div>
            </div>

            {isExpanded && (
              <div className="p-5 bg-gray-50/50">
                <div className="mb-4">
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                    <Ticket className="w-3 h-3" /> Marchés associés ({matchBets.length})
                  </h4>
                  {matchBets.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {matchBets.map((bet) => (
                        <div key={bet.id} className="rounded-lg border border-gray-200 bg-white p-3">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-gray-900">{bet.category}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] ${bet.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                              {bet.isActive ? "Actif" : "Inactif"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {bet.odds.map(({ key, value }) => (
                              <span key={key} className="rounded bg-gray-50 px-2 py-1 text-[10px] text-gray-600">
                                {key}: <strong>{value.toFixed(2)}</strong>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">Aucun marché associé à ce match</p>
                  )}
                </div>
                {match.events?.length ? (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                      <Activity className="w-3 h-3" /> Événements
                    </h4>
                    <div className="space-y-1.5">
                      {match.events.slice(-5).map((event, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs">
                          <span className="w-12 text-gray-400">{event.minute}'</span>
                          <span className={`w-2 h-2 rounded-full ${event.type === EventType.BUT ? 'bg-green-500' : 'bg-yellow-500'}`} />
                          <span className="text-gray-600">{event.player}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-gray-200">
                  {match.etat === MatchState.A_VENIR && (
                    <>
                      <button
                        onClick={() => handleStartMatch(match.id)}
                        disabled={!isConnected}
                        className="px-3 py-1.5 text-xs bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center gap-1 disabled:opacity-50"
                      >
                        <Play className="w-3 h-3" /> Démarrer
                      </button>
                      <button
                        onClick={() => handleOpenBetModal(match)}
                        className="px-3 py-1.5 text-xs bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 flex items-center gap-1"
                      >
                        <Ticket className="w-3 h-3" /> Créer un bet
                      </button>
                    </>
                  )}
                  {match.etat === MatchState.EN_COURS && (
                    <button
                      onClick={() => handleLiveControl(match)}
                      disabled={!isConnected}
                      className="px-3 py-1.5 text-xs bg-green-50 text-green-600 rounded-lg hover:bg-green-100 flex items-center gap-1 animate-pulse disabled:opacity-50"
                    >
                      <Radio className="w-3 h-3" /> Live
                    </button>
                  )}
                  <button onClick={() => handleEdit(match)} className="px-3 py-1.5 text-xs text-gray-600 hover:text-[hsl(var(--primary))] hover:bg-gray-100 rounded-lg">Modifier</button>
                  <button onClick={() => handleDelete(match)} className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded-lg">Supprimer</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  if (isLoading) return <LoadingData message="Chargement des matchs..." />;

  if (error) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-red-600 mb-2">{error?.message ?? 'Erreur lors du chargement des matchs'}</p>
        <button onClick={loadMatches} className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))]">Réessayer</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-sm bg-[hsl(var(--primary))]">
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Matchs</h1>
            <p className="text-sm text-gray-500 mt-0.5">{filteredMatches.length} matchs sur {matches.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
          <span className="text-sm text-gray-600">{isConnected ? 'Temps réel activé' : 'Temps réel désactivé'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can(role, "matches:manage") && (
            <button
              onClick={handleGenerateMatches}
              disabled={!effectiveTournoiId || generateMatches.isPending}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[hsl(var(--primary))]/30 text-[hsl(var(--primary))] font-medium text-sm bg-white hover:bg-gray-50 transition-all disabled:opacity-50"
            >
              {generateMatches.isPending
                ? <Loader className="w-4 h-4 animate-spin" />
                : <Calendar className="w-4 h-4" />}
              {generateMatches.isPending ? "Génération..." : "Générer le calendrier"}
            </button>
          )}
          <button onClick={handleCreate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm bg-[hsl(var(--primary))] shadow-sm hover:bg-[hsl(var(--primary-hover))] hover:shadow-md transition-all">
            <Plus className="w-4 h-4" /> Nouveau match
          </button>
        </div>
      </div>

      {/* Stats */}
      <StatsGrid className="lg:grid-cols-3 2xl:grid-cols-5">
        {[
          { label: "Total matchs", val: stats.totalMatches, icon: <Trophy className="h-5 w-5" /> },
          { label: "À venir", val: stats.matchesAVenir, icon: <Clock className="h-5 w-5" /> },
          { label: "En cours", val: stats.matchesEnCours, icon: <Play className="h-5 w-5" /> },
          { label: "Terminés", val: stats.matchesTermines, icon: <CheckCircle className="h-5 w-5" /> },
          { label: "Total buts", val: stats.totalButs, icon: <Activity className="h-5 w-5" /> },
        ].map(s => (
          <StatCard key={s.label} label={s.label} value={s.val} icon={s.icon} />
        ))}
      </StatsGrid>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { label: `Tous (${matches.length})`, val: "all", cls: "bg-[hsl(var(--primary))] text-white", inactive: "text-gray-600 hover:bg-gray-100" },
              { label: `En cours (${stats.matchesEnCours})`, val: MatchState.EN_COURS, cls: "bg-green-600 text-white", inactive: "text-gray-600 hover:bg-gray-100" },
              { label: `Terminés (${stats.matchesTermines})`, val: MatchState.TERMINER, cls: "bg-gray-600 text-white", inactive: "text-gray-600 hover:bg-gray-100" },
              { label: `À venir (${stats.matchesAVenir})`, val: MatchState.A_VENIR, cls: "bg-blue-600 text-white", inactive: "text-gray-600 hover:bg-gray-100" },
            ].map(f => (
              <button key={String(f.val)} onClick={() => setFilterStatus(f.val as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${filterStatus === f.val ? f.cls : f.inactive}`}>
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Rechercher un match..." value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10"
              />
            </div>
            <div className="flex items-center border border-gray-200 rounded-lg p-1">
              {(["list", "grid"] as const).map(mode => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  className={`p-2 rounded-md transition-colors ${viewMode === mode ? "bg-[hsl(var(--primary))] text-white" : "text-gray-400 hover:text-[hsl(var(--primary))]"}`}>
                  {mode === "list" ? <List className="w-4 h-4" /> : <Grid3x3 className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Vue principale */}
      {filteredMatches.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun match trouvé</h3>
          <p className="text-sm text-gray-500 mb-6">Aucun match ne correspond aux critères.</p>
          <button onClick={() => { setFilterStatus("all"); setSearchQuery(""); }}
            className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))]">
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          {viewMode === "list" ? <ListView /> : <GridView />}

          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-3">
              <p className="text-sm text-gray-500">
                <span className="font-medium text-[#1E293B]">{(currentPage - 1) * itemsPerPage + 1}</span>
                {" "}à{" "}
                <span className="font-medium text-[#1E293B]">{Math.min(currentPage * itemsPerPage, filteredMatches.length)}</span>
                {" "}sur{" "}
                <span className="font-medium text-[#1E293B]">{filteredMatches.length}</span> matchs
              </p>
              <div className="flex items-center gap-2">
                <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] disabled:opacity-50">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button key={page} onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium ${currentPage === page ? 'bg-[hsl(var(--primary))] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                    {page}
                  </button>
                ))}
                <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] disabled:opacity-50">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Modals ── */}
      <MatchForm 
        isOpen={showForm} 
        tournoiId={effectiveTournoiId}
        organizationId={effectiveOrganizationId}
        onClose={() => setShowForm(false)} 
        onSubmit={handleFormSubmit} 
        initialData={selectedMatch} 
        title={formTitle} 
      />
      
      <DeleteMatchModal 
        isOpen={showDeleteModal} 
        onClose={() => setShowDeleteModal(false)} 
        onConfirm={handleDeleteConfirm}
        matchInfo={`${selectedMatch?.homeName} vs ${selectedMatch?.awayName}`} 
      />

      {matchToView && (
        <ViewMatchDialog
          isOpen
          match={matchToView}
          onClose={() => setMatchToView(null)}
        />
      )}

      {/* BetFormModal */}
      {showBetModal && betTargetMatch && (
        <BetFormModal
          isOpen={showBetModal}
          match={betTargetMatch}
          onClose={() => { setShowBetModal(false); setBetTargetMatch(null); }}
          onSubmit={handleBetSubmit}
        />
      )}

      {/* LiveMatchControl */}
      {showLiveControl && liveMatchId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="max-w-[560px] w-full">
            <LiveMatchControl
              match={matches.find(m => m.id === liveMatchId) as Match}
              onClose={() => setShowLiveControl(false)}
              onMatchUpdate={handleMatchUpdate}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMatches;