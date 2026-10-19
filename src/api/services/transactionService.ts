// api/services/transactionService.ts
import { 
    Transaction, TransactionDisplay, transformTransactionForDisplay, 
    CreateTransactionDTO, UpdateTransactionDTO, TransactionType 
} from '@/data/models/Transaction';
import axios from 'axios';
import { transactionEndpoints } from '../endpoints/transactions';
import { fetchAllPaginatedItems, mapPaginatedResponse, PaginatedResponse, PaginationQuery } from '@/data/models/Pagination';

class TransactionService {
    async getTransactionsPage(query: PaginationQuery): Promise<PaginatedResponse<TransactionDisplay>> {
        try {
            const response = await transactionEndpoints.getAll(query);
            return mapPaginatedResponse(
                response.data,
                transformTransactionForDisplay,
            );
        } catch (error) {
            console.error('Erreur chargement paginé des transactions:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des transactions');
            }
            throw error;
        }
    }

    // Récupérer toutes les transactions
    async getAllTransactions(): Promise<TransactionDisplay[]> {
        try {
            return await fetchAllPaginatedItems(
                async (query) => {
                    try {
                        return (await transactionEndpoints.getAll(query)).data;
                    } catch (error) {
                        if (!axios.isAxiosError(error) || error.response?.status !== 404) throw error;
                        return (await transactionEndpoints.search('')).data;
                    }
                },
                transformTransactionForDisplay,
            );
        } catch (error) {
            console.error('Erreur détaillée:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des transactions');
            }
            throw error;
        }
    }

    // Créer une transaction
    async createTransaction(data: CreateTransactionDTO): Promise<Transaction> {
        try {
            console.log('Creating transaction with data:', data);

            const response = await transactionEndpoints.create(data);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création transaction:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    // Mettre à jour une transaction
    async updateTransaction(data: UpdateTransactionDTO): Promise<Transaction> {
        try {
            console.log('Updating transaction with data:', data);

            const response = await transactionEndpoints.update(data);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification transaction:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    // Supprimer une transaction (soft delete)
    async deleteTransaction(id: string): Promise<void> {
        try {
            console.log('Deleting transaction:', id);
            const response = await transactionEndpoints.delete(id);
            console.log('Delete response:', response.data);
        } catch (error) {
            console.error('Erreur suppression transaction:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    // Récupérer une transaction par ID
    async getTransactionById(id: string): Promise<TransactionDisplay> {
        try {
            const response = await transactionEndpoints.getById(id);
            const transaction = response.data.data || response.data;
            return transformTransactionForDisplay(transaction);
        } catch (error) {
            console.error('Erreur chargement transaction:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement de la transaction');
            }
            throw error;
        }
    }

    // Valider un mot de passe pour une transaction
    async validateTransactionPass(id: string, pass: string): Promise<boolean> {
        try {
            const response = await transactionEndpoints.validatePass(id, { pass });
            return response.data.valid || response.data.success || false;
        } catch (error) {
            console.error('Erreur validation pass:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Mot de passe invalide');
            }
            throw error;
        }
    }

    // Récupérer les transactions d'un utilisateur
    async getUserTransactions(userId: string): Promise<TransactionDisplay[]> {
        try {
            const response = await transactionEndpoints.getUserTransactions(userId);
            const transactions = response.data.data || response.data;
            return transactions.map((transaction: Transaction) => 
                transformTransactionForDisplay(transaction)
            );
        } catch (error) {
            console.error('Erreur chargement transactions utilisateur:', error);
            throw error;
        }
    }

    // Récupérer les transactions d'un admin
    async getAdminTransactions(adminId: string): Promise<TransactionDisplay[]> {
        try {
            const response = await transactionEndpoints.getAdminTransactions(adminId);
            const transactions = response.data.data || response.data;
            return transactions.map((transaction: Transaction) => 
                transformTransactionForDisplay(transaction)
            );
        } catch (error) {
            console.error('Erreur chargement transactions admin:', error);
            throw error;
        }
    }

    // Rechercher des transactions
    async searchTransactions(query: string): Promise<TransactionDisplay[]> {
        try {
            const response = await transactionEndpoints.search(query);
            const transactions = response.data.data || response.data;
            return transactions.map((transaction: Transaction) => 
                transformTransactionForDisplay(transaction)
            );
        } catch (error) {
            console.error('Erreur recherche transactions:', error);
            throw error;
        }
    }

    // Calculer les statistiques globales des transactions
    calculateGlobalStats(transactions: TransactionDisplay[]) {
        const totalTransactions = transactions.length;
        
        // Conversion en nombre pour éviter les problèmes de concaténation
        const totalAmount = transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        const totalFrais = transactions.reduce((sum, t) => sum + (Number(t.frais) || 0), 0);
        const totalMontantTotal = transactions.reduce((sum, t) => sum + (Number(t.montantTotal) || 0), 0);
        
        // Transactions par type
        const depotTransactions = transactions.filter(t => t.type === TransactionType.DEPOT);
        const retraitTransactions = transactions.filter(t => t.type === TransactionType.RETRAIT);
        
        const totalDepots = depotTransactions.length;
        const totalRetraits = retraitTransactions.length;
        
        // Calcul des montants en s'assurant que ce sont des nombres
        const montantDepots = depotTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        const montantRetraits = retraitTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        
        // Plus grosse transaction
        const biggestTransaction = transactions.reduce((biggest, current) => {
            const currentAmount = Number(current.amount) || 0;
            const biggestAmount = biggest ? Number(biggest.amount) || 0 : 0;
            return !biggest || currentAmount > biggestAmount ? current : biggest;
        }, null as TransactionDisplay | null);
        
        // Moyenne des montants
        const averageAmount = totalTransactions > 0 ? totalAmount / totalTransactions : 0;

        return {
            totalTransactions,
            totalAmount,
            totalFrais,
            totalMontantTotal,
            totalDepots,
            totalRetraits,
            montantDepots,
            montantRetraits,
            biggestTransaction,
            averageAmount: averageAmount.toFixed(2),
            depotPercentage: totalTransactions > 0 
                ? ((totalDepots / totalTransactions) * 100).toFixed(1) 
                : "0",
            retraitPercentage: totalTransactions > 0 
                ? ((totalRetraits / totalTransactions) * 100).toFixed(1) 
                : "0",
        };
    }

    // Valider les données avant envoi
    validateTransactionData(data: Partial<CreateTransactionDTO>): string[] {
        const errors: string[] = [];
        
        if (data.amount === undefined || data.amount <= 0) {
            errors.push('Le montant doit être supérieur à 0');
        }
        
        if (data.frais === undefined || data.frais < 0) {
            errors.push('Les frais sont requis et doivent être >= 0');
        }
        
        // Validation du pass commentée pour le moment
        // if (!data.pass) {
        //     errors.push('Le mot de passe est requis');
        // }
        
        if (!data.type) {
            errors.push('Le type de transaction est requis');
        }
        
        if (!data.admin) {
            errors.push('L\'admin est requis');
        }
        
        if (!data.phone || data.phone.trim() === '') {
            errors.push('Le numéro de téléphone est requis');
        } else if (!/^[0-9+\-\s]+$/.test(data.phone)) {
            errors.push('Format de téléphone invalide');
        }
        
        return errors;
    }
}

export default new TransactionService();