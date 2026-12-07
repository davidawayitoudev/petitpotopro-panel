// AdminReferees.tsx
import { useState, useEffect } from "react";
import { 
  Search, Plus, Edit, Trash2, Users, 
  Flag, ChevronLeft, ChevronRight,
  Phone, Mail, MapPin, Gavel, UserCircle,
  AlertCircle, RefreshCw
} from "lucide-react";
import { LoadingData } from "@/components/ui/LoadingData";
import { useReferees } from "@/hooks/useAdminQueries";
import refereeService from "@/api/services/refereeService";
import { RefereeDisplay } from "@/data/models/referee";
import DeleteRefereeModal from "./components/referees/DeleteRefereeModal";
import RefereeForm from "./components/referees/RefereeForm";
import { useTournament } from "@/contexts/TournamentContext";

// Configuration des niveaux (à adapter selon votre logique métier)
const levelConfig: Record<string, { label: string; color: string }> = {
  international: { label: "International", color: "bg-purple-100 text-purple-600 border-purple-200" },
  national: { label: "National", color: "bg-blue-100 text-blue-600 border-blue-200" },
  regional: { label: "Régional", color: "bg-green-100 text-green-600 border-green-200" },
};

// Configuration des statuts
const statusConfig = {
  active: { label: "Actif", color: "bg-green-100 text-green-600 border-green-200" },
  inactive: { label: "Inactif", color: "bg-gray-100 text-gray-600 border-gray-200" },
};

// Villes disponibles (à remplacer par une vraie liste de votre API)
const cities = ["Toutes villes", "Abidjan", "Bouaké", "Yamoussoukro", "San-Pédro", "Korhogo"];

const AdminReferees = () => {
  const { activeTournoi, activeOrganization } = useTournament();
  const effectiveTournoiId = activeTournoi?.id;
  const effectiveOrganizationId = activeTournoi?.id === effectiveTournoiId
    ? activeTournoi.organizationId || activeTournoi.organization?.id || activeOrganization?.id
    : activeOrganization?.id;

  const { data: referees = [], isLoading, isError, error, refetch } =
    useReferees(effectiveTournoiId, effectiveOrganizationId);
  const [filteredReferees, setFilteredReferees] = useState<RefereeDisplay[]>([]);

  // Filtres
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("Toutes villes");
  const [sortBy, setSortBy] = useState<"matchsCount" | "name" | "role">("matchsCount");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedReferee, setSelectedReferee] = useState<RefereeDisplay | null>(null);
  const [formTitle, setFormTitle] = useState("");

  // Appliquer les filtres
  useEffect(() => {
    filterReferees();
  }, [referees, search, cityFilter, sortBy]);

  const loadReferees = () => refetch();

  const filterReferees = () => {
    let filtered = [...referees];

    // Filtre par recherche
    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(ref => 
        ref.name.toLowerCase().includes(query) ||
        ref.phone.includes(query)
      );
    }

    // Filtre par ville (si disponible dans les données)
    if (cityFilter !== "Toutes villes") {
      // À adapter selon si vous avez la ville dans vos données
      // filtered = filtered.filter(ref => ref.city === cityFilter);
    }

    // Tri
    filtered.sort((a, b) => {
      if (sortBy === "matchsCount") return b.matchsCount - a.matchsCount;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "role") return a.roleLabel.localeCompare(b.roleLabel);
      return 0;
    });

    setFilteredReferees(filtered);
    setCurrentPage(1);
  };

  // Pagination
  const totalPages = Math.ceil(filteredReferees.length / itemsPerPage);
  const paginatedReferees = filteredReferees.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Statistiques
  // const stats = refereeService.calculateGlobalStats(referees);

  // Handlers
  const handleCreate = () => {
    setSelectedReferee(null);
    setFormTitle("Nouvel arbitre");
    setShowForm(true);
  };

  const handleEdit = (referee: RefereeDisplay) => {
    setSelectedReferee(referee);
    setFormTitle("Modifier l'arbitre");
    setShowForm(true);
  };

  const handleDelete = (referee: RefereeDisplay) => {
    setSelectedReferee(referee);
    setShowDeleteModal(true);
  };

  const handleFormSubmit = async (formData: FormData) => {
    if (selectedReferee) {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cet arbitre.');
      }
      await refereeService.updateOrganizationTournamentReferee(
        effectiveOrganizationId,
        effectiveTournoiId,
        selectedReferee.id,
        formData,
      );
    } else {
      const organizationId = effectiveOrganizationId;
      if (!organizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cet arbitre.');
      }
      const name = formData.get('name');
      const phone = formData.get('phone');
      const role = formData.get('role');
      const avatar = formData.get('avatar');
      if (typeof name !== 'string' || typeof phone !== 'string') {
        throw new Error('Le nom et le téléphone de l’arbitre sont requis.');
      }
      await refereeService.createOrganizationTournamentReferee(
        organizationId,
        effectiveTournoiId,
        { name, phone, role: typeof role === 'string' ? role as RefereeDisplay['role'] : undefined },
        avatar instanceof File ? avatar : undefined,
      );
    }
    await loadReferees();
  };

  const handleDeleteConfirm = async () => {
    if (selectedReferee) {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cet arbitre.');
      }
      await refereeService.deleteOrganizationTournamentReferee(
        effectiveOrganizationId,
        effectiveTournoiId,
        selectedReferee.id,
      );
      await loadReferees();
    }
  };

  if (isLoading) {
    return <LoadingData message="Chargement des arbitres..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-2">{error?.message ?? 'Erreur lors du chargement des arbitres'}</p>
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
    <div className="space-y-6">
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
            <Gavel className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Gestion des Arbitres</h1>
            <p className="text-sm text-gray-500 mt-0.5">{filteredReferees.length} arbitres sur {referees.length}</p>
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
          Nouvel arbitre
        </button>
      </div>

      {/* Stats Cards
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total arbitres</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.totalReferees}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total matchs</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.totalMatches}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#FFCB00]/10 flex items-center justify-center">
              <Flag className="w-5 h-5 text-[#FFCB00]" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Arbitres actifs</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.activeReferees}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <UserCircle className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Moy. matchs/arbitre</p>
              <p className="text-2xl font-bold text-[#1E293B]">{stats.averageMatchesPerReferee}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Flag className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </div>
      </div> */}

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))]"
            >
              {cities.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un arbitre..."
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "matchsCount" | "name" | "role")}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[hsl(var(--primary))]"
            >
              <option value="matchsCount">Trier par matchs</option>
              <option value="name">Trier par nom</option>
              <option value="role">Trier par rôle</option>
            </select>
          </div>
        </div>
      </div>

      {/* Message si aucun arbitre trouvé */}
      {filteredReferees.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Gavel className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-[#1E293B] mb-2">Aucun arbitre trouvé</h3>
          <p className="text-sm text-gray-500 mb-4">
            Aucun arbitre ne correspond aux critères de recherche.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setCityFilter("Toutes villes");
            }}
            className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          {/* Tableau des arbitres */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Arbitre</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rôle</th>
                    <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Matchs</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                    <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedReferees.map((referee) => (
                    <tr key={referee.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10 flex items-center justify-center text-[hsl(var(--primary))] font-bold text-lg border border-gray-200 overflow-hidden">
                            {referee.avatarUrl && referee.avatarUrl !== '/default-avatar.png' ? (
                              <img src={referee.avatarUrl} alt={referee.name} className="w-full h-full object-cover" />
                            ) : (
                              referee.initiales
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[#1E293B]">{referee.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium bg-blue-100 text-blue-600 border border-blue-200">
                          {referee.roleLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-lg font-bold text-[hsl(var(--primary))]">{referee.matchsCount}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-xs text-gray-600 flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-400" />
                            {referee.phone}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          !referee.deleteDate ? statusConfig.active.color : statusConfig.inactive.color
                        }`}>
                          {!referee.deleteDate ? statusConfig.active.label : statusConfig.inactive.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => handleEdit(referee)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors"
                            title="Modifier"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDelete(referee)}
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="text-xs text-gray-500">
                Affichage <span className="font-medium text-[#1E293B]">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                <span className="font-medium text-[#1E293B]">
                  {Math.min(currentPage * itemsPerPage, filteredReferees.length)}
                </span>{' '}
                sur <span className="font-medium text-[#1E293B]">{filteredReferees.length}</span> arbitres
              </p>
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 sm:p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition-colors disabled:opacity-50"
                >
                  <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      currentPage === page
                        ? 'bg-[hsl(var(--primary))] text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 sm:p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition-colors disabled:opacity-50"
                >
                  <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <RefereeForm
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedReferee}
        title={formTitle}
      />

      <DeleteRefereeModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        refereeName={selectedReferee?.name || ""}
      />
    </div>
  );
};

export default AdminReferees;