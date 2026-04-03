// AdminTickets.tsx
import { useState, useEffect } from "react";
import { 
  Search, Filter, Ticket, Eye, XCircle, Plus, 
  RefreshCw, AlertCircle, ChevronLeft, ChevronRight,
  Calendar, User, CreditCard, Tag, QrCode,
  Download, Clock, CheckCircle, Ban,
  Trash,
  Trash2,
  ScanLine
} from "lucide-react";
import ticketService from "@/api/services/ticketService";
import userService from "@/api/services/userServices";
import { TicketDisplay, TicketType, TicketDuration, TicketState } from "@/data/models/Ticket";
import { UserDisplay } from "@/data/models/User";
import DeleteTicketModal from "./components/tickets/DeleteTicketModal";
import TicketDetailsModal from "./components/tickets/TicketDetailsModal";
import { useToast } from "@/hooks/use-toast";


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
  const [tickets, setTickets] = useState<TicketDisplay[]>([]);
  const [users, setUsers] = useState<UserDisplay[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtres
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FilterType>("all");
  const [durationFilter, setDurationFilter] = useState<DurationType>("all");
  const [stateFilter, setStateFilter] = useState<StateType>("all");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  /// Modals
const [showDetailsModal, setShowDetailsModal] = useState(false);
const [showDeleteModal, setShowDeleteModal] = useState(false);
const [selectedTicket, setSelectedTicket] = useState<TicketDisplay | null>(null);

  // Charger les données
  useEffect(() => {
    loadData();
  }, []);

  // Appliquer les filtres
  useEffect(() => {
    filterTickets();
  }, [tickets, search, typeFilter, durationFilter, stateFilter]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [ticketsData, usersData] = await Promise.all([
        ticketService.getAllTickets(),
        userService.getAllUsers()
      ]);
      
      setTickets(ticketsData);
      setUsers(usersData);
    } catch (err) {
      setError("Erreur lors du chargement des tickets");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterTickets = () => {
    let filtered = [...tickets];

    // Filtre par recherche
    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(t => 
        t.userName.toLowerCase().includes(query) ||
        t.userPhone.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.code?.toLowerCase().includes(query)
      );
    }

    // Filtre par type
    if (typeFilter !== "all") {
      filtered = filtered.filter(t => t.type === typeFilter);
    }

    // Filtre par durée
    if (durationFilter !== "all") {
      filtered = filtered.filter(t => t.duree === durationFilter);
    }

    // Filtre par état
    if (stateFilter !== "all") {
      filtered = filtered.filter(t => t.etat === stateFilter);
    }

    setFilteredTickets(filtered);
    setCurrentPage(1);
  };

  // Pagination
  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);
  const paginatedTickets = filteredTickets.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-[#006B3F] animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Chargement des tickets...</p>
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
            onClick={loadData}
            className="px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors"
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
          <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-br from-[#006B3F] to-[#00a85a]">
            <Ticket className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Tickets</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {filteredTickets.length} tickets sur {tickets.length}
            </p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button onClick={handleCopyScanLink} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[#006B3F] font-medium text-sm bg-green-50 border border-green-200 hover:bg-green-100 transition-all">
            <ScanLine className="w-4 h-4" />
            Lien de Scan
          </button>
          {/* <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm bg-gradient-to-r from-[#006B3F] to-[#00925a] shadow-lg hover:shadow-xl transition-all">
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
            <div className="w-10 h-10 rounded-lg bg-[#006B3F]/10 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-[#006B3F]" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Tickets valides</p>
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
              <p className="text-sm text-gray-500 mb-1">Tickets utilisés</p>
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
              <p className="text-xl font-bold text-[#006B3F]">{formatAmount(totalAmount)}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#006B3F]/10 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-[#006B3F]" />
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
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
            >
              <option value="all">Tous les types</option>
              <option value={TicketType.STANDARD}>Standard</option>
              <option value={TicketType.VIP}>VIP</option>
            </select>

            {/* Filtre par durée */}
            <select
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value as DurationType)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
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
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
            >
              <option value="all">Tous les états</option>
              <option value={TicketState.VALIDE}>Valide</option>
              <option value={TicketState.UTILISER}>Utilisé</option>
              <option value={TicketState.SUPPRIMER}>Supprimé</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            {/* Recherche */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un ticket..."
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Boutons d'action */}
            <button className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors">
              <Filter className="w-4 h-4" />
            </button>
            <button className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors">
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
                          <QrCode className="w-4 h-4 text-[#006B3F]" />
                          <span className="font-mono text-xs font-medium text-gray-700">
                            {ticket.code || ticket.id.slice(0, 12).toUpperCase()}
                          </span>
                        </div>
                      </td>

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
                      <td className="py-3 px-4 text-right text-sm font-medium text-[#006B3F]">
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
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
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
                code: selectedTicket?.code || selectedTicket?.id.slice(0, 12).toUpperCase() || '',
                userName: selectedTicket?.userName || ''
              }}
            />

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-gray-500">
                  Affichage <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                  <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredTickets.length)}</span>{' '}
                  sur <span className="font-medium">{filteredTickets.length}</span> tickets
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50"
                  >
                    Précédent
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
    </div>
  );
};

export default AdminTickets;