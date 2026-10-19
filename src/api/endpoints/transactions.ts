// api/endpoints/transactions.ts
import { CreateTransactionDTO, UpdateTransactionDTO } from '@/data/models/Transaction';
import api from '../config/axios';
import { PaginationQuery } from '@/data/models/Pagination';

const TRANSACTIONS_ENDPOINT = '/transactions';
type TransactionListQuery = Partial<PaginationQuery>;

export const transactionEndpoints = {
    // Récupérer toutes les transactions
    getAll: (params?: TransactionListQuery) => api.get(TRANSACTIONS_ENDPOINT, { params }),
    
    // Récupérer une transaction par ID
    getById: (id: string) => api.get(`${TRANSACTIONS_ENDPOINT}/${id}`),
    
    // Créer une nouvelle transaction
    create: (transactionData: CreateTransactionDTO) => api.post(TRANSACTIONS_ENDPOINT, transactionData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Mettre à jour une transaction
    update: (transactionData: UpdateTransactionDTO) => api.patch(TRANSACTIONS_ENDPOINT, transactionData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Supprimer une transaction (soft delete)
    delete: (id: string) => api.delete(`${TRANSACTIONS_ENDPOINT}/${id}`),
    
    // Valider un mot de passe pour une transaction
    validatePass: (id: string, passData: { pass: string }) => api.post(`${TRANSACTIONS_ENDPOINT}/${id}/validate-pass`, passData),
    
    // Récupérer les transactions d'un utilisateur
    getUserTransactions: (userId: string) => api.get(`${TRANSACTIONS_ENDPOINT}/user/${userId}`),
    
    // Récupérer les transactions d'un admin
    getAdminTransactions: (adminId: string) => api.get(`${TRANSACTIONS_ENDPOINT}/admin/${adminId}`),
    
    // Rechercher des transactions
    search: (query: string) => api.get(`${TRANSACTIONS_ENDPOINT}/search?q=${query}`),
};