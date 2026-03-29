// AdminAdmins.tsx
import { useState, useEffect } from "react";
import { 
  Search, Plus, MoreVertical, Shield, Trash2, Edit, 
  Trophy, ChevronDown, RefreshCw, 
  AlertCircle, ChevronLeft, ChevronRight, Mail, Phone,
  Calendar, Clock, UserCheck, UserX,
  Eye,
  Filter
} from "lucide-react";
import adminService from "@/api/services/adminService";
import { AdminDisplay } from "@/data/models/Admin";
import AdminForm from "./components/admins/AdminForm";
import AdminViewModal from "./components/admins/AdminViewModal";
import DeleteAdminModal from "./components/admins/DeleteAdminModal";


// Types pour les filtres
type FilterType = "all" | "super_admin" | "admin" | "moderator";
type StatusType = "all" | "active" | "inactive";

// Configuration des rôles (fictifs pour l'affichage)
const roleLabels: Record<string, string> = { 
  super_admin: "Super Admin", 
  admin: "Administrateur", 
  moderator: "Modérateur" 
};

const roleColors: Record<string, string> = { 
  super_admin: "bg-gradient-to-r from-[#006B3F] to-[#00925a] text-white", 
  admin: "bg-[#E8F5E9] text-[#006B3F] border border-[#006B3F]/20", 
  moderator: "bg-[#FFF8E7] text-[#B76E00] border border-[#FFCB00]/30" 
};

// Configuration des statuts (fictifs pour l'affichage)
const statusColors: Record<string, string> = {
  active: "bg-[#E8F5E9] text-[#006B3F]",
  inactive: "bg-gray-100 text-gray-600"
};

// Fonction pour générer un rôle aléatoire basé sur l'email (pour la démo)
const getRandomRole = (email: string): "super_admin" | "admin" | "moderator" => {
  const hash = email.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const roles: Array<"super_admin" | "admin" | "moderator"> = ["super_admin", "admin", "moderator"];
  return roles[hash % 3];
};

// Fonction pour générer un statut aléatoire (pour la démo)
const getRandomStatus = (): "active" | "inactive" => {
  return Math.random() > 0.2 ? "active" : "inactive";
};

// Fonction pour générer une dernière connexion aléatoire (pour la démo)
const getRandomLastLogin = (): string => {
  const now = new Date();
  const daysAgo = Math.floor(Math.random() * 7);
  const hours = Math.floor(Math.random() * 24);
  const minutes = Math.floor(Math.random() * 60);
  
  const date = new Date(now);
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes);
  
  return date.toLocaleDateString('fr-FR') + ' ' + 
         date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
};

const AdminAdmins = () => {
  const [admins, setAdmins] = useState<AdminDisplay[]>([]);
  const [filteredAdmins, setFilteredAdmins] = useState<AdminDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtres
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState<FilterType>("all");
  const [selectedStatus, setSelectedStatus] = useState<StatusType>("all");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // États pour les données enrichies (rôles, statuts, etc.)
  const [enrichedAdmins, setEnrichedAdmins] = useState<Array<AdminDisplay & {
    role: "super_admin" | "admin" | "moderator";
    status: "active" | "inactive";
    lastLogin: string;
    avatar: string;
  }>>([]);

  // Charger les données
  useEffect(() => {
    loadAdmins();
  }, []);

  // Appliquer les filtres
  useEffect(() => {
    filterAdmins();
  }, [enrichedAdmins, search, selectedRole, selectedStatus]);

  const loadAdmins = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getAllAdmins();
      setAdmins(data);
      
      // Enrichir les données avec des champs fictifs pour l'affichage
      const enriched = data.map(admin => ({
        ...admin,
        role: getRandomRole(admin.email),
        status: getRandomStatus(),
        lastLogin: getRandomLastLogin(),
        avatar: admin.initiales || admin.nom.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
      }));
      
      setEnrichedAdmins(enriched);
    } catch (err) {
      setError("Erreur lors du chargement des administrateurs");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterAdmins = () => {
    let filtered = [...enrichedAdmins];

    // Filtre par recherche
    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(a => 
        a.nom.toLowerCase().includes(query) ||
        a.email.toLowerCase().includes(query)
      );
    }

    // Filtre par rôle
    if (selectedRole !== "all") {
      filtered = filtered.filter(a => a.role === selectedRole);
    }

    // Filtre par statut
    if (selectedStatus !== "all") {
      filtered = filtered.filter(a => a.status === selectedStatus);
    }

    setFilteredAdmins(filtered);
    setCurrentPage(1);
  };

  // Dans le composant principal, ajouter ces états :
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<any>(null);
  const [formTitle, setFormTitle] = useState("");

  // Handlers CRUD
  const handleCreate = () => {
    setSelectedAdmin(null);
    setFormTitle("Nouvel administrateur");
    setShowForm(true);
  };

  const handleEdit = (admin: any) => {
    setSelectedAdmin(admin);
    setFormTitle("Modifier l'administrateur");
    setShowForm(true);
  };

  const handleView = (admin: any) => {
    setSelectedAdmin(admin);
    setShowViewModal(true);
  };

  const handleDelete = (admin: any) => {
    setSelectedAdmin(admin);
    setShowDeleteModal(true);
  };

  const handleFormSubmit = async (data: any) => {
    if (selectedAdmin) {
      await adminService.updateAdmin(data);
    } else {
      await adminService.createAdmin(data);
    }
    await loadAdmins();
    setShowForm(false);
  };

  const handleDeleteConfirm = async () => {
    if (selectedAdmin) {
      await adminService.deleteAdmin(selectedAdmin.id);
      await loadAdmins();
      setShowDeleteModal(false);
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredAdmins.length / itemsPerPage);
  const paginatedAdmins = filteredAdmins.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Statistiques
  const totalAdmins = enrichedAdmins.length;
  const superAdmins = enrichedAdmins.filter(a => a.role === "super_admin").length;
  const adminsCount = enrichedAdmins.filter(a => a.role === "admin").length;
  const moderators = enrichedAdmins.filter(a => a.role === "moderator").length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-[#006B3F] animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Chargement des administrateurs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-2">{error}</p>
          <button
            onClick={loadAdmins}
            className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Header avec logo et titre */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
            style={{
              background: "linear-gradient(145deg, #006B3F 0%, #00a85a 100%)",
              boxShadow: "0 8px 16px -4px rgba(0, 107, 63, 0.3)"
            }}
          >
            <Trophy className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">
              Administrateurs
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {filteredAdmins.length} administrateurs sur {totalAdmins}
            </p>
          </div>
        </div>
        
        <button 
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm transition-all duration-200"
          style={{
            background: "linear-gradient(135deg, #006B3F 0%, #00925a 100%)",
            boxShadow: "0 4px 12px rgba(0, 107, 63, 0.3)"
          }}
        >
          <Plus className="w-4 h-4" />
          Nouvel Administrateur
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {[
          { label: "Total Admins", value: totalAdmins, change: `${superAdmins} super admin`, icon: Shield, color: "from-[#006B3F] to-[#00925a]" },
          { label: "Super Admins", value: superAdmins, change: "Accès total", icon: Trophy, color: "from-[#FFCB00] to-[#FFE566]" },
          { label: "Administrateurs", value: adminsCount, change: "Gestion complète", icon: Edit, color: "from-[#006B3F] to-[#00a85a]" },
          { label: "Modérateurs", value: moderators, change: "Accès limité", icon: Filter, color: "from-[#B76E00] to-[#FFA500]" },
        ].map((stat, idx) => (
          <div key={idx} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                <p className="text-2xl font-bold text-[#1E293B]">{stat.value}</p>
                <p className="text-xs text-gray-400 mt-1">{stat.change}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-md`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un administrateur..."
                className="w-72 pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10 transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <div className="relative">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as FilterType)}
                className="appearance-none pl-4 pr-10 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10 bg-white"
              >
                <option value="all">Tous les rôles</option>
                <option value="super_admin">Super Admin</option>
                <option value="admin">Administrateur</option>
                <option value="moderator">Modérateur</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as StatusType)}
                className="appearance-none pl-4 pr-10 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10 bg-white"
              >
                <option value="all">Tous les statuts</option>
                <option value="active">Actif</option>
                <option value="inactive">Inactif</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
          
          {/* <div className="flex items-center gap-2">
            <button className="p-2.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors">
              <Filter className="w-4 h-4" />
            </button>
            <button className="p-2.5 rounded-lg border border-gray-200 text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors">
              <Download className="w-4 h-4" />
            </button>
          </div> */}
        </div>

        {/* Tableau des administrateurs */}
        {filteredAdmins.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Aucun administrateur trouvé</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50/50">
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Administrateur</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rôle</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                    <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Dernière connexion</th>
                    <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedAdmins.map((admin) => (
                    <tr key={admin.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#006B3F] to-[#00925a] flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                            {admin.initiales}
                          </div>
                          <div>
                            <p className="font-semibold text-[#1E293B]">{admin.nomComplet}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-gray-400" />
                          {admin.email}
                        </p>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${roleColors[admin.role]}`}>
                          {roleLabels[admin.role]}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusColors[admin.status]}`}>
                          {admin.status === "active" ? "Actif" : "Inactif"}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {admin.lastLogin.split(' ')[0]}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                          <Clock className="w-3 h-3" />
                          {admin.lastLogin.split(' ')[1]}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => handleView(admin)}
                            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                            title="Voir détails"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleEdit(admin)}
                            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                            title="Modifier"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(admin)}
                            className="p-2 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-gray-500">
                  Affichage <span className="font-medium text-[#1E293B]">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                  <span className="font-medium text-[#1E293B]">{Math.min(currentPage * itemsPerPage, filteredAdmins.length)}</span>{' '}
                  sur <span className="font-medium text-[#1E293B]">{filteredAdmins.length}</span> administrateurs
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
                  >
                    Précédent
                  </button>
                  
                  {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage <= 2) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 1) {
                      pageNum = totalPages - 2 + i;
                    } else {
                      pageNum = currentPage - 1 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === pageNum
                            ? 'bg-[#006B3F] text-white'
                            : 'border border-gray-200 text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F]'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      <AdminForm
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedAdmin}
        title={formTitle}
      />

      <DeleteAdminModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        adminName={selectedAdmin?.nomComplet || ''}
      />

      <AdminViewModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        admin={selectedAdmin}
      />
    </>
  );
};

export default AdminAdmins;