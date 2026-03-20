// AdminTransactions.tsx
import { useState, useEffect } from "react";
import {
  Search, Filter, ArrowUpRight, ArrowDownRight, Wallet,
  Plus, Edit2, Trash2, RefreshCw, AlertCircle, ChevronLeft,
  ChevronRight, Eye, User, Shield
} from "lucide-react";
import transactionService from "@/api/services/transactionService";
import adminService from "@/api/services/adminService";
import { TransactionDisplay, TransactionType } from "@/data/models/Transaction";
import { UserDisplay } from "@/data/models/User";
import { AdminDisplay } from "@/data/models/Admin";
import DeleteTransactionModal from "./components/transactions/DeleteTransactionModal";
import TransactionForm from "./components/transactions/TransactionForm";
import UserService from "@/api/services/userServices";



// Types pour les filtres
type FilterType = "Tous" | "DEPOT" | "RETRAIT";
type SortType = "date" | "amount" | "type";

// Configuration des statuts (à adapter selon votre API)
const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  completed: { label: "Terminé", variant: "default" },
  pending: { label: "En attente", variant: "secondary" },
  failed: { label: "Échoué", variant: "destructive" },
};

const AdminTransactions = () => {
  // États principaux
  const [transactions, setTransactions] = useState<TransactionDisplay[]>([]);
  const [users, setUsers] = useState<UserDisplay[]>([]);
  const [admins, setAdmins] = useState<AdminDisplay[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<TransactionDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtres
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FilterType>("Tous");
  const [statusFilter, setStatusFilter] = useState<string>("Tous");
  const [sortBy, setSortBy] = useState<SortType>("date");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionDisplay | null>(null);
  const [formTitle, setFormTitle] = useState("");

  // ID de l'admin connecté (à remplacer par votre système d'auth)
  const currentAdminId = "a539a845-1b3c-4991-9e23-e818aa420a2b"; // Exemple d'ID

  // Charger les données initiales
  useEffect(() => {
    loadAllData();
  }, []);

  // Appliquer les filtres quand les données ou les filtres changent
  useEffect(() => {
    filterTransactions();
  }, [transactions, search, typeFilter, statusFilter, sortBy]);

  // Charger toutes les données nécessaires
  const loadAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [transactionsData, usersData, adminsData] = await Promise.all([
        transactionService.getAllTransactions(),
        UserService.getAllUsers(),
        adminService.getAllAdmins()
      ]);
      
      setTransactions(transactionsData);
      setUsers(usersData);
      setAdmins(adminsData);
    } catch (err) {
      setError("Erreur lors du chargement des données");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Filtrer et trier les transactions
  const filterTransactions = () => {
    let filtered = [...transactions];

    // Filtre par recherche (téléphone, ID, bénéficiaire)
    if (search) {
      const query = search.toLowerCase();
      filtered = filtered.filter(t => 
        t.phone.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        (t.user && users.find(u => u.id === t.user)?.nomComplet?.toLowerCase().includes(query)) ||
        (t.admin && admins.find(a => a.id === t.admin)?.nomComplet?.toLowerCase().includes(query))
      );
    }

    // Filtre par type
    if (typeFilter !== "Tous") {
      filtered = filtered.filter(t => t.type === typeFilter);
    }

    // Filtre par statut (à implémenter selon votre modèle)
    if (statusFilter !== "Tous") {
      // filtered = filtered.filter(t => t.status === statusFilter);
    }

    // Tri
    filtered.sort((a, b) => {
      if (sortBy === "date") {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      if (sortBy === "amount") return b.amount - a.amount;
      return a.typeLabel.localeCompare(b.typeLabel);
    });

    setFilteredTransactions(filtered);
    setCurrentPage(1);
  };

  // Pagination
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Statistiques
  const stats = transactionService.calculateGlobalStats(transactions);

  // Handlers pour les opérations CRUD
  const handleCreate = () => {
    setSelectedTransaction(null);
    setFormTitle("Nouvelle transaction");
    setShowForm(true);
  };

  const handleEdit = (transaction: TransactionDisplay) => {
    setSelectedTransaction(transaction);
    setFormTitle("Modifier la transaction");
    setShowForm(true);
  };

  const handleDelete = (transaction: TransactionDisplay) => {
    setSelectedTransaction(transaction);
    setShowDeleteModal(true);
  };

  const handleFormSubmit = async (data: any) => {
    try {
      if (selectedTransaction) {
        await transactionService.updateTransaction(data);
      } else {
        await transactionService.createTransaction(data);
      }
      await loadAllData(); // Recharger toutes les données
      setShowForm(false);
    } catch (error) {
      console.error('Erreur lors de la soumission:', error);
      // Afficher une notification d'erreur ici
    }
  };

  const handleDeleteConfirm = async () => {
    if (selectedTransaction) {
      try {
        await transactionService.deleteTransaction(selectedTransaction.id);
        await loadAllData();
        setShowDeleteModal(false);
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
      }
    }
  };

  // Fonctions utilitaires pour l'affichage
  const getAmountColor = (type: TransactionType, amount: number) => {
    if (type === TransactionType.DEPOT) return "text-green-600";
    return "text-red-600";
  };

  const getAmountPrefix = (type: TransactionType) => {
    return type === TransactionType.DEPOT ? "+" : "-";
  };

  const getBeneficiaireInfo = (transaction: TransactionDisplay) => {
    if (transaction.user) {
      const user = users.find(u => u.id === transaction.user);
      return {
        name: user?.nomComplet || 'Utilisateur inconnu',
        type: 'user',
        initiales: user?.initiales || 'U',
        color: 'bg-blue-100 text-blue-600'
      };
    }
    const admin = admins.find(a => a.id === transaction.admin);
    return {
      name: admin?.nomComplet || 'Admin inconnu',
      type: 'admin',
      initiales: admin?.initiales || 'A',
      color: 'bg-purple-100 text-purple-600'
    };
  };

  // État de chargement
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-[#006B3F] animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Chargement des transactions...</p>
        </div>
      </div>
    );
  }

  // État d'erreur
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-2">{error}</p>
          <button
            onClick={loadAllData}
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
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {filteredTransactions.length} transactions sur {transactions.length}
          </p>
        </div>

        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm transition-all duration-200 bg-gradient-to-r from-[#006B3F] to-[#00925a] shadow-lg hover:shadow-xl"
        >
          <Plus className="w-4 h-4" />
          Nouvelle transaction
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total transactions</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalTransactions}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#006B3F]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#006B3F]" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total dépôts</p>
              <p className="text-2xl font-bold text-green-600">{stats.montantDepots.toLocaleString()} FCFA</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Total retraits</p>
              <p className="text-2xl font-bold text-red-600">{stats.montantRetraits.toLocaleString()} FCFA</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
              <ArrowDownRight className="w-5 h-5 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Solde net</p>
              <p className="text-2xl font-bold text-[#006B3F]">{(stats.montantDepots - stats.montantRetraits).toLocaleString()} FCFA</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#006B3F]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#006B3F]" />
            </div>
          </div>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as FilterType)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
            >
              <option value="Tous">Tous les types</option>
              <option value={TransactionType.DEPOT}>Dépôts</option>
              <option value={TransactionType.RETRAIT}>Retraits</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#006B3F]/20 focus:border-[#006B3F]"
            >
              <option value="Tous">Tous les statuts</option>
              <option value="completed">Terminé</option>
              <option value="pending">En attente</option>
              <option value="failed">Échoué</option>
            </select>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher par téléphone, ID..."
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
              <option value="amount">Trier par montant</option>
              <option value="type">Trier par type</option>
            </select>

            <button className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tableau des transactions */}
      {filteredTransactions.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Wallet className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune transaction trouvée</h3>
          <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
            Aucune transaction ne correspond aux critères de recherche. Essayez de modifier vos filtres ou créez une nouvelle transaction.
          </p>
          <button
            onClick={() => {
              setSearch("");
              setTypeFilter("Tous");
              setStatusFilter("Tous");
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
              <table className="w-full text-xs"> {/* text-xs pour police 12px */}
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Téléphone</th>
                    <th className="text-left py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Utilisateur</th>
                    <th className="text-left py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="text-right py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Montant</th>
                    <th className="text-right py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Frais</th>
                    {/* <th className="text-right py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Total</th> */}
                    <th className="text-left py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Admin</th>
                    <th className="text-left py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                    <th className="text-right py-3 px-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {paginatedTransactions.map((transaction) => {
                    return (
                      <tr key={transaction.id} className="hover:bg-gray-50/50 transition-colors">
                        {/* Téléphone */}
                        <td className="py-2 px-3">
                          <span className="font-mono font-medium text-gray-900">{transaction.phone}</span>
                        </td>
                        
                        {/* Utilisateur */}
                        <td className="py-2 px-3">
                          {transaction.user ? (
                            <div>
                              <p className="font-medium text-gray-900">{transaction.userFullName || 'Utilisateur'}</p>
                              <p className="text-[10px] text-gray-400 mt-0.5">{transaction.userPhone}</p>
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        
                        {/* Type */}
                        <td className="py-2 px-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${transaction.typeColor}`}>
                            {transaction.typeLabel}
                          </span>
                        </td>
                        
                        {/* Montant */}
                        <td className={`py-2 px-3 text-right font-bold ${transaction.type === TransactionType.DEPOT ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === TransactionType.DEPOT ? '+' : '-'}{transaction.amount?.toLocaleString() || '0'} FCFA
                        </td>
                        
                        {/* Frais */}
                        <td className="py-2 px-3 text-right text-gray-600">
                          {transaction.frais ? `${transaction.frais.toLocaleString()} FCFA` : '-'}
                        </td>
                        
                        {/* Total */}
                        {/* <td className="py-2 px-3 text-right font-semibold text-gray-900">
                          {transaction.montantTotal?.toLocaleString() || '0'} FCFA
                        </td> */}
                        
                        {/* Admin */}
                        <td className="py-2 px-3">
                          <div>
                            <p className="font-medium text-gray-900">{transaction.adminName}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{transaction.adminEmail}</p>
                          </div>
                        </td>
                        
                        {/* Date */}
                        <td className="py-2 px-3 text-gray-500">
                          {transaction.dateFormatted}
                        </td>
                        
                        {/* Actions */}
                        <td className="py-2 px-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleEdit(transaction)}
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[#006B3F] transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(transaction)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
              <p className="text-xs text-gray-500">
                Affichage <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> à{' '}
                <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredTransactions.length)}</span>{' '}
                sur <span className="font-medium">{filteredTransactions.length}</span> transactions
              </p>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:border-[#006B3F] hover:text-[#006B3F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal de création/édition */}
      <TransactionForm
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedTransaction}
        title={formTitle}
        currentAdminId={currentAdminId}
      />

      {/* Modal de suppression */}
      <DeleteTransactionModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        transactionInfo={`${selectedTransaction?.typeLabel} - ${selectedTransaction?.amount.toLocaleString()} FCFA`}
      />
    </div>
  );
};

export default AdminTransactions;