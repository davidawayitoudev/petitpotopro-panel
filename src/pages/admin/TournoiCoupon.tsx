// pages/admin/AdminTournoiCoupons.tsx
import { useState, useEffect, useCallback } from "react";
import { 
  Search, MoreVertical, Eye, Trash2, Edit, Plus,
  Loader, AlertCircle, Clock, CheckCircle, XCircle,
  Trophy, CheckSquare
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAdminToast } from "@/components/ui/AdminToast";
import { useOrganizations, useTournoiCoupons, useTournois, useUsers } from "@/hooks/useAdminQueries";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { useTournament } from "@/contexts/TournamentContext";

// Services
import tournoiCouponService from "@/api/services/tournoiCouponService";
import playerService from "@/api/services/playerService";
import teamService from "@/api/services/teamService";
import matchService from "@/api/services/matchService";
import { LoadingData } from "@/components/ui/LoadingData";

// Types
import {
  CreateTournoiCouponDTO,
  TournoiCouponDisplay,
  TournoiCouponState,
  UpdateTournoiCouponDTO,
} from "@/data/models/TournoiCoupon";
import { TournoiCouponBetDisplay } from "@/data/models/TournoiCouponBet";
import { MatchType, MatchState } from "@/data/models/Match";
import CreateTournoiCouponDialog from "./components/tournoiCoupon/CreateTournoiCouponDialog";
import DeleteTournoiCouponModal from "./components/tournoiCoupon/DeleteTournoiCouponModal";
import EditTournoiCouponDialog from "./components/tournoiCoupon/EditTournoiCouponDialog";
import ViewTournoiCouponDialog from "./components/tournoiCoupon/ViewTournoiCouponDialog";
import { getRelationId, getRelationName } from "@/data/models/EntityRelation";
import { useClientPagination } from "@/hooks/useClientPagination";
import ClientPagination from "@/components/ui/ClientPagination";

const EMPTY_TOURNOI_COUPONS: TournoiCouponDisplay[] = [];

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
    <Badge variant="outline" className={`gap-1 px-2 py-0.5 text-[11px] ${cfg.className}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </Badge>
  );
};

// ============================================
// COMPOSANT PRINCIPAL
// ============================================

const AdminTournoiCoupons = () => {
  const toast = useAdminToast();
  const { role } = useAdminAuth();
  const { activeOrganization, activeTournoi } = useTournament();
  const isSuperAdmin = role === "SUPER_ADMIN";
  const organizationId = isSuperAdmin ? undefined : activeOrganization?.id;
  const [validatingCoupons, setValidatingCoupons] = useState(false);
  const [tournamentFinished, setTournamentFinished] = useState(false);
  const [teamNames, setTeamNames] = useState<Record<string, string>>({});
  const [playerNames, setPlayerNames] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TournoiCouponState | "all">("all");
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
  } = useTournoiCoupons(organizationId, isSuperAdmin || Boolean(organizationId), isSuperAdmin ? undefined : activeTournoi?.id);
  const coupons = couponsData ?? EMPTY_TOURNOI_COUPONS;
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
  const { resetPage } = pagination;
  const paginatedCoupons = pagination.paginatedItems;
  const tournaments = (tournamentsQuery.data ?? []).filter((tournament) =>
    !selectedOrganizationId || (tournament.organizationId ?? tournament.organization?.id) === selectedOrganizationId,
  );
  
  // États pour les modals
  const [selectedCoupon, setSelectedCoupon] = useState<TournoiCouponDisplay | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const activeTournamentId = activeTournoi?.id;

  const checkTournamentStatus = useCallback(async () => {
    if (!activeTournamentId) return;
    try {
      const matches = await matchService.getAllMatches(activeTournamentId);
      const finalFinished = matches.some(
        (match) => match.type === MatchType.FINALE && match.etat === MatchState.TERMINER
      );
      setTournamentFinished(finalFinished);
    } catch (error) {
      console.error("Erreur lors de la vérification du statut du tournoi:", error);
      setTournamentFinished(false);
    }
  }, [activeTournamentId]);

  useEffect(() => {
    if (isSuperAdmin && activeTournamentId) void checkTournamentStatus();
    else setTournamentFinished(false);
  }, [isSuperAdmin, activeTournamentId, checkTournamentStatus]);

  useEffect(() => {
    resetPage();
  }, [search, statusFilter, selectedOrganizationId, selectedTournamentId, startDate, endDate, resetPage]);

  const loadEntityNames = useCallback(async () => {
    const teamIds = new Set<string>();
    const playerIds = new Set<string>();

    coupons.forEach(coupon => {
      coupon.tournoiCouponBets?.forEach(tcBet => {
        const bet = tcBet.bet;
        
        if (bet.match) {
          if (typeof bet.match.home === 'object' && bet.match.home?.id) teamIds.add(bet.match.home.id);
          if (typeof bet.match.away === 'object' && bet.match.away?.id) teamIds.add(bet.match.away.id);
        }
        
        Object.keys(tcBet.selectedOptions).forEach(key => {
          if (key.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
            playerIds.add(key);
          }
        });
      });
    });

    const teamNamesMap: Record<string, string> = {};
    for (const id of teamIds) {
      try {
        const team = await teamService.getTeamById(id);
        teamNamesMap[id] = team.name || id;
      } catch {
        teamNamesMap[id] = id;
      }
    }
    setTeamNames(teamNamesMap);

    const playerNamesMap: Record<string, string> = {};
    for (const id of playerIds) {
      try {
        const player = await playerService.getPlayerById(id);
        playerNamesMap[id] = `${player.name}` || id;
      } catch {
        playerNamesMap[id] = id;
      }
    }
    setPlayerNames(playerNamesMap);
  }, [coupons]);

  useEffect(() => {
    if (coupons.length > 0) {
      void loadEntityNames();
    }
  }, [coupons, loadEntityNames]);

  const getEntityName = (id: string, type: 'team' | 'player'): string =>
    type === 'team' ? teamNames[id] || id : playerNames[id] || id;

  const getOptionLabel = (key: string, bet: TournoiCouponBetDisplay['bet']): string => {
    if (key.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
      return getEntityName(key, 'player');
    }
    const standardLabels: Record<string, string> = {
      '1': 'Domicile', 'X': 'Nul', '2': 'Extérieur',
      'yes': 'Oui', 'no': 'Non',
      'home': 'Domicile', 'away': 'Extérieur',
      'over_0.5': 'Oui', 'under_0.5': 'Non'
    };
    if (standardLabels[key]) return standardLabels[key];
    if (bet.match) {
      if (key === 'home' && typeof bet.match.home === 'object') return getEntityName(bet.match.home.id, 'team');
      if (key === 'away' && typeof bet.match.away === 'object') return getEntityName(bet.match.away.id, 'team');
    }
    return key;
  };

  const loadData = async () => {
    await refetch();
  };

  const handleValidateCoupons = async () => {
    if (!isSuperAdmin) return;
    if (!tournamentFinished) {
      toast.warning("Le tournoi n'est pas encore terminé");
      return;
    }
    setValidatingCoupons(true);
    try {
      await tournoiCouponService.checkCoupons();
      toast.success("Coupons de tournoi validés avec succès");
      await loadData();
      await checkTournamentStatus();
    } catch (error) {
      toast.error("Erreur lors de la validation des coupons");
      console.error(error);
    } finally {
      setValidatingCoupons(false);
    }
  };

  const handleView   = (c: TournoiCouponDisplay) => { setSelectedCoupon(c); setShowViewDialog(true); };
  const handleEdit   = (c: TournoiCouponDisplay) => { setSelectedCoupon(c); setShowEditDialog(true); };
  const handleDelete = (c: TournoiCouponDisplay) => { setSelectedCoupon(c); setShowDeleteModal(true); };
  const handleCreate = () => { setSelectedCoupon(null); setShowCreateDialog(true); };

  const handleDeleteConfirm = async () => {
    if (!isSuperAdmin || !selectedCoupon) return;
    try {
      await tournoiCouponService.deleteTournoiCoupon(selectedCoupon.id);
      toast.success('Coupon de tournoi supprimé avec succès');
      await loadData();
      setShowDeleteModal(false);
      setSelectedCoupon(null);
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleEditSubmit = async (data: UpdateTournoiCouponDTO) => {
    if (!isSuperAdmin || !selectedCoupon) return;
    try {
      await tournoiCouponService.updateTournoiCoupon(data);
      toast.success('Coupon de tournoi modifié avec succès');
      await loadData();
      setShowEditDialog(false);
      setSelectedCoupon(null);
    } catch {
      toast.error('Erreur lors de la modification');
    }
  };

  const handleCreateSubmit = async (data: CreateTournoiCouponDTO) => {
    if (!isSuperAdmin) return;
    try {
      await tournoiCouponService.createTournoiCoupon(data);
      toast.success('Coupon de tournoi créé avec succès');
      await loadData();
      setShowCreateDialog(false);
    } catch {
      toast.error('Erreur lors de la création');
    }
  };

  const stats = tournoiCouponService.calculateGlobalStats(coupons);

  const ListView = () => (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
      <table className="w-full min-w-[1200px]">
        <thead className="bg-gray-50/50">
          <tr>
            <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Organisation</th>
            <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Tournoi</th>
            <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
            <th className="text-center py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Mise</th>
            <th className="text-center py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Cote</th>
            <th className="text-center py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Gains</th>
            <th className="text-center py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Events</th>
            <th className="text-center py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Statut</th>
            <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Date</th>
            <th className="text-right py-3 px-4 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {paginatedCoupons.map((coupon) => (
            <tr key={coupon.id} className="hover:bg-gray-50/50 transition-colors">
              <td className="py-2.5 px-4">{coupon.organizationName ?? '—'}</td>
              <td className="py-2.5 px-4">{coupon.tournoiName ?? '—'}</td>
              <td className="py-2.5 px-4">
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-[#1E293B]">{coupon.userName}</span>
                  <span className="text-[11px] text-gray-400">{coupon.userPhone}</span>
                </div>
              </td>
              <td className="py-2.5 px-4 text-center">
                <span className="text-xs font-semibold text-[#1E293B]">{coupon.amountFormatted}</span>
              </td>
              <td className="py-2.5 px-4 text-center">
                <span className="text-xs font-semibold text-primary">{coupon.totalOddsFormatted}</span>
              </td>
              <td className="py-2.5 px-4 text-center">
                <span className="text-xs font-semibold text-green-600">{coupon.gainsFormatted}</span>
              </td>
              <td className="py-2.5 px-4 text-center">
                <Badge variant="outline" className="bg-primary/5 text-[11px] px-2 py-0.5">
                  {coupon.betsCount}
                </Badge>
              </td>
              <td className="py-2.5 px-4 text-center">
                <StatusBadge status={coupon.etat} />
              </td>
              <td className="py-2.5 px-4">{coupon.dateFormatted}</td>
              <td className="py-2.5 px-4 text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <MoreVertical className="w-3.5 h-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem className="text-xs" onClick={() => handleView(coupon)}>
                      <Eye className="w-3.5 h-3.5 mr-2" />Voir détails
                    </DropdownMenuItem>
                    {isSuperAdmin && (
                      <>
                        <DropdownMenuItem className="text-xs" onClick={() => handleEdit(coupon)}>
                          <Edit className="w-3.5 h-3.5 mr-2" />Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-xs text-destructive" onClick={() => handleDelete(coupon)}>
                          <Trash2 className="w-3.5 h-3.5 mr-2" />Supprimer
                        </DropdownMenuItem>
                      </>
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
    return <LoadingData message="Chargement des coupons de tournoi..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 font-medium mb-2">{(error as Error)?.message || "Erreur lors du chargement des coupons de tournoi"}</p>
          <Button onClick={loadData} className="bg-primary text-white">Réessayer</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">
            {isSuperAdmin ? "Gestion des Coupons Tournoi" : "Coupons de tournoi"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isSuperAdmin
              ? `${coupons.length} coupons — toutes organisations et tous tournois`
              : `Coupons de tournoi${activeTournoi ? ` du tournoi ${activeTournoi.name}` : ` placés dans les tournois de ${activeOrganization?.name ?? "votre organisation"}`}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Affiché uniquement si un match FINALE est à l'état TERMINER */}
          {isSuperAdmin && tournamentFinished && (
            <Button
              onClick={handleValidateCoupons}
              disabled={validatingCoupons}
              className="bg-green-600 text-white hover:bg-green-700"
            >
              {validatingCoupons ? (
                <><Loader className="w-4 h-4 mr-2 animate-spin" />Validation en cours...</>
              ) : (
                <><CheckSquare className="w-4 h-4 mr-2" />Valider tous les coupons</>
              )}
            </Button>
          )}
          {isSuperAdmin && <Button onClick={handleCreate} className="bg-primary text-white">
            <Plus className="w-4 h-4 mr-2" />
            Nouveau coupon
          </Button>}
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
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                statusFilter === "all" ? "bg-primary text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Tous ({coupons.length})
            </button>
            <button
              onClick={() => setStatusFilter(TournoiCouponState.PENDING)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === TournoiCouponState.PENDING ? "bg-yellow-600 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              En attente
            </button>
            <button
              onClick={() => setStatusFilter(TournoiCouponState.WIN)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === TournoiCouponState.WIN ? "bg-green-600 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              Gagnés
            </button>
            <button
              onClick={() => setStatusFilter(TournoiCouponState.LOOSE)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                statusFilter === TournoiCouponState.LOOSE ? "bg-red-600 text-white" : "text-gray-600 hover:bg-gray-100"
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
                  onChange={(event) => setSelectedTournamentId(event.target.value)}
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
              onChange={(event) => setStartDate(event.target.value)}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            />
            <input
              aria-label="Date de fin"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>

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

      {filteredCoupons.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun coupon trouvé</h3>
          <p className="text-sm text-gray-500 mb-6">
            Aucun coupon de tournoi ne correspond aux critères de recherche.
          </p>
          <button
            onClick={() => { setStatusFilter("all"); setSearch(""); }}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <>
          <ListView />

          {pagination.totalPages > 1 && (
            <div>
              <ClientPagination
                page={pagination.page}
                total={pagination.total}
                totalPages={pagination.totalPages}
                firstItem={pagination.firstItem}
                lastItem={pagination.lastItem}
                itemLabel="coupons de tournoi"
                onPageChange={pagination.setPage}
              />
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <ViewTournoiCouponDialog
        isOpen={showViewDialog}
        onClose={() => { setShowViewDialog(false); setSelectedCoupon(null); }}
        coupon={selectedCoupon}
      />
      {isSuperAdmin && <EditTournoiCouponDialog
        isOpen={showEditDialog}
        onClose={() => { setShowEditDialog(false); setSelectedCoupon(null); }}
        onSubmit={handleEditSubmit}
        initialData={selectedCoupon}
      />}
      {isSuperAdmin && <CreateTournoiCouponDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSubmit={handleCreateSubmit}
      />}
      {isSuperAdmin && <DeleteTournoiCouponModal
        isOpen={showDeleteModal}
        onClose={() => { setShowDeleteModal(false); setSelectedCoupon(null); }}
        onConfirm={handleDeleteConfirm}
        couponInfo={selectedCoupon ? `${selectedCoupon.userName} - ${selectedCoupon.amountFormatted}` : ''}
      />}
    </div>
  );
};

export default AdminTournoiCoupons;