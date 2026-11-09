// AdminPlayers.tsx (version avec pagination améliorée)
import { useState, useEffect } from "react";
import { 
  Search, Plus, Edit, Trash2, Users, 
  Shield, Goal, Award, ChevronLeft, ChevronRight,
  TrendingUp, Phone, UserCircle, Loader2,
  Eye
} from "lucide-react";
import { usePlayers } from "@/hooks/useAdminQueries";
import { LoadingData } from "@/components/ui/LoadingData";
import playerService from "@/api/services/playerService";
import { PlayerDisplay } from "@/data/models/Player";
import PlayerForm from "./components/players/PlayerForm";
import DeletePlayerModal from "./components/players/DeletePlayerModal";
import { useAdminToast } from "@/components/ui/AdminToast";
import { useParams, useSearchParams } from "react-router-dom";
import { useTournament } from "@/contexts/TournamentContext";

const PlayerAvatar = ({ player }: { player: PlayerDisplay }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const photo = player.avatarUrl || player.avatar;

  useEffect(() => {
    setImageFailed(false);
  }, [photo]);

  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[hsl(var(--primary))]/10">
      {photo && !imageFailed ? (
        <img
          src={photo}
          alt={`Photo de ${player.name || 'joueur'}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="text-xs font-bold text-[hsl(var(--primary))]">
          {player.name?.[0]?.toUpperCase() || '?'}
        </span>
      )}
    </div>
  );
};

const AdminPlayers = ({ platformWide = false }: { platformWide?: boolean }) => {
  const [search, setSearch] = useState("");
  const [searchParams] = useSearchParams();
  const [teamFilter, setTeamFilter] = useState(() => searchParams.get("teamId") || "all");
  const [sortBy, setSortBy] = useState<"goals" | "assists" | "name">("goals");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerDisplay | null>(null);
  const [showPlayerDetails, setShowPlayerDetails] = useState(false);
  
  // États pour les modals
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  
  const toast = useAdminToast();
  const { tournoiId: paramTournoiId } = useParams<{ tournoiId: string }>();
  const { activeTournoi } = useTournament();
  const effectiveTournoiId = platformWide ? undefined : paramTournoiId || activeTournoi?.id;

  const { data: players = [], isLoading, isError, error, refetch } = usePlayers(effectiveTournoiId, platformWide);
  const [stats, setStats] = useState({
    totalPlayers: 0,
    totalGoals: 0,
    totalAssists: 0,
    topScorer: null as PlayerDisplay | null,
  });

  const itemsPerPage = 50; // Changé de 10 à 50

  useEffect(() => {
    setTeamFilter(searchParams.get("teamId") || "all");
  }, [searchParams]);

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
    setSelectedPlayer(player);
    setShowPlayerDetails(true);
  };

  const handleDelete = (player: PlayerDisplay) => {
    setSelectedPlayer(player);
    setShowDeleteModal(true);
  };

  const handleFormSubmit = async (formData: FormData) => {
    try {
      if (selectedPlayer) {
        await playerService.updatePlayer(selectedPlayer.id, formData);
        toast.success('Joueur modifié avec succès');
      } else {
        await playerService.createPlayer(formData);
        toast.success('Joueur créé avec succès');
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
        await playerService.deletePlayer(selectedPlayer.id);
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
    if (sortBy === "goals") return b.buts - a.buts;
    if (sortBy === "assists") return b.passes - a.passes;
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
            <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total joueurs</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.totalPlayers}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total buts</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.totalGoals}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#FFCB00]/10 flex items-center justify-center">
              <Goal className="w-5 h-5 text-[#FFCB00]" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total passes</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.totalAssists}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Meilleur buteur</p>
              <p className="text-lg font-bold text-[#1E293B] truncate max-w-[150px]">
                {stats.topScorer ? `${stats.topScorer.name}` : 'N/A'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
              <Award className="w-5 h-5 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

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
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Équipe</th>
                    <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Buts</th>
                    <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Passes</th>
                    <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider pr-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedPlayers.map((player) => (
                    <tr key={player.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <PlayerAvatar player={player} />
                          <div>
                            <p className="font-semibold text-[#1E293B]">{player.name || 'Joueur sans nom'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-medium text-[#1E293B]">{player.team?.name || 'Sans équipe'}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-bold text-[hsl(var(--primary))]">{player.buts}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-bold text-[#FFCB00]">{player.passes}</span>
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
                  ))}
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
      />

      {/* Modal détails joueur */}
      {showPlayerDetails && selectedPlayer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10 flex items-center justify-center text-[hsl(var(--primary))] font-bold text-2xl border border-gray-200">
                {selectedPlayer.name[0]}
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#1E293B]">{selectedPlayer.name}</h2>
                <p className="text-sm text-gray-500">{selectedPlayer.age} ans</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Équipe</p>
                <p className="text-sm font-bold text-[hsl(var(--primary))]">{selectedPlayer.team?.name || 'Sans équipe'}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Téléphone</p>
                <p className="text-sm font-medium text-[#1E293B]">{selectedPlayer.phone}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Buts</p>
                <p className="text-lg font-bold text-[hsl(var(--primary))]">{selectedPlayer.buts}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-1">Passes</p>
                <p className="text-lg font-bold text-[#FFCB00]">{selectedPlayer.passes}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                <p className="text-xs text-gray-500 mb-1">Total contributions</p>
                <p className="text-lg font-bold text-[#1E293B]">{selectedPlayer.buts + selectedPlayer.passes}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button 
                onClick={() => setShowPlayerDetails(false)}
                className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Fermer
              </button>
              <button 
                onClick={() => {
                  setShowPlayerDetails(false);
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