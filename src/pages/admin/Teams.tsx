import { useState, useEffect } from "react";
import { 
  Search, Plus, Edit, Trash2, Trophy,
  ChevronLeft, ChevronRight, TrendingUp, Target,
  Shield, Award, Loader2,
  X
} from "lucide-react";
import toast from 'react-hot-toast';
import teamService from "@/api/services/teamService";
import { TeamDisplay } from "@/data/models/Team";
import CreateTeamModal from "./components/teams/CreateTeamModal";
import EditTeamModal from "./components/teams/EditTeamModal";
import DeleteTeamModal from "./components/teams/DeleteTeamModal";

const AdminTeams = () => {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"points" | "goals" | "name">("points");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTeam, setSelectedTeam] = useState<TeamDisplay | null>(null);
  const [showTeamDetails, setShowTeamDetails] = useState(false);
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  const [teams, setTeams] = useState<TeamDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalTeams: 0,
    totalPoints: 0,
    totalGoals: 0,
    averageGoalsPerMatch: "0",
    bestAttack: null as TeamDisplay | null,
    bestDefense: null as TeamDisplay | null,
  });

  const itemsPerPage = 5;

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await teamService.getAllTeams();
      setTeams(data);
      const globalStats = teamService.calculateGlobalStats(data);
      setStats(globalStats);
    } catch (err) {
      setError('Erreur lors du chargement des équipes');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (formData: FormData) => {
    try {
      await teamService.createTeam(formData);
      await loadTeams();
      toast.success('Équipe créée avec succès !', { icon: '🎉' });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la création';
      toast.error(errorMessage);
      throw err;
    }
  };

  const handleUpdateTeam = async (formData: FormData) => {
    if (!selectedTeam) return;
    try {
      await teamService.updateTeam(selectedTeam.id, formData);
      await loadTeams();
      toast.success('Équipe modifiée avec succès !', { icon: '✏️' });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la modification';
      toast.error(errorMessage);
      throw err;
    }
  };

  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;
    try {
      await teamService.deleteTeam(selectedTeam.id);
      await loadTeams();
      toast.success('Équipe supprimée avec succès !', { icon: '🗑️' });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la suppression';
      toast.error(errorMessage);
      throw err;
    }
  };

  // Filtrage et tri — uniquement sur name (commune et coach supprimés)
  const filteredTeams = teams
    .filter((team) => {
      if (!search.trim()) return true;
      return team.name.toLowerCase().includes(search.toLowerCase());
    })
    .sort((a, b) => {
      if (sortBy === "points") return (b.points ?? 0) - (a.points ?? 0);
      if (sortBy === "goals") return (b.butMarques ?? 0) - (a.butMarques ?? 0);
      return a.name.localeCompare(b.name);
    });

  const totalPages = Math.ceil(filteredTeams.length / itemsPerPage);
  const paginatedTeams = filteredTeams.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, sortBy]);

  const ListView = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <table className="w-full table-fixed">
        <colgroup>
          <col className="w-[30%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[10%]" />
          <col className="w-[20%]" />
        </colgroup>
        <thead className="bg-gray-50/50">
          <tr>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Équipe</th>
            <th className="text-center py-4 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">MJ</th>
            <th className="text-center py-4 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Pts</th>
            <th className="text-center py-4 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">BP</th>
            <th className="text-center py-4 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">BC</th>
            <th className="text-center py-4 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Diff</th>
            <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {paginatedTeams.map((team) => (
            <tr key={team.id} className="hover:bg-gray-50/50 transition-colors">
              <td className="py-3 px-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 flex-shrink-0 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden">
                    {team.logo ? (
                      <img src={team.logo} alt={team.name} className="w-full h-full object-contain" />
                    ) : (
                      <Trophy className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  <span className="font-semibold text-[#1E293B] truncate">{team.name}</span>
                </div>
              </td>
              <td className="py-3 px-2 text-center text-sm font-medium text-[#1E293B]">{team.matchJoues ?? 0}</td>
              <td className="py-3 px-2 text-center text-lg font-bold text-[#006B3F]">{team.points ?? 0}</td>
              <td className="py-3 px-2 text-center text-sm font-medium text-green-600">{team.butMarques ?? 0}</td>
              <td className="py-3 px-2 text-center text-sm font-medium text-red-600">{team.butConcedes ?? 0}</td>
              <td className="py-3 px-2 text-center">
                <span className={`text-sm font-bold ${
                  (team.difference ?? 0) > 0 ? 'text-green-600' :
                  (team.difference ?? 0) < 0 ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {(team.difference ?? 0) > 0 ? `+${team.difference}` : (team.difference ?? 0)}
                </span>
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => { setSelectedTeam(team); setShowTeamDetails(true); }}
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                    title="Voir détails"
                  >
                    <Shield className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => { setSelectedTeam(team); setShowEditModal(true); }}
                    className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                    title="Modifier"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => { setSelectedTeam(team); setShowDeleteModal(true); }}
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
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#006B3F] animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Chargement des équipes...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          <p className="text-red-600 font-medium mb-2">{error}</p>
          <button onClick={loadTeams} className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors">
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
            style={{ background: "linear-gradient(145deg, #006B3F 0%, #00a85a 100%)", boxShadow: "0 8px 16px -4px rgba(0, 107, 63, 0.3)" }}
          >
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Gestion des Équipes</h1>
            <p className="text-sm text-gray-500 mt-0.5">{filteredTeams.length} équipes sur {stats.totalTeams}</p>
          </div>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm transition-all duration-200"
          style={{ background: "linear-gradient(135deg, #006B3F 0%, #00925a 100%)", boxShadow: "0 4px 12px rgba(0, 107, 63, 0.3)" }}
        >
          <Plus className="w-4 h-4" />
          Nouvelle équipe
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total équipes', value: stats.totalTeams, icon: <Trophy className="w-5 h-5 text-[#006B3F]" />, bg: 'bg-[#006B3F]/10' },
          { label: 'Total points', value: stats.totalPoints, icon: <TrendingUp className="w-5 h-5 text-[#FFCB00]" />, bg: 'bg-[#FFCB00]/10' },
          { label: 'Total buts', value: stats.totalGoals, icon: <Target className="w-5 h-5 text-green-600" />, bg: 'bg-green-50' },
          { label: 'Meilleure attaque', value: stats.bestAttack?.name || 'N/A', icon: <Award className="w-5 h-5 text-purple-600" />, bg: 'bg-purple-50' },
        ].map(({ label, value, icon, bg }) => (
          <div key={label} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{label}</p>
                <p className="text-2xl font-bold text-[#1E293B] truncate max-w-[150px]">{value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center`}>{icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "points" | "goals" | "name")}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[#006B3F]"
          >
            <option value="points">Trier par points</option>
            <option value="goals">Trier par buts</option>
            <option value="name">Trier par nom</option>
          </select>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher une équipe..."
              className="w-full sm:w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Liste ou vide */}
      {filteredTeams.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-[#1E293B] mb-2">Aucune équipe trouvée</h3>
          <p className="text-sm text-gray-500 mb-4">Aucune équipe ne correspond à la recherche.</p>
          <button
            onClick={() => setSearch("")}
            className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
          >
            Réinitialiser
          </button>
        </div>
      ) : (
        <>
          <ListView />

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="text-xs text-gray-500">
                Affichage <span className="font-medium text-[#1E293B]">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                <span className="font-medium text-[#1E293B]">{Math.min(currentPage * itemsPerPage, filteredTeams.length)}</span>{' '}
                sur <span className="font-medium text-[#1E293B]">{filteredTeams.length}</span> équipes
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) pageNum = i + 1;
                    else if (currentPage <= 3) pageNum = i + 1;
                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                    else pageNum = currentPage - 2 + i;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === pageNum ? 'bg-[#006B3F] text-white' : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal détails équipe */}
      {showTeamDetails && selectedTeam && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center overflow-hidden">
                  {selectedTeam.logo ? (
                    <img src={selectedTeam.logo} alt={selectedTeam.name} className="w-full h-full object-contain" />
                  ) : (
                    <Trophy className="w-8 h-8 text-[#006B3F]" />
                  )}
                </div>
                <h2 className="text-xl font-bold text-[#1E293B]">{selectedTeam.name}</h2>
              </div>
              <button onClick={() => setShowTeamDetails(false)} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                { label: 'Matchs joués', value: selectedTeam.matchJoues ?? 0, className: 'text-sm font-medium text-[#1E293B]' },
                { label: 'Points', value: selectedTeam.points ?? 0, className: 'text-lg font-bold text-[#006B3F]' },
                { label: 'Buts marqués', value: selectedTeam.butMarques ?? 0, className: 'text-sm font-medium text-green-600' },
                { label: 'Buts concédés', value: selectedTeam.butConcedes ?? 0, className: 'text-sm font-medium text-red-600' },
                {
                  label: 'Différence',
                  value: (selectedTeam.difference ?? 0) > 0 ? `+${selectedTeam.difference}` : (selectedTeam.difference ?? 0),
                  className: `text-lg font-bold ${(selectedTeam.difference ?? 0) > 0 ? 'text-green-600' : (selectedTeam.difference ?? 0) < 0 ? 'text-red-600' : 'text-gray-600'}`
                },
              ].map(({ label, value, className }) => (
                <div key={label} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-1">{label}</p>
                  <p className={className}>{value}</p>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button onClick={() => setShowTeamDetails(false)} className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                Fermer
              </button>
              <button
                onClick={() => { setShowTeamDetails(false); setShowEditModal(true); }}
                className="px-3 py-1.5 text-sm bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
              >
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modales CRUD */}
      <CreateTeamModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSubmit={handleCreateTeam} />
      <EditTeamModal
        isOpen={showEditModal}
        onClose={() => { setShowEditModal(false); setSelectedTeam(null); }}
        onSubmit={handleUpdateTeam}
        team={selectedTeam}
      />
      <DeleteTeamModal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedTeam(null); }}
        onConfirm={handleDeleteTeam}
        team={selectedTeam}
      />
    </div>
  );
};

export default AdminTeams;