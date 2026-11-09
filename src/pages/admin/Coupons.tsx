// AdminCoupons.tsx
import { useState } from "react";
import { 
  Search, MoreVertical, Eye, Trash2, AlertCircle, Clock, CheckCircle, XCircle, Award
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingData } from "@/components/ui/LoadingData";
import { Input } from "@/components/ui/input";
import { useCoupons, useOrganizations, useTournois, useUsers } from "@/hooks/useAdminQueries";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { useTournament } from "@/contexts/TournamentContext";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

// Services
import couponService from "@/api/services/couponService";

// Types
import { CouponDisplay, CouponState } from "@/data/models/Coupon";
import { getRelationId, getRelationName } from "@/data/models/EntityRelation";
import { useClientPagination } from "@/hooks/useClientPagination";
import ClientPagination from "@/components/ui/ClientPagination";

// Composants
import ViewCouponDialog from "./components/coupons/ViewCouponDialog";

const EMPTY_COUPONS: CouponDisplay[] = [];

// ============================================
// COMPOSANTS UTILITAIRES
// ============================================

const StatusBadge = ({ status }: { status: CouponState }) => {
  const config = {
    [CouponState.PENDING]: { 
      label: 'En attente', 
      icon: Clock, 
      className: 'bg-yellow-100 text-yellow-700 border-yellow-200' 
    },
    [CouponState.WIN]: { 
      label: 'GAGNER', 
      icon: CheckCircle, 
      className: 'bg-green-100 text-green-700 border-green-200' 
    },
    [CouponState.LOOSE]: { 
      label: 'PERDU', 
      icon: XCircle, 
      className: 'bg-red-100 text-red-700 border-red-200' 
    }
  };
  
  const cfg = config[status] || config[CouponState.PENDING];
  const Icon = cfg.icon;
  
  return (
    <Badge variant="outline" className={`gap-1.5 px-3 py-1 ${cfg.className}`}>
      <Icon className="w-3.5 h-3.5" />
      {cfg.label}
    </Badge>
  );
};

// ============================================
// MODAL DE CONFIRMATION SUPPRESSION
// ============================================

interface DeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  userName: string;
}

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, userName }: DeleteConfirmModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="w-5 h-5" />
            Confirmer la suppression
          </DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <p className="text-foreground">
            Êtes-vous sûr de vouloir supprimer le coupon de{' '}
            <span className="font-semibold">{userName}</span> ?
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Cette action est irréversible.
          </p>
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={loading}>
            {loading ? 'Suppression...' : 'Supprimer'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

const AdminCoupons = () => {
  const { role } = useAdminAuth();
  const { activeOrganization, activeTournoi } = useTournament();
  const isSuperAdmin = role === "SUPER_ADMIN";
  const organizationId = isSuperAdmin ? undefined : activeOrganization?.id;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CouponState | "all">("all");
  const [selectedOrganizationId, setSelectedOrganizationId] = useState("");
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const organizationsQuery = useOrganizations(isSuperAdmin);
  const tournamentsQuery = useTournois(isSuperAdmin);
  const usersQuery = useUsers(isSuperAdmin);
  const {
    data: couponsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useCoupons(organizationId, isSuperAdmin || Boolean(organizationId), isSuperAdmin ? undefined : activeTournoi?.id);
  const coupons = couponsData ?? EMPTY_COUPONS;
  const organizations = organizationsQuery.data ?? [];
  const tournamentsData = tournamentsQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const organizationNames = new Map(organizations.map((organization) => [organization.id, organization.name]));
  const tournamentNames = new Map(tournamentsData.map((tournament) => [tournament.id, tournament.editionDisplay ?? tournament.name]));
  const enrichedCoupons = coupons.map((coupon) => {
    const userId = typeof coupon.user === 'string' ? coupon.user : coupon.user?.id;
    const relatedUser = users.find((user) => user.id === userId);
    const organizationId = coupon.organizationId ?? coupon.organisationId
      ?? getRelationId(coupon.organization) ?? getRelationId(coupon.organisation);
    const tournamentId = coupon.tournoiId ?? coupon.tournamentId
      ?? getRelationId(coupon.tournoi) ?? getRelationId(coupon.tournament);
    return {
      ...coupon,
      organizationName: coupon.organizationName
        || getRelationName(coupon.organization)
        || getRelationName(coupon.organisation)
        || (organizationId ? organizationNames.get(organizationId) : undefined),
      tournoiName: coupon.tournoiName
        || getRelationName(coupon.tournoi)
        || getRelationName(coupon.tournament)
        || (tournamentId ? tournamentNames.get(tournamentId) : undefined),
      userName: coupon.userName !== 'Utilisateur inconnu'
        ? coupon.userName
        : relatedUser?.nomComplet || coupon.userName,
      userPhone: coupon.userPhone || relatedUser?.phone || '',
    };
  });
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredCoupons = enrichedCoupons.filter((coupon) => {
    const couponOrganizationId = coupon.organizationId ?? coupon.organisationId
      ?? getRelationId(coupon.organization) ?? getRelationId(coupon.organisation);
    const couponTournamentId = coupon.tournoiId ?? coupon.tournamentId
      ?? getRelationId(coupon.tournoi) ?? getRelationId(coupon.tournament);
    const couponDate = new Date(coupon.createdAt ?? 0);
    const dateStart = startDate ? new Date(`${startDate}T00:00:00`) : undefined;
    const dateEnd = endDate ? new Date(`${endDate}T23:59:59.999`) : undefined;
    const matchesSearch = !normalizedSearch || [
      coupon.userName,
      coupon.userPhone,
      coupon.organizationName,
      coupon.tournoiName,
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
    return matchesSearch
      && (statusFilter === 'all' || coupon.etat === statusFilter)
      && (!isSuperAdmin || !selectedOrganizationId || couponOrganizationId === selectedOrganizationId)
      && (!isSuperAdmin || !selectedTournamentId || couponTournamentId === selectedTournamentId)
      && (!dateStart || couponDate >= dateStart)
      && (!dateEnd || couponDate <= dateEnd);
  });
  const filterKey = [search, statusFilter, selectedOrganizationId, selectedTournamentId, startDate, endDate].join('|');
  const pagination = useClientPagination(filteredCoupons, filterKey);
  const paginatedCoupons = pagination.paginatedItems;
  const tournaments = (tournamentsQuery.data ?? []).filter((tournament) =>
    !selectedOrganizationId || (tournament.organizationId ?? tournament.organization?.id) === selectedOrganizationId,
  );
  
  // États pour les modals
  const [selectedCoupon, setSelectedCoupon] = useState<CouponDisplay | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const loadData = () => refetch();

  // Handlers
  const handleView = (coupon: CouponDisplay) => {
    setSelectedCoupon(coupon);
    setShowDetails(true);
  };

  const handleDelete = async () => {
    if (!selectedCoupon) return;
    
    try {
      await couponService.deleteCoupon(selectedCoupon.id);
      toast.success('Coupon supprimé avec succès');
      await loadData();
      setShowDeleteConfirm(false);
      setSelectedCoupon(null);
    } catch (error) {
      toast.error('Erreur lors de la suppression');
      console.error(error);
    }
  };

  // Statistiques
  const stats = couponService.calculateGlobalStats(coupons);

  // Vue liste (tableau)
  const ListView = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
      <table className="w-full min-w-[1100px]">
        <thead className="bg-gray-50/50">
          <tr>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Organisation</th>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tournoi</th>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Mise</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Cote</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Gains</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Événements</th>
            <th className="text-center py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
            <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
            <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {paginatedCoupons.map((coupon) => (
            <tr key={coupon.id} className="hover:bg-gray-50/50 transition-colors">
              <td className="py-3 px-4">{coupon.organizationName ?? '—'}</td>
              <td className="py-3 px-4">{coupon.tournoiName ?? '—'}</td>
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
              <td className="py-3 px-4">{coupon.dateFormatted}</td>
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
                    {isSuperAdmin && (
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => {
                          setSelectedCoupon(coupon);
                          setShowDeleteConfirm(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Supprimer
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (!isSuperAdmin && !organizationId) {
    return <div className="p-6 text-sm text-muted-foreground">Aucune organisation sélectionnée.</div>;
  }

  if (isLoading) {
    return <LoadingData message="Chargement des coupons..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 font-medium mb-2">{error?.message ?? 'Erreur lors du chargement des coupons'}</p>
          <Button onClick={() => refetch()} className="bg-primary text-white">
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
          <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Coupons</h1>
          <p className="text-sm text-gray-500 mt-1">
            {isSuperAdmin
              ? `${coupons.length} coupons — toutes organisations et tous tournois`
              : `Coupons${activeTournoi ? ` du tournoi ${activeTournoi.name}` : ` placés dans les tournois de ${activeOrganization?.name ?? "votre organisation"}`}`}
          </p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Total coupons</p>
          <p className="text-2xl font-bold text-[#1E293B]">{coupons.length}</p>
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
              onClick={() => { setStatusFilter("all"); pagination.resetPage(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                statusFilter === "all"
                  ? "bg-primary text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Tous ({coupons.length})
            </button>
            <button
              onClick={() => { setStatusFilter(CouponState.PENDING); pagination.resetPage(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === CouponState.PENDING
                  ? "bg-yellow-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              En attente
            </button>
            <button
              onClick={() => { setStatusFilter(CouponState.WIN); pagination.resetPage(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === CouponState.WIN
                  ? "bg-green-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Gagnés
            </button>
            <button
              onClick={() => { setStatusFilter(CouponState.LOOSE); pagination.resetPage(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === CouponState.LOOSE
                  ? "bg-red-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              Perdus
            </button>
            {isSuperAdmin && (
              <>
                <select
                  aria-label="Filtrer par organisation"
                  className="rounded-md border bg-background px-3 py-2 text-sm"
                  value={selectedOrganizationId}
                  onChange={(event) => {
                    setSelectedOrganizationId(event.target.value);
                    setSelectedTournamentId('');
                    pagination.resetPage();
                  }}
                >
                  <option value="">Toutes les organisations</option>
                  {(organizationsQuery.data ?? []).map((organization) => (
                    <option key={organization.id} value={organization.id}>{organization.name}</option>
                  ))}
                </select>
                <select
                  aria-label="Filtrer par tournoi"
                  className="rounded-md border bg-background px-3 py-2 text-sm"
                  value={selectedTournamentId}
                  onChange={(event) => { setSelectedTournamentId(event.target.value); pagination.resetPage(); }}
                >
                  <option value="">Tous les tournois</option>
                  {tournaments.map((tournament) => (
                    <option key={tournament.id} value={tournament.id}>{tournament.editionDisplay ?? tournament.name}</option>
                  ))}
                </select>
              </>
            )}
            <input
              aria-label="Date de début"
              type="date"
              value={startDate}
              onChange={(event) => { setStartDate(event.target.value); pagination.resetPage(); }}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            />
            <input
              aria-label="Date de fin"
              type="date"
              value={endDate}
              onChange={(event) => { setEndDate(event.target.value); pagination.resetPage(); }}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>

          {/* Recherche */}
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input 
              placeholder="Rechercher un coupon..." 
              className="pl-9"
              value={search}
              onChange={(e) => { setSearch(e.target.value); pagination.resetPage(); }}
            />
          </div>
        </div>
      </div>

      {/* Message si aucun coupon */}
      {filteredCoupons.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun coupon trouvé</h3>
          <p className="text-sm text-gray-500 mb-6">
            Aucun coupon ne correspond aux critères de recherche.
          </p>
          <button
            onClick={() => {
              setStatusFilter("all");
              setSearch("");
              setSelectedOrganizationId("");
              setSelectedTournamentId("");
              setStartDate("");
              setEndDate("");
              pagination.resetPage();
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
          {pagination.totalPages > 1 && (
            <ClientPagination
                page={pagination.page}
                total={pagination.total}
                totalPages={pagination.totalPages}
                firstItem={pagination.firstItem}
                lastItem={pagination.lastItem}
                itemLabel="coupons"
                onPageChange={pagination.setPage}
              />
          )}
        </>
      )}

      {/* Modals */}
      <ViewCouponDialog
        isOpen={showDetails}
        onClose={() => {
          setShowDetails(false);
          setSelectedCoupon(null);
        }}
        coupon={selectedCoupon}
      />

      {isSuperAdmin && (
        <DeleteConfirmModal
          isOpen={showDeleteConfirm}
          onClose={() => {
            setShowDeleteConfirm(false);
            setSelectedCoupon(null);
          }}
          onConfirm={handleDelete}
          userName={selectedCoupon?.userName || ''}
        />
      )}
    </div>
  );
};

export default AdminCoupons;