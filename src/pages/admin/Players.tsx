// AdminPlayers.tsx (version avec pagination améliorée)
import { useState, useEffect, useRef } from "react";
import { 
  Search, Plus, Edit, Trash2, Users, 
  Shield, Goal, Award, ChevronLeft, ChevronRight,
  TrendingUp, Phone, UserCircle, Loader2, UserRound,
  Eye
} from "lucide-react";
import { usePlayers } from "@/hooks/useAdminQueries";
import { LoadingData } from "@/components/ui/LoadingData";
import playerService from "@/api/services/playerService";
import { getPlayerCareerStats, PlayerDisplay, PlayerTeamRegistration } from "@/data/models/Player";
import PlayerForm from "./components/players/PlayerForm";
import DeletePlayerModal from "./components/players/DeletePlayerModal";
import { useAdminToast } from "@/components/ui/AdminToast";
import { useSearchParams } from "react-router-dom";
import { useTournament } from "@/contexts/TournamentContext";
import { slugifyRouteSegment } from "@/lib/organizationRoutes";
import { StatCard, StatsGrid } from "@/components/admin/StatCard";

const avatarColors = [
  { background: "#FCE7F3", foreground: "#9D174D" },
  { background: "#DBEAFE", foreground: "#1E40AF" },
  { background: "#DCFCE7", foreground: "#166534" },
  { background: "#FEF3C7", foreground: "#92400E" },
  { background: "#EDE9FE", foreground: "#5B21B6" },
  { background: "#FFE4E6", foreground: "#9F1239" },
  { background: "#CFFAFE", foreground: "#155E75" },
  { background: "#E2E8F0", foreground: "#334155" },
];

const getInitials = (name?: string) =>
  name?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "";

const getAvatarColor = (player: PlayerDisplay) => {
  const seed = player.id || player.name;
  const hash = Array.from(seed).reduce((value, character) => value + character.charCodeAt(0), 0);
  return avatarColors[hash % avatarColors.length];
};

const resolveImageUrl = (value: string | undefined, uploadPath: string) => {
  const image = value?.trim();
  if (!image) return undefined;
  if (/^(https?:|data:|blob:)/i.test(image) || image.startsWith("/")) return image;
  return `/${uploadPath}/${image.replace(/^\/+/, "")}`;
};

const PlayerAvatar = ({ player, size = "small" }: { player: PlayerDisplay; size?: "small" | "large" }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const photo = resolveImageUrl(player.photoUrl || player.avatar || player.avatarUrl, "uploads");
  const initials = getInitials(player.name);
  const colors = getAvatarColor(player);

  useEffect(() => {
    setImageFailed(false);
  }, [photo]);

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${size === "large" ? "h-14 w-14" : "h-8 w-8"}`}
      style={{ backgroundColor: colors.background, color: colors.foreground }}
    >
      {photo && !imageFailed ? (
        <img
          src={photo}
          alt={`Photo de ${player.name || 'joueur'}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : initials ? (
        <span className={`${size === "large" ? "text-base" : "text-xs"} font-bold`} aria-hidden="true">
          {initials}
        </span>
      ) : (
        <UserRound className={size === "large" ? "h-7 w-7" : "h-4 w-4"} aria-hidden="true" />
      )}
    </div>
  );
};

const TeamLogo = ({ team }: { team: NonNullable<PlayerTeamRegistration["team"]> }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const logo = resolveImageUrl(team.logo, "uploads/files");

  useEffect(() => {
    setImageFailed(false);
  }, [logo]);

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-50">
      {logo && !imageFailed ? (
        <img
          src={logo}
          alt={`Logo de ${team.name || "l'équipe"}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <Shield className="h-5 w-5 text-gray-400" aria-hidden="true" />
      )}
    </div>
  );
};

const AdminPlayers = ({ platformWide = false }: { platformWide?: boolean }) => {
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const routeTeamRef = searchParams.get("team") ?? searchParams.get("teamId");
  const [teamFilter, setTeamFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"goals" | "assists" | "name">("goals");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerDisplay | null>(null);
  const [showPlayerDetails, setShowPlayerDetails] = useState(false);
  const [playerTeamHistory, setPlayerTeamHistory] = useState<PlayerTeamRegistration[]>([]);
  const [teamHistoryLoading, setTeamHistoryLoading] = useState(false);
  const [teamHistoryError, setTeamHistoryError] = useState<string | null>(null);
  const historyRequestId = useRef(0);
  
  // États pour les modals
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  
  const toast = useAdminToast();
  const { activeTournoi, activeOrganization } = useTournament();
  const effectiveTournoiId = platformWide ? undefined : activeTournoi?.id;
  const effectiveOrganizationId = platformWide
    ? undefined
    : activeTournoi?.id === effectiveTournoiId
      ? activeTournoi.organizationId || activeTournoi.organization?.id || activeOrganization?.id
      : activeOrganization?.id;

  const { data: players = [], isLoading, isError, error, refetch } =
    usePlayers(effectiveTournoiId, platformWide, effectiveOrganizationId);
  const [stats, setStats] = useState({
    totalPlayers: 0,
    totalGoals: 0,
    totalAssists: 0,
    topScorer: null as PlayerDisplay | null,
  });

  const itemsPerPage = 50; // Changé de 10 à 50

  useEffect(() => {
    if (!routeTeamRef) return;
    if (routeTeamRef === "unassigned") {
      setTeamFilter("unassigned");
      if (searchParams.has("teamId")) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("teamId");
        nextParams.set("team", "unassigned");
        setSearchParams(nextParams, { replace: true });
      }
      return;
    }

    const teamsById = new Map<string, NonNullable<PlayerDisplay['team']>>();
    players.forEach((player) => {
      if (player.team) teamsById.set(player.team.id, player.team);
    });
    const matchingTeams = Array.from(teamsById.values()).filter((team) =>
      team.id === routeTeamRef || slugifyRouteSegment(team.name) === routeTeamRef,
    );

    if (matchingTeams.length === 1) {
      const team = matchingTeams[0];
      setTeamFilter(team.id);
      const canonicalSlug = slugifyRouteSegment(team.name);
      if (searchParams.has("teamId") || searchParams.get("team") !== canonicalSlug) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("teamId");
        nextParams.set("team", canonicalSlug);
        setSearchParams(nextParams, { replace: true });
      }
    } else if (players.length > 0) {
      setTeamFilter("all");
      if (searchParams.has("teamId") || searchParams.has("team")) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("teamId");
        nextParams.delete("team");
        setSearchParams(nextParams, { replace: true });
      }
    }
  }, [players, routeTeamRef, searchParams, setSearchParams]);

  useEffect(() => {
    setStats(playerService.calculateGlobalStats(players));
  }, [players]);

  const loadPlayers = () => refetch();

  // Handlers CRUD
  const handleCreate = () => {
    setSelectedPlayer(null);
    setFormTitle("Nouveau joueur");
    setShowForm(true);
  };

  const handleEdit = (player: PlayerDisplay) => {
    setSelectedPlayer(player);
    setFormTitle("Modifier le joueur");
    setShowForm(true);
  };

  const handleView = (player: PlayerDisplay) => {
    const requestId = ++historyRequestId.current;
    setSelectedPlayer(player);
    setShowPlayerDetails(true);
    setPlayerTeamHistory([]);
    setTeamHistoryError(null);
    setTeamHistoryLoading(true);
    const historyRequest = platformWide
      ? playerService.getPlayerHistory(player.id)
      : Promise.resolve(
          players
            .filter((entry) => entry.id === player.id && entry.team?.id)
            .map((entry) => ({ id: entry.id, team: entry.team })),
        );
    void historyRequest
      .then((history) => {
        if (historyRequestId.current === requestId) setPlayerTeamHistory(history);
      })
      .catch(() => {
        if (historyRequestId.current === requestId) {
          setTeamHistoryError("Impossible de charger les équipes jouées. Fermez puis rouvrez la fiche pour réessayer.");
        }
      })
      .finally(() => {
        if (historyRequestId.current === requestId) setTeamHistoryLoading(false);
      });
  };

  const handleClosePlayerDetails = () => {
    historyRequestId.current += 1;
    setShowPlayerDetails(false);
  };

  const handleDelete = (player: PlayerDisplay) => {
    setSelectedPlayer(player);
    setShowDeleteModal(true);
  };

  const handleFormSubmit = async (formData: FormData) => {
    try {
      if (platformWide && selectedPlayer) {
        await playerService.updatePlayer(selectedPlayer.id, formData);
        toast.success('Joueur modifié avec succès');
      } else if (selectedPlayer) {
        if (!effectiveOrganizationId || !effectiveTournoiId || !selectedPlayer.team?.id) {
          throw new Error('Impossible de déterminer l’organisation, le tournoi et l’équipe du joueur.');
        }
        await playerService.updateOrganizationTournamentTeamPlayer(
          effectiveOrganizationId,
          effectiveTournoiId,
          selectedPlayer.team.id,
          selectedPlayer.id,
          { name: String(formData.get('name') ?? selectedPlayer.name) },
        );
        toast.success('Joueur modifié avec succès');
      } else if (platformWide) {
        await playerService.createPlayer(formData);
        toast.success('Joueur créé avec succès');
      } else {
        const organizationId = effectiveOrganizationId;
        const teamId = formData.get('team');
        const name = formData.get('name');
        if (!organizationId || !effectiveTournoiId || typeof teamId !== 'string' || typeof name !== 'string') {
          throw new Error('Sélectionnez une équipe et renseignez le nom du joueur.');
        }
        await playerService.createOrganizationTournamentTeamPlayer(
          organizationId,
          effectiveTournoiId,
          teamId,
          { name },
        );
        toast.success('Joueur inscrit à l’équipe avec succès');
      }
      await loadPlayers();
      setShowForm(false);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Erreur lors de l\'opération');
      console.error(error);
    }
  };

  const handleDeleteConfirm = async () => {
    if (selectedPlayer) {
      try {
        if (platformWide) {
          await playerService.deletePlayer(selectedPlayer.id);
        } else {
          if (!effectiveOrganizationId || !effectiveTournoiId || !selectedPlayer.team?.id) {
            throw new Error('Impossible de déterminer l’organisation, le tournoi et l’équipe du joueur.');
          }
          await playerService.deleteOrganizationTournamentTeamPlayer(
            effectiveOrganizationId,
            effectiveTournoiId,
            selectedPlayer.team.id,
            selectedPlayer.id,
          );
        }
        await loadPlayers();
        setShowDeleteModal(false);
        toast.success('Joueur supprimé avec succès');
      } catch (error) {
        toast.error('Erreur lors de la suppression');
        console.error(error);
      }
    }
  };

  // Extraire les équipes uniques pour le filtre
  const uniqueTeams = Array.from(new Map(
    players.map((player) => [
      player.team?.id || "unassigned",
      { id: player.team?.id || "unassigned", name: player.team?.name || "Sans équipe" },
    ]),
  ).values());
  const careerStatsByPlayer = new Map(
    players.map((player) => [player.id, getPlayerCareerStats(player)] as const),
  );
  
  // Filtrage et tri
  const filteredPlayers = players
  .filter(player => {
    if (teamFilter !== "all" && (teamFilter === "unassigned" ? Boolean(player.team) : player.team?.id !== teamFilter)) return false;
    if (search) {
      const query = search.toLowerCase();
      return (
        player.name.toLowerCase().includes(query) ||
        (player.team?.name || '').toLowerCase().includes(query) ||
        (player.phone || '').toLowerCase().includes(query)
      );
    }
    return true;
  })
  .sort((a, b) => {
    if (sortBy === "goals") {
      return (careerStatsByPlayer.get(b.id)?.buts ?? 0) - (careerStatsByPlayer.get(a.id)?.buts ?? 0);
    }
    if (sortBy === "assists") {
      return (careerStatsByPlayer.get(b.id)?.passes ?? 0) - (careerStatsByPlayer.get(a.id)?.passes ?? 0);
    }
    return a.name.localeCompare(b.name);
  });

  // Pagination
  const totalPages = Math.ceil(filteredPlayers.length / itemsPerPage);
  const paginatedPlayers = filteredPlayers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Réinitialiser la page quand les filtres changent
  useEffect(() => {
    setCurrentPage(1);
  }, [search, teamFilter, sortBy]);

  // Fonction pour générer les numéros de page (comme dans AdminTeams)
  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= maxVisible; i++) pages.push(i);
      } else if (currentPage >= totalPages - 2) {
        for (let i = totalPages - maxVisible + 1; i <= totalPages; i++) pages.push(i);
      } else {
        for (let i = currentPage - 2; i <= currentPage + 2; i++) pages.push(i);
      }
    }
    return pages;
  };
  const selectedPlayerStats = selectedPlayer
    ? careerStatsByPlayer.get(selectedPlayer.id) ?? getPlayerCareerStats(selectedPlayer)
    : undefined;
  const playedTeamsById = new Map<string, NonNullable<PlayerTeamRegistration["team"]>>();
  playerTeamHistory.forEach(({ team }) => {
    if (team?.id) playedTeamsById.set(team.id, team);
  });
  const playedTeams = Array.from(playedTeamsById.values());

  if (isLoading) {
    return <LoadingData message="Chargement des joueurs..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          <p className="text-red-600 font-medium mb-2">{error?.message ?? 'Erreur lors du chargement des joueurs'}</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
            style={{
              background: "linear-gradient(145deg, hsl(var(--primary)) 0%, hsl(var(--primary-light)) 100%)",
              boxShadow: "0 8px 16px -4px rgba(0, 107, 63, 0.3)"
            }}
          >
            <UserCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1E293B] tracking-tight">
              {platformWide ? "Tous les joueurs" : "Gestion des Joueurs"}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">{filteredPlayers.length} joueurs sur {stats.totalPlayers}</p>
          </div>
        </div>
        
        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm transition-all duration-200"
          style={{
            background: "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary-hover)) 100%)",
            boxShadow: "0 4px 12px rgba(0, 107, 63, 0.3)"
          }}
        >
          <Plus className="w-4 h-4" />
          Nouveau joueur
        </button>
      </div>

      {/* Stats Cards */}
      <StatsGrid>
        <StatCard label="Total joueurs" value={stats.totalPlayers} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Total buts" value={stats.totalGoals} icon={<Goal className="h-5 w-5" />} accentClassName="bg-amber-50 text-amber-600" />
        <StatCard label="Total passes" value={stats.totalAssists} icon={<TrendingUp className="h-5 w-5" />} accentClassName="bg-emerald-50 text-emerald-600" />
        <StatCard label="Meilleur buteur" value={stats.topScorer?.name ?? '—'} icon={<Award className="h-5 w-5" />} accentClassName="bg-violet-50 text-violet-600" />
      </StatsGrid>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))]"
            >
              <option value="all">Toutes équipes</option>
              {uniqueTeams.map((team) => (
                <option key={team.id} value={team.id}>{team.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un joueur..."
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "goals" | "assists" | "name")}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))]"
            >
              <option value="goals">Trier par buts</option>
              <option value="assists">Trier par passes</option>
              <option value="name">Trier par nom</option>
            </select>
          </div>
        </div>
      </div>

      {/* Message si aucun joueur trouvé */}
      {filteredPlayers.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-[#1E293B] mb-2">Aucun joueur trouvé</h3>
          <p className="text-sm text-gray-500 mb-4">
            Aucun joueur ne correspond aux critères de recherche.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setTeamFilter("all");
            }}
            className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          {/* Tableau des joueurs */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Joueur</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {platformWide ? "Équipes jouées" : "Équipe"}
                    </th>
                    <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Buts</th>
                    <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Passes</th>
                    <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedPlayers.map((player) => {
                    const careerStats = careerStatsByPlayer.get(player.id) ?? getPlayerCareerStats(player);
                    return (
                      <tr key={player.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <PlayerAvatar player={player} />
                            <div>
                              <p className="text-sm font-medium text-[#1E293B]">{player.name || 'Joueur sans nom'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-sm font-medium text-[#1E293B]">
                            {platformWide
                              ? careerStats.teamCount
                              : player.team?.name || 'Sans équipe'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-base font-bold text-[hsl(var(--primary))]">
                            {platformWide ? careerStats.buts : player.buts}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="text-base font-bold text-[#FFCB00]">
                            {platformWide ? careerStats.passes : player.passes}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleView(player)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors"
                              title="Voir les détails"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleEdit(player)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors"
                              title="Modifier"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(player)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination améliorée - style AdminTeams */}
          {totalPages > 1 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-gray-500">
                  <b>{(currentPage - 1) * itemsPerPage + 1}</b>–<b>{Math.min(currentPage * itemsPerPage, filteredPlayers.length)}</b> sur <b>{filteredPlayers.length}</b> joueurs
                </p>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(p => p - 1)}
                    disabled={currentPage === 1}
                    className="min-w-[28px] h-7 rounded-md border border-gray-200 text-gray-500 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center px-2"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  
                  {getPageNumbers().map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`min-w-[28px] h-7 rounded-md text-xs font-medium transition-colors ${
                        currentPage === page
                          ? 'bg-[hsl(var(--primary))] text-white'
                          : 'border border-gray-200 text-gray-600 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  
                  <button
                    onClick={() => setCurrentPage(p => p + 1)}
                    disabled={currentPage === totalPages}
                    className="min-w-[28px] h-7 rounded-md border border-gray-200 text-gray-500 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center px-2"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <PlayerForm
        isOpen={showForm}
        tournoiId={effectiveTournoiId}
        organizationId={effectiveOrganizationId}
        globalScope={platformWide}
        onClose={() => setShowForm(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedPlayer}
        title={formTitle}
      />

      <DeletePlayerModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        playerName={selectedPlayer ? `${selectedPlayer.name}` : ''}
        organizationScope={!platformWide}
      />

      {/* Modal détails joueur */}
      {showPlayerDetails && selectedPlayer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5">
            <div className="flex items-center gap-3 mb-4">
              <PlayerAvatar player={selectedPlayer} size="large" />
              <div>
                <h2 className="text-base font-semibold text-[#1E293B]">{selectedPlayer.name || 'Joueur sans nom'}</h2>
                <p className="text-sm text-gray-500">{selectedPlayer.age} ans</p>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-[1.2fr_0.8fr] md:items-start">
              <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">{platformWide ? "Équipes jouées" : "Équipe"}</p>
                  <p className="text-sm font-bold text-[hsl(var(--primary))]">
                    {platformWide
                      ? selectedPlayerStats?.teamCount ?? 0
                      : selectedPlayer.team?.name || 'Sans équipe'}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">Téléphone</p>
                  <p className="text-sm font-medium text-[#1E293B]">{selectedPlayer.phone}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">N° de licence</p>
                  <p className="text-sm font-medium text-[#1E293B]">{selectedPlayer.licenceNo || "Non renseigné"}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">Buts</p>
                  <p className="text-base font-bold text-[hsl(var(--primary))]">
                    {platformWide ? selectedPlayerStats?.buts : selectedPlayer.buts}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">Passes</p>
                  <p className="text-base font-bold text-[#FFCB00]">
                    {platformWide ? selectedPlayerStats?.passes : selectedPlayer.passes}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 col-span-2 md:col-span-1">
                  <p className="text-xs text-gray-500 mb-1">Total contributions</p>
                  <p className="text-base font-bold text-[#1E293B]">
                    {platformWide
                      ? (selectedPlayerStats?.buts ?? 0) + (selectedPlayerStats?.passes ?? 0)
                      : selectedPlayer.buts + selectedPlayer.passes}
                  </p>
                </div>
              </div>

              <section className="mb-5 min-w-0">
                <h3 className="mb-3 text-sm font-semibold text-[#1E293B]">Équipes jouées</h3>
                {teamHistoryLoading ? (
                  <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Chargement des équipes...
                  </div>
                ) : teamHistoryError ? (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                    {teamHistoryError}
                  </p>
                ) : playedTeams.length === 0 ? (
                  <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-500">Aucune équipe enregistrée.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {playedTeams.map((team) => (
                      <div key={team.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-100 p-2.5">
                        <TeamLogo team={team} />
                        <span className="truncate text-sm font-medium text-[#1E293B]">
                          {team.name || "Équipe sans nom"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="flex justify-end gap-2">
              <button 
                onClick={handleClosePlayerDetails}
                className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Fermer
              </button>
              <button 
                onClick={() => {
                  handleClosePlayerDetails();
                  handleEdit(selectedPlayer);
                }}
                className="px-3 py-1.5 text-sm bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
              >
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPlayers;