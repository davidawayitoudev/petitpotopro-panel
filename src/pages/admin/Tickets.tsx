// AdminTickets.tsx
import { useState } from "react";
import { 
  Search, Filter, Ticket, Eye, XCircle, Plus, 
  RefreshCw, AlertCircle,
  Calendar, User, CreditCard, Tag, QrCode,
  Download, Clock, CheckCircle, Ban,
  Trash,
  Trash2,
  ScanLine
} from "lucide-react";
import ticketService from "@/api/services/ticketService";
import { LoadingData } from "@/components/ui/LoadingData";
import { TicketDisplay, TicketType, TicketDuration, TicketState } from "@/data/models/Ticket";
import DeleteTicketModal from "./components/tickets/DeleteTicketModal";
import TicketDetailsModal from "./components/tickets/TicketDetailsModal";
import { useToast } from "@/hooks/use-toast";
import { useTickets, useOrganizations, useTournois, useUsers } from "@/hooks/useAdminQueries";
import { getRelationId, getRelationName } from "@/data/models/EntityRelation";
import { useClientPagination } from "@/hooks/useClientPagination";
import ClientPagination from "@/components/ui/ClientPagination";


// Types pour les filtres
type FilterType = "all" | "STANDARD" | "VIP";
type DurationType = "all" | "SIMPLE" | "PHASE DE POULE" | "TOURNOI COMPLET";
type StateType = "all" | "VALIDE" | "UTILISER" | "SUPPRIMER";

// Configuration des types
const typeConfig = {
  [TicketType.STANDARD]: { 
    label: "Standard", 
    color: "bg-blue-100 text-blue-600 border-blue-200" 
  },
  [TicketType.VIP]: { 
    label: "VIP", 
    color: "bg-purple-100 text-purple-600 border-purple-200" 
  },
};

// Configuration des durées
const dureeConfig = {
  [TicketDuration.SIMPLE]: { 
    label: "Simple", 
    color: "bg-gray-100 text-gray-600" 
  },
  [TicketDuration.PHASE_POULE]: { 
    label: "Phase de poule", 
    color: "bg-green-100 text-green-600" 
  },
  [TicketDuration.TOURNOI_COMPLET]: { 
    label: "Tournoi complet", 
    color: "bg-yellow-100 text-yellow-600" 
  },
};

// Configuration des états
const etatConfig = {
  [TicketState.VALIDE]: { 
    label: "Valide", 
    color: "bg-green-100 text-green-600 border-green-200" 
  },
  [TicketState.UTILISER]: { 
    label: "Utilisé", 
    color: "bg-gray-100 text-gray-600 border-gray-200" 
  },
  [TicketState.SUPPRIMER]: { 
    label: "Supprimé", 
    color: "bg-red-100 text-red-600 border-red-200" 
  },
};



const AdminTickets = () => {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FilterType>("all");
  const [durationFilter, setDurationFilter] = useState<DurationType>("all");
  const [stateFilter, setStateFilter] = useState<StateType>("all");
  const [organizationId, setOrganizationId] = useState("");
  const [tournamentId, setTournamentId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const organizationsQuery = useOrganizations();
  const tournamentsQuery = useTournois();
  const usersQuery = useUsers();
  const {
    data: ticketsData,
    isLoading,
    isError,
    error: ticketsErrorObj,
    refetch: refetchTickets,
  } = useTickets();
  const tickets = ticketsData ?? [];
  const organizations = organizationsQuery.data ?? [];
  const tournamentsData = tournamentsQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const organizationNames = new Map(organizations.map((organization) => [organization.id, organization.name]));
  const tournamentNames = new Map(tournamentsData.map((tournament) => [tournament.id, tournament.editionDisplay ?? tournament.name]));
  const enrichedTickets = tickets.map((ticket) => {
    const userId = typeof ticket.user === 'string' ? ticket.user : ticket.user?.id;
    const relatedUser = users.find((user) => user.id === userId);
    const organizationId = ticket.organizationId ?? ticket.organisationId
      ?? getRelationId(ticket.organization) ?? getRelationId(ticket.organisation);
    const tournamentId = ticket.tournoiId ?? ticket.tournamentId
      ?? getRelationId(ticket.tournoi) ?? getRelationId(ticket.tournament);
    return {
      ...ticket,
      organizationName: ticket.organizationName
        || getRelationName(ticket.organization)
        || getRelationName(ticket.organisation)
        || (organizationId ? organizationNames.get(organizationId) : undefined),
      tournoiName: ticket.tournoiName
        || getRelationName(ticket.tournoi)
        || getRelationName(ticket.tournament)
        || (tournamentId ? tournamentNames.get(tournamentId) : undefined),
      userName: ticket.userName !== 'Utilisateur inconnu'
        ? ticket.userName
        : relatedUser?.nomComplet || ticket.userName,
      userPhone: ticket.userPhone || relatedUser?.phone || '',
    };
  });
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredTickets = enrichedTickets.filter((ticket) => {
    const ticketOrganizationId = ticket.organizationId ?? ticket.organisationId
      ?? getRelationId(ticket.organization) ?? getRelationId(ticket.organisation);
    const ticketTournamentId = ticket.tournoiId ?? ticket.tournamentId
      ?? getRelationId(ticket.tournoi) ?? getRelationId(ticket.tournament);
    const ticketDate = new Date(ticket.date);
    const dateStart = startDate ? new Date(`${startDate}T00:00:00`) : undefined;
    const dateEnd = endDate ? new Date(`${endDate}T23:59:59.999`) : undefined;
    const matchesSearch = !normalizedSearch || [
      ticket.code,
      ticket.userName,
      ticket.userPhone,
      ticket.organizationName,
      ticket.tournoiName,
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));

    return matchesSearch
      && (typeFilter === 'all' || ticket.type === typeFilter)
      && (durationFilter === 'all' || ticket.duree === durationFilter)
      && (stateFilter === 'all' || ticket.etat === stateFilter)
      && (!organizationId || ticketOrganizationId === organizationId)
      && (!tournamentId || ticketTournamentId === tournamentId)
      && (!dateStart || ticketDate >= dateStart)
      && (!dateEnd || ticketDate <= dateEnd);
  });
  const filterKey = [search, typeFilter, durationFilter, stateFilter, organizationId, tournamentId, startDate, endDate].join('|');
  const pagination = useClientPagination(filteredTickets, filterKey);
  const paginatedTickets = pagination.paginatedItems;
  const errorMessage = ticketsErrorObj?.message || "Erreur lors du chargement des tickets";
  const tournaments = (tournamentsQuery.data ?? []).filter((tournament) =>
    !organizationId || (tournament.organizationId ?? tournament.organization?.id) === organizationId,
  );

  /// Modals
const [showDetailsModal, setShowDetailsModal] = useState(false);
const [showDeleteModal, setShowDeleteModal] = useState(false);
const [selectedTicket, setSelectedTicket] = useState<TicketDisplay | null>(null);

  const loadData = async () => { await refetchTickets(); };

  // Statistiques - Conversion des montants en nombres
  const totalTickets = tickets.length;
  const valideTickets = tickets.filter(t => t.etat === TicketState.VALIDE).length;
  const utiliseTickets = tickets.filter(t => t.etat === TicketState.UTILISER).length;
  
  // Conversion sécurisée des montants en nombres
  const totalAmount = tickets.reduce((sum, t) => {
    const amount = typeof t.amount === 'string' ? parseFloat(t.amount) : t.amount || 0;
    return sum + amount;
  }, 0);

  // Handlers
  const handleView = (ticket: TicketDisplay) => {
    setSelectedTicket(ticket);
    setShowDetailsModal(true);
  };

  const handleDelete = (ticket: TicketDisplay) => {
    setSelectedTicket(ticket);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (selectedTicket) {
      try {
        await ticketService.updateTicket({
          id: selectedTicket.id,
          etat: TicketState.SUPPRIMER
        });
        await loadData();
        setShowDeleteModal(false);
      } catch (error) {
        console.error('Erreur suppression ticket:', error);
      }
    }
  };

  // Fonction pour formater les montants (réduire la taille)
  const formatAmount = (amount: number | string): string => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount || 0;
    return num.toLocaleString('fr-FR') + ' FCFA';
  };

  // Générer et copier le lien de scan (valable uniquement pour le jour même)
  const handleCopyScanLink = () => {
    const today = new Date().toISOString().split('T')[0];
    const token = btoa('zemoz-scan-' + today); // Encode la date de façon simple
    const scanUrl = `${window.location.origin}/scan?token=${token}`;
    navigator.clipboard.writeText(scanUrl);
    toast({
      title: "Lien copié !",
      description: "Le lien de scan a été copié avec succès dans votre presse-papiers.",
      className: "bg-white border-green-500 border-l-4"
    });
  };

  if (isLoading) {
    return <LoadingData message="Chargement des tickets..." />;
  }

  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-2">{errorMessage}</p>
          <button
            onClick={loadData}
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
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--primary-light))]">
            <Ticket className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Tickets</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {totalTickets} tickets au total
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button onClick={handleCopyScanLink} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[hsl(var(--primary))] font-medium text-sm bg-green-50 border border-green-200 hover:bg-green-100 transition-all">
            <ScanLine className="w-4 h-4" />
            Lien de Scan
          </button>
          {/* <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--primary-hover))] shadow-lg hover:shadow-xl transition-all">
            <Plus className="w-4 h-4" />
            Nouveau ticket
          </button> */}
        </div>
      </div>

      {/* Stats Cards - avec montants convertis */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total tickets</p>
              <p className="text-2xl font-bold text-[#1E293B]">{totalTickets}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Valides sur cette page</p>
              <p className="text-2xl font-bold text-green-600">{valideTickets}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Utilisés sur cette page</p>
              <p className="text-2xl font-bold text-gray-600">{utiliseTickets}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
              <Clock className="w-5 h-5 text-gray-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Revenus totaux</p>
              <p className="text-xl font-bold text-[hsl(var(--primary))]">{formatAmount(totalAmount)}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Filtre par type */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as FilterType)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
            >
              <option value="all">Tous les types</option>
              <option value={TicketType.STANDARD}>Standard</option>
              <option value={TicketType.VIP}>VIP</option>
            </select>

            {/* Filtre par durée */}
            <select
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value as DurationType)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
            >
              <option value="all">Toutes les durées</option>
              <option value={TicketDuration.SIMPLE}>Simple</option>
              <option value={TicketDuration.PHASE_POULE}>Phase de poule</option>
              <option value={TicketDuration.TOURNOI_COMPLET}>Tournoi complet</option>
            </select>

            {/* Filtre par état */}
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value as StateType)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
            >
              <option value="all">Tous les états</option>
              <option value={TicketState.VALIDE}>Valide</option>
              <option value={TicketState.UTILISER}>Utilisé</option>
              <option value={TicketState.SUPPRIMER}>Supprimé</option>
            </select>
            <select
              aria-label="Filtrer par organisation"
              value={organizationId}
              onChange={(event) => {
                setOrganizationId(event.target.value);
                setTournamentId('');
              }}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm"
            >
              <option value="">Toutes les organisations</option>
              {(organizationsQuery.data ?? []).map((organization) => (
                <option key={organization.id} value={organization.id}>{organization.name}</option>
              ))}
            </select>
            <select
              aria-label="Filtrer par tournoi"
              value={tournamentId}
              onChange={(event) => setTournamentId(event.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm"
            >
              <option value="">Tous les tournois</option>
              {tournaments.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>{tournament.editionDisplay ?? tournament.name}</option>
              ))}
            </select>
            <input
              aria-label="Date de début"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
            />
            <input
              aria-label="Date de fin"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-3">
            {/* Recherche */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un ticket..."
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Boutons d'action */}
            <button className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition-colors">
              <Filter className="w-4 h-4" />
            </button>
            <button className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))] transition-colors">
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tableau des tickets */}
        {filteredTickets.length === 0 ? (
          <div className="p-12 text-center">
            <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Aucun ticket trouvé</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ticket</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Organisation</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tournoi</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Durée</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">État</th>
                    <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Prix</th>
                    <th className="text-left py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date achat</th>
                    <th className="text-right py-4 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedTickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-gray-50/50 transition-colors">
                      {/* Ticket - avec QR code et code simple */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <QrCode className="w-4 h-4 text-[hsl(var(--primary))]" />
                          <span className="font-mono text-xs font-medium text-gray-700">
                            {ticket.code || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">{ticket.organizationName ?? '—'}</td>
                      <td className="py-3 px-4">{ticket.tournoiName ?? '—'}</td>

                      {/* Utilisateur - simplifié, sans div d'initiales */}
                      <td className="py-3 px-4">
                        <p className="text-sm font-medium text-gray-900">{ticket.userName}</p>
                        <p className="text-xs text-gray-400">{ticket.userPhone}</p>
                      </td>

                      {/* Type */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${typeConfig[ticket.type]?.color}`}>
                          {typeConfig[ticket.type]?.label}
                        </span>
                      </td>

                      {/* Durée */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${dureeConfig[ticket.duree]?.color}`}>
                          {dureeConfig[ticket.duree]?.label}
                        </span>
                      </td>

                      {/* État */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${etatConfig[ticket.etat]?.color}`}>
                          {etatConfig[ticket.etat]?.label}
                        </span>
                      </td>

                      {/* Prix - taille réduite */}
                      <td className="py-3 px-4 text-right text-sm font-medium text-[hsl(var(--primary))]">
                        {formatAmount(ticket.amount)}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4">
                        <p className="text-xs text-gray-600">
                          {new Date(ticket.date).toLocaleDateString('fr-FR')}
                        </p>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button 
                            onClick={() => handleView(ticket)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors"
                            title="Voir détails"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {ticket.etat === TicketState.VALIDE && (
                            <button 
                              onClick={() => handleDelete(ticket)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modals */}
            <TicketDetailsModal
              isOpen={showDetailsModal}
              onClose={() => setShowDetailsModal(false)}
              ticket={selectedTicket}
            />

            <DeleteTicketModal
              isOpen={showDeleteModal}
              onClose={() => setShowDeleteModal(false)}
              onConfirm={handleDeleteConfirm}
              ticketInfo={{
                code: selectedTicket?.code || '',
                userName: selectedTicket?.userName || ''
              }}
            />

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <ClientPagination
                page={pagination.page}
                total={pagination.total}
                totalPages={pagination.totalPages}
                firstItem={pagination.firstItem}
                lastItem={pagination.lastItem}
                itemLabel="tickets"
                onPageChange={pagination.setPage}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminTickets;