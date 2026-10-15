// // AdminUsers.tsx
// import { useState, useEffect } from "react";
// import {
//   Search, Filter, MoreVertical, Phone, Eye, Ban, Trash2, 
//   RefreshCw, AlertCircle, ChevronLeft, ChevronRight, 
//   UserCheck, UserX, UserMinus, Wallet, Calendar, Shield,
//   Edit, Download, Mail, MapPin, Award
// } from "lucide-react";
// import userService from "@/api/services/userServices";
// import { UserDisplay, SexEnum } from "@/data/models/User";

// // Types pour les filtres
// type FilterType = "all" | "active" | "inactive" | "reset";
// type SortType = "name" | "date" | "balance";

// const AdminUsers = () => {
//   const [users, setUsers] = useState<UserDisplay[]>([]);
//   const [filteredUsers, setFilteredUsers] = useState<UserDisplay[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // Filtres
//   const [search, setSearch] = useState("");
//   const [filterStatus, setFilterStatus] = useState<FilterType>("all");
//   const [sortBy, setSortBy] = useState<SortType>("date");

//   // Pagination
//   const [currentPage, setCurrentPage] = useState(1);
//   const itemsPerPage = 10;

//   // Charger les données
//   useEffect(() => {
//     loadUsers();
//   }, []);

//   // Appliquer les filtres
//   useEffect(() => {
//     filterUsers();
//   }, [users, search, filterStatus, sortBy]);

//   const loadUsers = async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const data = await userService.getAllUsers();
//       setUsers(data);
//     } catch (err) {
//       setError("Erreur lors du chargement des utilisateurs");
//       console.error(err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const filterUsers = () => {
//     let filtered = [...users];

//     // Filtre par recherche
//     if (search) {
//       const query = search.toLowerCase();
//       filtered = filtered.filter(u => 
//         u.nomComplet.toLowerCase().includes(query) ||
//         u.phone.toLowerCase().includes(query) ||
//         u.email?.toLowerCase().includes(query) ||
//         u.country?.toLowerCase().includes(query)
//       );
//     }

//     // Filtre par statut
//     if (filterStatus !== "all") {
//       filtered = filtered.filter(u => {
//         if (filterStatus === "active") return u.isActivated && !u.askForReset;
//         if (filterStatus === "inactive") return !u.isActivated;
//         if (filterStatus === "reset") return u.askForReset;
//         return true;
//       });
//     }

//     // Tri
//     filtered.sort((a, b) => {
//       if (sortBy === "name") return a.nomComplet.localeCompare(b.nomComplet);
//       if (sortBy === "balance") return b.solde - a.solde;
//       return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
//     });

//     setFilteredUsers(filtered);
//     setCurrentPage(1);
//   };

//   // Pagination
//   const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
//   const paginatedUsers = filteredUsers.slice(
//     (currentPage - 1) * itemsPerPage,
//     currentPage * itemsPerPage
//   );

//   // Statistiques
//   const totalBalance = users.reduce((sum, u) => sum + u.solde, 0);
//   const activeUsers = users.filter(u => u.isActivated && !u.askForReset).length;
//   const inactiveUsers = users.filter(u => !u.isActivated).length;
//   const resetRequests = users.filter(u => u.askForReset).length;

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center min-h-[400px]">
//         <div className="text-center">
//           <RefreshCw className="w-8 h-8 text-[#006B3F] animate-spin mx-auto mb-4" />
//           <p className="text-gray-500">Chargement des utilisateurs...</p>
//         </div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="flex items-center justify-center min-h-[400px]">
//         <div className="text-center">
//           <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
//           <p className="text-red-600 mb-2">{error}</p>
//           <button
//             onClick={loadUsers}
//             className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
//           >
//             Réessayer
//           </button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
//       {/* En-tête */}
//       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
//         <div>
//           <h1 className="text-2xl font-bold text-gray-900">Gestion des Utilisateurs</h1>
//           <p className="text-sm text-gray-500 mt-0.5">
//             {filteredUsers.length} utilisateurs sur {users.length}
//           </p>
//         </div>

//         {/* <div className="flex items-center gap-2">
//           <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
//             <Download className="w-4 h-4" />
//             Exporter
//           </button>
//         </div> */}
//       </div>

//       {/* Stats Cards */}
//       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
//         <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
//           <div className="flex items-start justify-between">
//             <div>
//               <p className="text-sm text-gray-500 mb-1">Total utilisateurs</p>
//               <p className="text-2xl font-bold text-gray-900">{users.length}</p>
//             </div>
//             <div className="w-10 h-10 rounded-lg bg-[#006B3F]/10 flex items-center justify-center">
//               <Shield className="w-5 h-5 text-[#006B3F]" />
//             </div>
//           </div>
//         </div>

//         <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
//           <div className="flex items-start justify-between">
//             <div>
//               <p className="text-sm text-gray-500 mb-1">Solde total</p>
//               <p className="text-2xl font-bold text-[#006B3F]">{totalBalance.toLocaleString()} FCFA</p>
//             </div>
//             <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
//               <Wallet className="w-5 h-5 text-green-600" />
//             </div>
//           </div>
//         </div>

//         <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
//           <div className="flex items-start justify-between">
//             <div>
//               <p className="text-sm text-gray-500 mb-1">Actifs</p>
//               <p className="text-2xl font-bold text-green-600">{activeUsers}</p>
//             </div>
//             <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
//               <UserCheck className="w-5 h-5 text-green-600" />
//             </div>
//           </div>
//         </div>

//         <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
//           <div className="flex items-start justify-between">
//             <div>
//               <p className="text-sm text-gray-500 mb-1">Demandes reset</p>
//               <p className="text-2xl font-bold text-yellow-600">{resetRequests}</p>
//             </div>
//             <div className="w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center">
//               <AlertCircle className="w-5 h-5 text-yellow-600" />
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Filtres */}
//       <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
//         <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
//           <div className="flex items-center gap-2 flex-wrap">
//             <button
//               onClick={() => setFilterStatus("all")}
//               className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
//                 filterStatus === "all"
//                   ? "bg-[#006B3F] text-white"
//                   : "text-gray-600 hover:bg-gray-100"
//               }`}
//             >
//               Tous ({users.length})
//             </button>
//             <button
//               onClick={() => setFilterStatus("active")}
//               className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
//                 filterStatus === "active"
//                   ? "bg-green-600 text-white"
//                   : "text-gray-600 hover:bg-gray-100"
//               }`}
//             >
//               <UserCheck className="w-4 h-4 inline mr-1" />
//               Actifs ({activeUsers})
//             </button>
//             <button
//               onClick={() => setFilterStatus("inactive")}
//               className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
//                 filterStatus === "inactive"
//                   ? "bg-gray-600 text-white"
//                   : "text-gray-600 hover:bg-gray-100"
//               }`}
//             >
//               <UserX className="w-4 h-4 inline mr-1" />
//               Inactifs ({inactiveUsers})
//             </button>
//             <button
//               onClick={() => setFilterStatus("reset")}
//               className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
//                 filterStatus === "reset"
//                   ? "bg-yellow-600 text-white"
//                   : "text-gray-600 hover:bg-gray-100"
//               }`}
//             >
//               <AlertCircle className="w-4 h-4 inline mr-1" />
//               Reset ({resetRequests})
//             </button>
//           </div>

//           <div className="flex items-center gap-3">
//             <div className="relative">
//               <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
//               <input
//                 type="text"
//                 placeholder="Rechercher un utilisateur..."
//                 className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
//                 value={search}
//                 onChange={(e) => setSearch(e.target.value)}
//               />
//             </div>

//             <select
//               value={sortBy}
//               onChange={(e) => setSortBy(e.target.value as SortType)}
//               className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
//             >
//               <option value="date">Trier par date</option>
//               <option value="name">Trier par nom</option>
//               <option value="balance">Trier par solde</option>
//             </select>
//           </div>
//         </div>
//       </div>

//       {/* Tableau des utilisateurs */}
//       {filteredUsers.length === 0 ? (
//         <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
//           <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//             <UserX className="w-10 h-10 text-gray-400" />
//           </div>
//           <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun utilisateur trouvé</h3>
//           <p className="text-sm text-gray-500 mb-6">
//             Aucun utilisateur ne correspond aux critères de recherche.
//           </p>
//           <button
//             onClick={() => {
//               setSearch("");
//               setFilterStatus("all");
//             }}
//             className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
//           >
//             Réinitialiser les filtres
//           </button>
//         </div>
//       ) : (
//         <>
//           <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
//             <div className="overflow-x-auto">
//               <table className="w-full text-sm">
//                 <thead className="bg-gray-50">
//                   <tr>
//                     <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
//                     <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
//                     <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Solde</th>
//                     <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
//                     <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Inscription</th>
//                     <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-gray-100">
//                   {paginatedUsers.map((user) => (
//                     <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
//                       {/* Utilisateur */}
//                       <td className="py-3 px-4">
//                         <div className="flex items-center gap-3">
//                           <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#006B3F]/10 to-[#00925a]/10 flex items-center justify-center text-[#006B3F] font-bold text-sm border border-gray-200 overflow-hidden">
//                             {user.avatarUrl && user.avatarUrl !== '/default-avatar.png' ? (
//                               <img src={user.avatarUrl} alt={user.nomComplet} className="w-full h-full object-cover" />
//                             ) : (
//                               user.initiales
//                             )}
//                           </div>
//                           <div>
//                             <p className="font-semibold text-gray-900">{user.nomComplet}</p>
//                             <div className="flex items-center gap-2 mt-0.5">
//                               {user.sex && (
//                                 <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
//                                   {user.sex === SexEnum.MALE ? 'H' : user.sex === SexEnum.FEMALE ? 'F' : 'Autre'}
//                                 </span>
//                               )}
//                               {user.country && (
//                                 <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
//                                   <MapPin className="w-2.5 h-2.5" />
//                                   {user.country}
//                                 </span>
//                               )}
//                             </div>
//                           </div>
//                         </div>
//                       </td>

//                       {/* Contact */}
//                       <td className="py-3 px-4">
//                         <div>
//                           <p className="text-sm text-gray-900 flex items-center gap-1.5">
//                             <Phone className="w-3.5 h-3.5 text-gray-400" />
//                             {user.phone}
//                           </p>
//                           {user.email && (
//                             <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-1">
//                               <Mail className="w-3 h-3 text-gray-400" />
//                               {user.email}
//                             </p>
//                           )}
//                         </div>
//                       </td>

//                       {/* Solde */}
//                       <td className="py-3 px-4 text-right">
//                         <p className="font-semibold text-[#006B3F]">{user.soldeFormatted}</p>
//                       </td>

//                       {/* Statut */}
//                       <td className="py-3 px-4">
//                         <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${user.statusColor}`}>
//                           {user.statusLabel}
//                         </span>
//                       </td>

//                       {/* Inscription */}
//                       <td className="py-3 px-4">
//                         <p className="text-sm text-gray-600 flex items-center gap-1.5">
//                           <Calendar className="w-3.5 h-3.5 text-gray-400" />
//                           {new Date(user.createdAt || '').toLocaleDateString('fr-FR')}
//                         </p>
//                       </td>

//                       {/* Actions */}
//                       <td className="py-3 px-4 text-right">
//                         <div className="flex items-center justify-end gap-1">
//                           <button 
//                             className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
//                             title="Voir détails"
//                           >
//                             <Eye className="w-4 h-4" />
//                           </button>
//                           <button 
//                             className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
//                             title="Modifier"
//                           >
//                             <Edit className="w-4 h-4" />
//                           </button>
//                           <button 
//                             className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
//                             title="Supprimer"
//                           >
//                             <Trash2 className="w-4 h-4" />
//                           </button>
//                         </div>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           </div>

//           {/* Pagination */}
//           {totalPages > 1 && (
//             <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
//               <p className="text-xs text-gray-500">
//                 Affichage <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
//                 <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredUsers.length)}</span>{' '}
//                 sur <span className="font-medium">{filteredUsers.length}</span> utilisateurs
//               </p>
              
//               <div className="flex items-center gap-2">
//                 <button
//                   onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
//                   disabled={currentPage === 1}
//                   className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
//                 >
//                   <ChevronLeft className="w-4 h-4" />
//                 </button>
                
//                 {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
//                   let pageNum;
//                   if (totalPages <= 5) {
//                     pageNum = i + 1;
//                   } else if (currentPage <= 3) {
//                     pageNum = i + 1;
//                   } else if (currentPage >= totalPages - 2) {
//                     pageNum = totalPages - 4 + i;
//                   } else {
//                     pageNum = currentPage - 2 + i;
//                   }
                  
//                   return (
//                     <button
//                       key={pageNum}
//                       onClick={() => setCurrentPage(pageNum)}
//                       className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
//                         currentPage === pageNum
//                           ? 'bg-[#006B3F] text-white'
//                           : 'text-gray-600 hover:bg-gray-100'
//                       }`}
//                     >
//                       {pageNum}
//                     </button>
//                   );
//                 })}
                
//                 <button
//                   onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
//                   disabled={currentPage === totalPages}
//                   className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
//                 >
//                   <ChevronRight className="w-4 h-4" />
//                 </button>
//               </div>
//             </div>
//           )}
//         </>
//       )}
//     </div>
//   );
// };

// export default AdminUsers;




// AdminUsers.tsx (version mise à jour)
import { useState, useEffect } from "react";
import {
  Search, Filter, MoreVertical, Phone, Eye, Ban, Trash2, 
  RefreshCw, AlertCircle, ChevronLeft, ChevronRight, 
  UserCheck, UserX, UserMinus, Wallet, Calendar, Shield,
  Edit, Download, Mail, MapPin, Award, UserPlus
} from "lucide-react";
import { LoadingData } from "@/components/ui/LoadingData";
import { useOrganizations, useUsers } from "@/hooks/useAdminQueries";
import { UserDisplay, SexEnum } from "@/data/models/User";
import userService from "@/api/services/userServices";
import { toast } from "sonner";
import CreateUserForm from "./components/users/CreateUserModal";
import Modal from "./components/users/Modal";
import UpdateUserForm from "./components/users/UpdateUserForm";
import DeleteConfirmation from "./components/users/DeleteModal";

// Types pour les filtres
type FilterType = "all" | "active" | "inactive" | "blocked" | "reset";
type SortType = "name" | "date" | "balance";

const AdminUsers = () => {
  const { data: users = [], isLoading, isError, error, refetch } = useUsers();
  const { data: organizations = [] } = useOrganizations();
  const [filteredUsers, setFilteredUsers] = useState<UserDisplay[]>([]);

  // Filtres
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterType>("all");
  const [sortBy, setSortBy] = useState<SortType>("date");
  const [filterRole, setFilterRole] = useState("");
  const [filterOrganization, setFilterOrganization] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [updatingAccountId, setUpdatingAccountId] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserDisplay | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Charger les données
  useEffect(() => {
    loadUsers();
  }, []);

  // Appliquer les filtres
  useEffect(() => {
    filterUsers();
  }, [users, search, filterStatus, sortBy, filterRole, filterOrganization]);

  const loadUsers = () => refetch();

  const filterUsers = () => {
    let filtered = [...users];

    // Filtre par recherche
    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(u => 
        u.nomComplet.toLowerCase().includes(query) ||
        u.phone.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.country?.toLowerCase().includes(query)
      );
    }

    // Filtre par statut
    if (filterStatus !== "all") {
      filtered = filtered.filter(u => {
        if (filterStatus === "blocked") return u.isBlocked === true || u.status?.toLowerCase() === "blocked";
        if (filterStatus === "active") return u.isActivated && !u.askForReset;
        if (filterStatus === "inactive") return !u.isActivated && !u.isBlocked;
        if (filterStatus === "reset") return u.askForReset;
        return true;
      });
    }
    if (filterRole) filtered = filtered.filter((user) => user.role === filterRole);
    if (filterOrganization) filtered = filtered.filter((user) => user.organizationId === filterOrganization);

    // Tri
    filtered.sort((a, b) => {
      if (sortBy === "name") return a.nomComplet.localeCompare(b.nomComplet);
      if (sortBy === "balance") return b.solde - a.solde;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    setFilteredUsers(filtered);
    setCurrentPage(1);
  };

  // Gestion des utilisateurs
  const handleCreateUser = () => {
    setShowCreateModal(true);
  };

  const handleEditUser = (user: UserDisplay) => {
    setSelectedUser(user);
    setShowUpdateModal(true);
  };

  const handleDeleteUser = (user: UserDisplay) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedUser) return;
    
    setDeleteLoading(true);
    try {
      await userService.deleteUser(selectedUser.id);
      await loadUsers();
      setShowDeleteModal(false);
      setSelectedUser(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Erreur lors de la suppression");
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleModalSuccess = () => {
    setShowCreateModal(false);
    setShowUpdateModal(false);
    loadUsers();
  };

  const handleAccountStatus = async (user: UserDisplay) => {
    setUpdatingAccountId(user.id);
    setActionError(null);
    try {
      const isBlocked = user.isBlocked === true || user.status?.toLowerCase() === 'blocked';
      await userService.updateAccountStatus(user.id, isBlocked ? 'ACTIVE' : 'BLOCKED');
      toast.success(isBlocked ? 'Compte débloqué' : 'Compte bloqué');
      await loadUsers();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Impossible de modifier le statut du compte.';
      setActionError(message);
      toast.error(message);
    } finally {
      setUpdatingAccountId(null);
    }
  };

  const handleAccountRole = async (user: UserDisplay, value: string) => {
    if (value !== 'SUPER_ADMIN' && value !== 'ORGANISATION') return;
    setUpdatingAccountId(user.id);
    setActionError(null);
    try {
      await userService.updateAccountRole(user.id, value);
      toast.success('Rôle mis à jour');
      await loadUsers();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Impossible de modifier le rôle.';
      setActionError(message);
      toast.error(message);
    } finally {
      setUpdatingAccountId(null);
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Statistiques
  const totalBalance = users.reduce((sum, u) => sum + u.solde, 0);
  const activeUsers = users.filter(u => u.isActivated && !u.askForReset).length;
  const inactiveUsers = users.filter(u => !u.isActivated && !u.isBlocked).length;
  const blockedUsers = users.filter(u => u.isBlocked === true || u.status?.toLowerCase() === 'blocked').length;
  const resetRequests = users.filter(u => u.askForReset).length;

  if (isLoading) {
    return <LoadingData message="Chargement des utilisateurs..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-2">{error?.message ?? 'Erreur lors du chargement des utilisateurs'}</p>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      {/* En-tête avec bouton Nouvel utilisateur */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des Utilisateurs</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {filteredUsers.length} utilisateurs sur {users.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCreateUser}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Nouvel utilisateur
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total utilisateurs</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#006B3F]/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#006B3F]" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Solde total</p>
              <p className="text-2xl font-bold text-[#006B3F]">{totalBalance.toLocaleString()} FCFA</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Actifs</p>
              <p className="text-2xl font-bold text-green-600">{activeUsers}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Demandes reset</p>
              <p className="text-2xl font-bold text-yellow-600">{resetRequests}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setFilterStatus("all")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterStatus === "all"
                  ? "bg-[#006B3F] text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Tous ({users.length})
            </button>
            <button
              onClick={() => setFilterStatus("active")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterStatus === "active"
                  ? "bg-green-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <UserCheck className="w-4 h-4 inline mr-1" />
              Actifs ({activeUsers})
            </button>
            <button
              onClick={() => setFilterStatus("inactive")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterStatus === "inactive"
                  ? "bg-gray-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <UserX className="w-4 h-4 inline mr-1" />
              Inactifs ({inactiveUsers})
            </button>
            <button
              onClick={() => setFilterStatus("blocked")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterStatus === "blocked" ? "bg-red-600 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Ban className="w-4 h-4 inline mr-1" />
              Bloqués ({blockedUsers})
            </button>
            <button
              onClick={() => setFilterStatus("reset")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filterStatus === "reset"
                  ? "bg-yellow-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <AlertCircle className="w-4 h-4 inline mr-1" />
              Reset ({resetRequests})
            </button>
          </div>

          <div className="flex items-center gap-3">
            <select
              aria-label="Filtrer par rôle"
              value={filterRole}
              onChange={(event) => setFilterRole(event.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
            >
              <option value="">Tous les rôles</option>
              <option value="SUPER_ADMIN">Super administrateur</option>
              <option value="ORGANISATION">Organisation</option>
            </select>
            <select
              aria-label="Filtrer par organisation"
              value={filterOrganization}
              onChange={(event) => setFilterOrganization(event.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm"
            >
              <option value="">Toutes les organisations</option>
              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>{organization.name}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un utilisateur..."
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortType)}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
            >
              <option value="date">Trier par date</option>
              <option value="name">Trier par nom</option>
              <option value="balance">Trier par solde</option>
            </select>
          </div>
        </div>
      </div>

      {actionError && <p role="alert" className="text-sm text-red-600">{actionError}</p>}

      {/* Tableau des utilisateurs */}
      {filteredUsers.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserX className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun utilisateur trouvé</h3>
          <p className="text-sm text-gray-500 mb-6">
            Aucun utilisateur ne correspond aux critères de recherche.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setFilterStatus("all");
            }}
            className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Solde</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rôle / Organisation</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Inscription</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                      {/* Utilisateur */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#006B3F]/10 to-[#00925a]/10 flex items-center justify-center text-[#006B3F] font-bold text-sm border border-gray-200 overflow-hidden">
                            {user.avatarUrl && user.avatarUrl !== '/default-avatar.png' ? (
                              <img src={user.avatarUrl} alt={user.nomComplet} className="w-full h-full object-cover" />
                            ) : (
                              user.initiales
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{user.nomComplet}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              {user.sex && (
                                <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                                  {user.sex === SexEnum.MALE ? 'H' : user.sex === SexEnum.FEMALE ? 'F' : 'Autre'}
                                </span>
                              )}
                              {user.country && (
                                <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                                  <MapPin className="w-2.5 h-2.5" />
                                  {user.country}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm text-gray-900 flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-gray-400" />
                            {user.phone}
                          </p>
                          {user.email && (
                            <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-1">
                              <Mail className="w-3 h-3 text-gray-400" />
                              {user.email}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Solde */}
                      <td className="py-3 px-4 text-right">
                        <p className="font-semibold text-[#006B3F]">{user.soldeFormatted}</p>
                      </td>

                      {/* Statut */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${user.statusColor}`}>
                          {user.statusLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-xs font-medium">{user.role || "Utilisateur"}</p>
                        <p className="text-xs text-gray-500">
                          {organizations.find((organization) => organization.id === user.organizationId)?.name ?? user.organizationId ?? "—"}
                        </p>
                      </td>

                      {/* Inscription */}
                      <td className="py-3 px-4">
                        <p className="text-sm text-gray-600 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {new Date(user.createdAt || '').toLocaleDateString('fr-FR')}
                        </p>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <select
                            aria-label={`Rôle de ${user.nomComplet}`}
                            className="max-w-32 rounded border px-1.5 py-1 text-xs"
                            value={user.role === "SUPER_ADMIN" || user.role === "ORGANISATION" ? user.role : ""}
                            disabled={updatingAccountId === user.id}
                            onChange={(event) => void handleAccountRole(user, event.target.value)}
                          >
                            <option value="">Rôle…</option>
                            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                            <option value="ORGANISATION">ORGANISATION</option>
                          </select>
                          <button
                            onClick={() => void handleAccountStatus(user)}
                            disabled={updatingAccountId === user.id}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 disabled:opacity-50"
                            title={user.isBlocked ? "Débloquer le compte" : "Bloquer le compte"}
                          >
                            {user.isBlocked ? <UserPlus className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                          </button>
                          {/* <button 
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                            title="Voir détails"
                          >
                            <Eye className="w-4 h-4" />
                          </button> */}
                          <button 
                            onClick={() => handleEditUser(user)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                            title="Modifier"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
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
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="text-xs text-gray-500">
                Affichage <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredUsers.length)}</span>{' '}
                sur <span className="font-medium">{filteredUsers.length}</span> utilisateurs
              </p>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                        currentPage === pageNum
                          ? 'bg-[#006B3F] text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Créer un nouvel utilisateur"
        size="lg"
      >
        <CreateUserForm
          onSuccess={handleModalSuccess}
          onCancel={() => setShowCreateModal(false)}
        />
      </Modal>

      <Modal
        isOpen={showUpdateModal}
        onClose={() => setShowUpdateModal(false)}
        title="Modifier l'utilisateur"
        size="lg"
      >
        {selectedUser && (
          <UpdateUserForm
            user={selectedUser}
            onSuccess={handleModalSuccess}
            onCancel={() => setShowUpdateModal(false)}
          />
        )}
      </Modal>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Confirmation de suppression"
        size="sm"
      >
        {selectedUser && (
          <DeleteConfirmation
            userName={selectedUser.nomComplet}
            onConfirm={confirmDelete}
            onCancel={() => setShowDeleteModal(false)}
            loading={deleteLoading}
          />
        )}
      </Modal>
    </div>
  );
};

export default AdminUsers;