// AdminTransactions.tsx
import { useState, useEffect, useCallback } from "react";
import {
  Search, Filter, ArrowUpRight, ArrowDownRight, Wallet,
  Plus, Edit2, Trash2, RefreshCw, AlertCircle,
  Eye, User, Shield
} from "lucide-react";
import transactionService from "@/api/services/transactionService";
import { LoadingData } from "@/components/ui/LoadingData";
import { useTransactions, useUsers, useAdmins } from "@/hooks/useAdminQueries";
import {
  CreateTransactionDTO,
  TransactionDisplay,
  TransactionType,
  UpdateTransactionDTO,
} from "@/data/models/Transaction";
import { UserDisplay } from "@/data/models/User";
import { AdminDisplay } from "@/data/models/Admin";
import DeleteTransactionModal from "./components/transactions/DeleteTransactionModal";
import TransactionForm from "./components/transactions/TransactionForm";
import UserService from "@/api/services/userServices";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { useClientPagination } from "@/hooks/useClientPagination";
import ClientPagination from "@/components/ui/ClientPagination";



// Types pour les filtres
type FilterType = "Tous" | "DEPOT" | "RETRAIT";
type SortType = "date" | "amount" | "type";
const EMPTY_TRANSACTIONS: TransactionDisplay[] = [];
const EMPTY_USERS: UserDisplay[] = [];
const EMPTY_ADMINS: AdminDisplay[] = [];

// Configuration des statuts (à adapter selon votre API)
const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  completed: { label: "Terminé", variant: "default" },
  pending: { label: "En attente", variant: "secondary" },
  failed: { label: "Échoué", variant: "destructive" },
};

const AdminTransactions = () => {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<FilterType>("Tous");
  const [statusFilter, setStatusFilter] = useState<string>("Tous");
  const [sortBy, setSortBy] = useState<SortType>("date");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const {
    data: transactionsData,
    isLoading: transactionsLoading,
    isError: transactionsError,
    error: transactionsErrorObj,
    refetch: refetchTransactions,
  } = useTransactions();

  const {
    data: usersData,
    isLoading: usersLoading,
    isError: usersError,
    error: usersErrorObj,
    refetch: refetchUsers,
  } = useUsers();

  const {
    data: adminsData,
    isLoading: adminsLoading,
    isError: adminsError,
    error: adminsErrorObj,
    refetch: refetchAdmins,
  } = useAdmins();

  const transactions = transactionsData ?? EMPTY_TRANSACTIONS;
  const users = usersData ?? EMPTY_USERS;
  const admins = adminsData ?? EMPTY_ADMINS;
  const enrichedTransactions = transactions.map((transaction) => {
    const userId = transaction.userId
      ?? (typeof transaction.user === 'string' ? transaction.user : transaction.user?.id);
    const relatedUser = users.find((user) => user.id === userId)
      ?? users.find((user) => Boolean(transaction.phone) && user.phone === transaction.phone);
    const adminId = transaction.adminId
      ?? (typeof transaction.admin === 'string' ? transaction.admin : transaction.admin?.id);
    const relatedAdmin = admins.find((admin) => admin.id === adminId);
    return {
      ...transaction,
      userFullName: transaction.userFullName !== 'Utilisateur inconnu' && transaction.userFullName !== 'Utilisateur'
        ? transaction.userFullName
        : relatedUser?.nomComplet || transaction.userFullName,
      userPhone: transaction.userPhone || relatedUser?.phone || transaction.phone || '',
      userEmail: transaction.userEmail || relatedUser?.email || '',
      adminName: transaction.adminName !== 'Admin inconnu' && transaction.adminName !== 'Admin'
        ? transaction.adminName
        : relatedAdmin?.nomComplet || transaction.adminName,
      adminEmail: transaction.adminEmail || relatedAdmin?.email || '',
    };
  });
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredTransactions = enrichedTransactions
    .filter((transaction) => {
      const transactionDate = new Date(transaction.createdAt ?? 0);
      const dateStart = startDate ? new Date(`${startDate}T00:00:00`) : undefined;
      const dateEnd = endDate ? new Date(`${endDate}T23:59:59.999`) : undefined;
      const matchesSearch = !normalizedSearch || [
        transaction.phone,
        transaction.userFullName,
        transaction.userPhone,
        transaction.userEmail,
        transaction.adminName,
        transaction.adminEmail,
      ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
      const transactionStatus = (transaction as TransactionDisplay & { status?: string }).status;
      return matchesSearch
        && (typeFilter === "Tous" || transaction.type === typeFilter)
        && (statusFilter === "Tous" || transactionStatus?.toLowerCase() === statusFilter.toLowerCase())
        && (!dateStart || transactionDate >= dateStart)
        && (!dateEnd || transactionDate <= dateEnd);
    })
    .sort((left, right) => {
      if (sortBy === 'amount') return right.amount - left.amount;
      if (sortBy === 'type') return left.type.localeCompare(right.type);
      return new Date(right.createdAt ?? 0).getTime() - new Date(left.createdAt ?? 0).getTime();
    });
  const filterKey = [search, typeFilter, statusFilter, sortBy, startDate, endDate].join('|');
  const pagination = useClientPagination(filteredTransactions, filterKey);
  const paginatedTransactions = pagination.paginatedItems;

  const isLoading = transactionsLoading || usersLoading || adminsLoading;
  const isError = transactionsError || usersError || adminsError;
  const errorMessage =
    transactionsErrorObj?.message ||
    usersErrorObj?.message ||
    adminsErrorObj?.message ||
    "Erreur lors du chargement des données";

  // Modals
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionDisplay | null>(null);
  const [formTitle, setFormTitle] = useState("");

  const loadAllData = useCallback(async () => {
    await Promise.all([refetchTransactions(), refetchUsers(), refetchAdmins()]);
  }, [refetchTransactions, refetchUsers, refetchAdmins]);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  // Statistiques
  const stats = transactionService.calculateGlobalStats(filteredTransactions);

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

  const handleFormSubmit = async (data: CreateTransactionDTO | UpdateTransactionDTO) => {
    try {
      if ('id' in data) {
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
  if (isLoading) {
    return <LoadingData message="Chargement des transactions..." />;
  }

  // État d'erreur
  if (isError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-2">{errorMessage}</p>
          <button
            onClick={loadAllData}
            className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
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
            {filteredTransactions.length} transactions au total
          </p>
        </div>

        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium text-sm transition-all duration-200 bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--primary-hover))] shadow-lg hover:shadow-xl"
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
              <p className="text-2xl font-bold text-gray-900">{filteredTransactions.length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">Dépôts de la page</p>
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
              <p className="text-sm text-gray-500 mb-1">Retraits de la page</p>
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
              <p className="text-sm text-gray-500 mb-1">Solde net de la page</p>
              <p className="text-2xl font-bold text-[hsl(var(--primary))]">{(stats.montantDepots - stats.montantRetraits).toLocaleString()} FCFA</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[hsl(var(--primary))]" />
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
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
            >
              <option value="Tous">Tous les types</option>
              <option value={TransactionType.DEPOT}>Dépôts</option>
              <option value={TransactionType.RETRAIT}>Retraits</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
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
                placeholder="Rechercher par téléphone, utilisateur ou admin..."
                className="w-64 pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortType)}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))]/20 focus:border-[hsl(var(--primary))]"
            >
              <option value="date">Trier par date</option>
              <option value="amount">Trier par montant</option>
              <option value="type">Trier par type</option>
            </select>
            <input
              type="date"
              aria-label="Date de début"
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
            <input
              type="date"
              aria-label="Date de fin"
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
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
              setStartDate("");
              setEndDate("");
            }}
            className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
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
                          {transaction.user || transaction.userId ? (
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
                              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-[hsl(var(--primary))] transition-colors"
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

          {pagination.totalPages > 1 && (
            <ClientPagination
              page={pagination.page}
              total={pagination.total}
              totalPages={pagination.totalPages}
              firstItem={pagination.firstItem}
              lastItem={pagination.lastItem}
              itemLabel="transactions"
              onPageChange={pagination.setPage}
            />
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