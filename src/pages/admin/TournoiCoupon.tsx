// pages/admin/AdminTournoiCoupons.tsx
import { useState, useEffect } from "react";
import { 
  Search, MoreVertical, Eye, Trash2, Edit, Plus,
  Loader, AlertCircle, Clock, CheckCircle, XCircle,
  ChevronLeft, ChevronRight, User, DollarSign, Award,
  Calendar, Trophy
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

// Services
import tournoiCouponService from "@/api/services/tournoiCouponService";

// Types
import { TournoiCouponDisplay, TournoiCouponState } from "@/data/models/TournoiCoupon";
import CreateTournoiCouponDialog from "./components/tournoiCoupon/CreateTournoiCouponDialog";
import DeleteTournoiCouponModal from "./components/tournoiCoupon/DeleteTournoiCouponModal";
import EditTournoiCouponDialog from "./components/tournoiCoupon/EditTournoiCouponDialog";
import ViewTournoiCouponDialog from "./components/tournoiCoupon/ViewTournoiCouponDialog";

// ============================================
// COMPOSANTS UTILITAIRES
// ============================================

const StatusBadge = ({ status }: { status: TournoiCouponState }) => {
  const config = {
    [TournoiCouponState.PENDING]: { 
      label: 'En attente', 
      icon: Clock, 
      className: 'bg-yellow-100 text-yellow-700 border-yellow-200' 
    },
    [TournoiCouponState.WIN]: { 
      label: 'GAGNER', 
      icon: CheckCircle, 
      className: 'bg-green-100 text-green-700 border-green-200' 
    },
    [TournoiCouponState.LOOSE]: { 
      label: 'PERDU', 
      icon: XCircle, 
      className: 'bg-red-100 text-red-700 border-red-200' 
    }
  };
  
  const cfg = config[status] || config[TournoiCouponState.PENDING];
  const Icon = cfg.icon;
  
  return (
    <Badge variant="outline" className={`gap-1.5 px-3 py-1 ${cfg.className}`}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </Badge>
  );
};

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

const AdminTournoiCoupons = () => {
  const [coupons, setCoupons] = useState<TournoiCouponDisplay[]>([]);
  const [filteredCoupons, setFilteredCoupons] = useState<TournoiCouponDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filtres
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TournoiCouponState | "all">("all");
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  
  // États pour les modals
  const [selectedCoupon, setSelectedCoupon] = useState<TournoiCouponDisplay | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Charger les données
  useEffect(() => {
    loadData();
  }, []);

  // Appliquer les filtres quand les données ou les filtres changent
  useEffect(() => {
    filterCoupons();
  }, [coupons, search, statusFilter]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const couponsData = await tournoiCouponService.getAllTournoiCoupons();
      setCoupons(couponsData);
    } catch (err) {
      setError("Erreur lors du chargement des coupons de tournoi");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterCoupons = () => {
    let filtered = [...coupons];

    // Filtre par statut
    if (statusFilter !== "all") {
      filtered = filtered.filter(c => c.etat === statusFilter);
    }

    // Filtre par recherche
    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(c => 
        c.userName.toLowerCase().includes(query) ||
        c.userPhone.includes(query) ||
        c.id.toLowerCase().includes(query)
      );
    }

    setFilteredCoupons(filtered);
    setCurrentPage(1);
  };

  // Pagination
  const totalPages = Math.ceil(filteredCoupons.length / itemsPerPage);
  const paginatedCoupons = filteredCoupons.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Handlers
  const handleView = (coupon: TournoiCouponDisplay) => {
    setSelectedCoupon(coupon);
    setShowViewDialog(true);
  };

  const handleEdit = (coupon: TournoiCouponDisplay) => {
    setSelectedCoupon(coupon);
    setShowEditDialog(true);
  };

  const handleDelete = (coupon: TournoiCouponDisplay) => {
    setSelectedCoupon(coupon);
    setShowDeleteModal(true);
  };

  const handleCreate = () => {
    setSelectedCoupon(null);
    setShowCreateDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCoupon) return;
    
    try {
      await tournoiCouponService.deleteTournoiCoupon(selectedCoupon.id);
      toast.success('Coupon de tournoi supprimé avec succès');
      await loadData();
      setShowDeleteModal(false);
      setSelectedCoupon(null);
    } catch (error) {
      toast.error('Erreur lors de la suppression');
      console.error(error);
    }
  };

  const handleEditSubmit = async (data: any) => {
    if (!selectedCoupon) return;
    
    try {
      await tournoiCouponService.updateTournoiCoupon(data);
      toast.success('Coupon de tournoi modifié avec succès');
      await loadData();
      setShowEditDialog(false);
      setSelectedCoupon(null);
    } catch (error) {
      toast.error('Erreur lors de la modification');
      console.error(error);
    }
  };

  const handleCreateSubmit = async (data: any) => {
    try {
      await tournoiCouponService.createTournoiCoupon(data);
      toast.success('Coupon de tournoi créé avec succès');
      await loadData();
      setShowCreateDialog(false);
    } catch (error) {
      toast.error('Erreur lors de la création');
      console.error(error);
    }
  };

  // Statistiques
  const stats = tournoiCouponService.calculateGlobalStats(coupons);

  // Vue liste (tableau)
  const ListView = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
      <table className="w-full min-w-[1000px]">
        <thead className="bg-gray-50/50">
          <tr>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">ID</th>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Mise</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Cote</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Gains</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Événements</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
            <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {paginatedCoupons.map((coupon) => (
            <tr key={coupon.id} className="hover:bg-gray-50/50 transition-colors">
              <td className="py-3 px-4">
                <span className="font-mono text-xs font-medium text-gray-600">
                  #{coupon.id.slice(0, 8)}
                </span>
              </td>
              <td className="py-3 px-4">
                <div className="flex flex-col">
                  <span className="font-medium text-[#1E293B]">{coupon.userName}</span>
                  <span className="text-xs text-gray-400">{coupon.userPhone}</span>
                </div>
              </td>
              <td className="py-3 px-4 text-center">
                <span className="text-sm font-semibold text-[#1E293B]">{coupon.amountFormatted}</span>
              </td>
              <td className="py-3 px-4 text-center">
                <span className="text-sm font-semibold text-primary">{coupon.totalOddsFormatted}</span>
              </td>
              <td className="py-3 px-4 text-center">
                <span className="text-sm font-semibold text-green-600">{coupon.gainsFormatted}</span>
              </td>
              <td className="py-3 px-4 text-center">
                <Badge variant="outline" className="bg-primary/5 text-xs">
                  {coupon.betsCount}
                </Badge>
              </td>
              <td className="py-3 px-4 text-center">
                <StatusBadge status={coupon.etat} />
              </td>
              <td className="py-3 px-4 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleView(coupon)}>
                      <Eye className="w-4 h-4 mr-2" />
                      Voir détails
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleEdit(coupon)}>
                      <Edit className="w-4 h-4 mr-2" />
                      Modifier
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      className="text-destructive"
                      onClick={() => handleDelete(coupon)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Supprimer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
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
          <Loader className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-500">Chargement des coupons de tournoi...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 font-medium mb-2">{error}</p>
          <Button onClick={loadData} className="bg-primary text-white">
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Coupons Tournoi</h1>
          <p className="text-sm text-gray-500 mt-1">
            {filteredCoupons.length} coupons sur {coupons.length}
          </p>
        </div>
        <Button onClick={handleCreate} className="bg-primary text-white">
          <Plus className="w-4 h-4 mr-2" />
          Nouveau coupon
        </Button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Total coupons</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.totalCoupons}</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">En attente</p>
          <p className="text-2xl font-bold text-yellow-600">{stats.couponsByStatus?.PENDING || 0}</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Gagnés</p>
          <p className="text-2xl font-bold text-green-600">{stats.couponsByStatus?.GAGNER || 0}</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Perdus</p>
          <p className="text-2xl font-bold text-red-600">{stats.couponsByStatus?.PERDU || 0}</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Montant total</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.totalAmount?.toLocaleString() || 0} FCFA</p>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Filtres par statut */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                statusFilter === "all"
                  ? "bg-primary text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Tous ({coupons.length})
            </button>
            <button
              onClick={() => setStatusFilter(TournoiCouponState.PENDING)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === TournoiCouponState.PENDING
                  ? "bg-yellow-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              En attente ({stats.couponsByStatus?.PENDING || 0})
            </button>
            <button
              onClick={() => setStatusFilter(TournoiCouponState.WIN)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === TournoiCouponState.WIN
                  ? "bg-green-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Gagnés ({stats.couponsByStatus?.GAGNER || 0})
            </button>
            <button
              onClick={() => setStatusFilter(TournoiCouponState.LOOSE)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === TournoiCouponState.LOOSE
                  ? "bg-red-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              Perdus ({stats.couponsByStatus?.PERDU || 0})
            </button>
          </div>

          {/* Recherche */}
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              placeholder="Rechercher un coupon..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Message si aucun coupon */}
      {filteredCoupons.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun coupon trouvé</h3>
          <p className="text-sm text-gray-500 mb-6">
            Aucun coupon de tournoi ne correspond aux critères de recherche.
          </p>
          <button
            onClick={() => {
              setStatusFilter("all");
              setSearch("");
            }}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          {/* Tableau des coupons */}
          <ListView />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-3">
              <p className="text-sm text-gray-500">
                Affichage <span className="font-medium text-[#1E293B]">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                <span className="font-medium text-[#1E293B]">
                  {Math.min(currentPage * itemsPerPage, filteredCoupons.length)}
                </span>{' '}
                sur <span className="font-medium text-[#1E293B]">{filteredCoupons.length}</span> coupons
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === page
                        ? 'bg-primary text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <ViewTournoiCouponDialog
        isOpen={showViewDialog}
        onClose={() => {
          setShowViewDialog(false);
          setSelectedCoupon(null);
        }}
        coupon={selectedCoupon}
      />

      <EditTournoiCouponDialog
        isOpen={showEditDialog}
        onClose={() => {
          setShowEditDialog(false);
          setSelectedCoupon(null);
        }}
        onSubmit={handleEditSubmit}
        initialData={selectedCoupon}
      />

      <CreateTournoiCouponDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSubmit={handleCreateSubmit}
      />

      <DeleteTournoiCouponModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedCoupon(null);
        }}
        onConfirm={handleDeleteConfirm}
        couponInfo={selectedCoupon ? `${selectedCoupon.userName} - ${selectedCoupon.amountFormatted}` : ''}
      />
    </div>
  );
};

export default AdminTournoiCoupons;