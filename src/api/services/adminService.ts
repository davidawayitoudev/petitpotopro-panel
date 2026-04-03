// api/services/adminService.ts
import { 
    Admin, AdminDisplay, transformAdminForDisplay, 
    CreateAdminDTO, UpdateAdminDTO, AdminLoginDTO, 
    ChangeAdminPasswordDTO
} from '@/data/models/Admin';
import axios from 'axios';
import { adminEndpoints } from '../endpoints/admins';

class AdminService {
    // ============================================
    // GESTION DES ADMINS
    // ============================================
    
    // Récupérer tous les admins
    async getAllAdmins(): Promise<AdminDisplay[]> {
        try {
            const response = await adminEndpoints.getAll();
            
            console.log('API Response:', response.data);
            
            const admins = response.data.data || response.data;
            
            return admins.map((admin: Admin) => transformAdminForDisplay(admin));
        } catch (error) {
            console.error('Erreur détaillée:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des admins');
            }
            throw error;
        }
    }

    // api/services/adminService.ts
    async createAdmin(data: CreateAdminDTO | FormData): Promise<Admin> {
        try {
            let formData: FormData;
            
            if (data instanceof FormData) {
                formData = data;
            } else {
                formData = new FormData();
                
                // Vérifier que les données ne sont pas vides
                if (!data.email || !data.password) {
                    throw new Error('Email et mot de passe sont requis');
                }
                
                // S'assurer que nom est présent (peut être vide selon le DTO)
                if (data.nom) {
                    formData.append('nom', data.nom);
                }
                
                formData.append('email', data.email);
                formData.append('password', data.password);
            }

            console.log('FormData contents for create:');
            for (let pair of formData.entries()) {
                console.log(pair[0], pair[1]);
            }

            const response = await adminEndpoints.create(formData);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création admin:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    // Mettre à jour un admin
    async updateAdmin(data: UpdateAdminDTO | FormData): Promise<Admin> {
        try {
            let formData: FormData;
            
            if (data instanceof FormData) {
                formData = data;
                if (!formData.has('id')) {
                    throw new Error('L\'ID est requis pour la mise à jour');
                }
            } else {
                formData = new FormData();
                formData.append('id', data.id);
                
                if (data.nom) formData.append('nom', data.nom);
                if (data.email) formData.append('email', data.email);
                if (data.password) formData.append('password', data.password);
            }

            console.log('FormData contents for update:');
            for (let pair of formData.entries()) {
                console.log(pair[0], pair[1]);
            }

            const response = await adminEndpoints.update(formData);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification admin:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }


    async changePassword(data: ChangeAdminPasswordDTO): Promise<{ message: string }> {
        try {
            // Validation
            if (!data.id) {
                throw new Error('L\'ID de l\'admin est requis');
            }
            
            if (!data.newPassword || data.newPassword.length < 6) {
                throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères');
            }
            
            // Conversion en FormData
            const formData = new FormData();
            formData.append('id', data.id);
            formData.append('newPassword', data.newPassword);
            
            if (data.oldPassword) {
                formData.append('oldPassword', data.oldPassword);
            }
            
            console.log('Changing password for admin:', data.id);
            
            const response = await adminEndpoints.changePassword(formData);
            console.log('Password change response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur changement mot de passe:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors du changement de mot de passe');
            }
            throw error;
        }
    }

    // Supprimer un admin (soft delete)
    async deleteAdmin(id: string): Promise<void> {
        try {
            console.log('Deleting admin:', id);
            const response = await adminEndpoints.delete(id);
            console.log('Delete response:', response.data);
        } catch (error) {
            console.error('Erreur suppression admin:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    // Récupérer un admin par ID
    async getAdminById(id: string): Promise<AdminDisplay> {
        try {
            const response = await adminEndpoints.getById(id);
            const admin = response.data.data || response.data;
            return transformAdminForDisplay(admin);
        } catch (error) {
            console.error('Erreur chargement admin:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement de l\'admin');
            }
            throw error;
        }
    }

    // Connexion admin
    async login(credentials: AdminLoginDTO): Promise<{ admin: Admin; token: string }> {
        try {
            const response = await adminEndpoints.login(credentials);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur connexion admin:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Email ou mot de passe incorrect');
            }
            throw error;
        }
    }

    // Récupérer les transactions d'un admin
    async getAdminTransactions(adminId: string): Promise<any[]> {
        try {
            const response = await adminEndpoints.getAdminTransactions(adminId);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur chargement transactions:', error);
            throw error;
        }
    }

    // Rechercher des admins
    async searchAdmins(query: string): Promise<AdminDisplay[]> {
        try {
            const response = await adminEndpoints.search(query);
            const admins = response.data.data || response.data;
            return admins.map((admin: Admin) => transformAdminForDisplay(admin));
        } catch (error) {
            console.error('Erreur recherche admins:', error);
            throw error;
        }
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    // Calculer les statistiques globales
    calculateGlobalStats(admins: AdminDisplay[]) {
        const totalAdmins = admins.length;
        
        // Admins avec transactions
        const adminsWithTransactions = admins.filter(a => a.transactionsCount > 0).length;
        const adminsWithoutTransactions = totalAdmins - adminsWithTransactions;
        
        // Total des transactions
        const totalTransactions = admins.reduce((sum, a) => sum + a.transactionsCount, 0);
        
        // Admin avec le plus de transactions
        const mostActiveAdmin = admins.reduce((most, current) => 
            !most || current.transactionsCount > most.transactionsCount ? current : most
        , null as AdminDisplay | null);

        // Moyenne des transactions par admin
        const averageTransactionsPerAdmin = totalAdmins > 0 
            ? (totalTransactions / totalAdmins).toFixed(2) 
            : "0";

        return {
            totalAdmins,
            adminsWithTransactions,
            adminsWithoutTransactions,
            totalTransactions,
            mostActiveAdmin,
            averageTransactionsPerAdmin,
            activePercentage: totalAdmins > 0 
                ? ((adminsWithTransactions / totalAdmins) * 100).toFixed(1) 
                : "0",
        };
    }

    // Valider les données avant envoi
    validateAdminData(data: Partial<CreateAdminDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.email || data.email.trim() === '') {
            errors.push('L\'email est requis');
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            errors.push('Format d\'email invalide');
        }
        
        if (data.password && data.password.length < 6) {
            errors.push('Le mot de passe doit contenir au moins 6 caractères');
        }
        
        return errors;
    }

    // Convertir un objet en FormData
    objectToFormData(data: Record<string, any>): FormData {
        const formData = new FormData();
        
        Object.keys(data).forEach(key => {
            const value = data[key];
            
            if (value !== undefined && value !== null) {
                formData.append(key, value.toString());
            }
        });
        
        return formData;
    }
}

export default new AdminService();