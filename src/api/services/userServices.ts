// api/services/userService.ts
import { 
    User, UserDisplay, transformUserForDisplay, 
    RegisterUserDTO, CreateUserDTO, UpdateUserDTO,
    LoginDTO, ForgotPasswordDTO, ResetPasswordDTO,
    ChangePasswordDTO, ReinitialisePasswordDTO,
    SexEnum 
} from '@/data/models/User';
import axios from 'axios';
import { userEndpoints } from '../endpoints/users';
import api from '../config/axios';
import { accountEndpoints } from '../endpoints/accounts';

class UserService {
    // ============================================
    // GESTION DES UTILISATEURS (ADMIN)
    // ============================================
    
    // Récupérer tous les utilisateurs
    async getAllUsers(): Promise<UserDisplay[]> {
        try {
            let users: any[] = [];
            try {
                const response = await userEndpoints.getAll();
                users = response.data?.data || response.data || [];
            } catch (userErr: any) {
                // Fallback sur /accounts si la route /users n'existe plus
                if (userErr.response?.status === 404) {
                    const accResponse = await api.get('/accounts');
                    users = accResponse.data?.data || accResponse.data || [];
                } else {
                    throw userErr;
                }
            }
            
            return Array.isArray(users) ? users.map((user: User) => transformUserForDisplay(user)) : [];
        } catch (error) {
            console.error('Erreur chargement utilisateurs:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des utilisateurs');
            }
            throw error;
        }
    }

    // Créer un utilisateur (admin)
    async createUser(data: CreateUserDTO | FormData): Promise<User> {
        try {
            let formData: FormData;
            
            if (data instanceof FormData) {
                formData = data;
            } else {
                formData = new FormData();
                formData.append('firstname', data.firstname);
                formData.append('lastname', data.lastname);
                formData.append('phone', data.phone);
                
                if (data.email) formData.append('email', data.email);
                if (data.sex) formData.append('sex', data.sex);
                if (data.country) formData.append('country', data.country);
                if (data.password) formData.append('password', data.password);
                if (data.password) formData.append('confirmPass', data.password);
                if (data.avatar) formData.append('avatar', data.avatar);
            }

            console.log('FormData contents for create:');
            for (let pair of formData.entries()) {
                console.log(pair[0], pair[1]);
            }

            const response = await userEndpoints.create(formData);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création utilisateur:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    // Mettre à jour un utilisateur
    async updateUser(data: UpdateUserDTO | FormData): Promise<User> {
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
                
                if (data.firstname) formData.append('firstname', data.firstname);
                if (data.lastname) formData.append('lastname', data.lastname);
                if (data.phone) formData.append('phone', data.phone);
                if (data.email) formData.append('email', data.email);
                if (data.sex) formData.append('sex', data.sex);
                if (data.country) formData.append('country', data.country);
                if (data.avatar) formData.append('avatar', data.avatar);
            }

            console.log('FormData contents for update:');
            for (let pair of formData.entries()) {
                console.log(pair[0], pair[1]);
            }

            const response = await userEndpoints.update(formData);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification utilisateur:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    // Supprimer un utilisateur (soft delete)
    async deleteUser(id: string): Promise<void> {
        try {
            console.log('Deleting user:', id);
            const response = await userEndpoints.delete(id);
            console.log('Delete response:', response.data);
        } catch (error) {
            console.error('Erreur suppression utilisateur:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    // Récupérer un utilisateur par ID
    async getUserById(id: string): Promise<UserDisplay> {
        try {
            const response = await userEndpoints.getById(id);
            const user = response.data.data || response.data;
            return transformUserForDisplay(user);
        } catch (error) {
            console.error('Erreur chargement utilisateur:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement de l\'utilisateur');
            }
            throw error;
        }
    }

    // Activer/Désactiver un utilisateur
    async toggleUserActivation(id: string): Promise<User> {
        try {
            const response = await userEndpoints.toggleActivation(id);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur activation utilisateur:', error);
            throw error;
        }
    }

    async updateAccountRole(id: string, role: 'SUPER_ADMIN' | 'ORGANISATION'): Promise<void> {
        try {
            await accountEndpoints.updateRole(id, role);
        } catch (error) {
            console.error('Erreur changement de rôle:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du changement de rôle');
            }
            throw error;
        }
    }

    async updateAccountStatus(id: string, status: 'ACTIVE' | 'BLOCKED'): Promise<void> {
        try {
            await accountEndpoints.updateStatus(id, status);
        } catch (error) {
            console.error('Erreur changement de statut du compte:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du changement de statut');
            }
            throw error;
        }
    }

    // Rechercher des utilisateurs
    async searchUsers(query: string): Promise<UserDisplay[]> {
        try {
            const response = await userEndpoints.search(query);
            const users = response.data.data || response.data;
            return users.map((user: User) => transformUserForDisplay(user));
        } catch (error) {
            console.error('Erreur recherche utilisateurs:', error);
            throw error;
        }
    }

    // ============================================
    // AUTHENTIFICATION
    // ============================================

    // Inscription
    async register(data: RegisterUserDTO | FormData): Promise<{ user: User; token: string }> {
        try {
            let formData: FormData;
            
            if (data instanceof FormData) {
                formData = data;
            } else {
                formData = new FormData();
                formData.append('firstname', data.firstname);
                formData.append('lastname', data.lastname);
                formData.append('phone', data.phone);
                formData.append('password', data.password);
                formData.append('confirmPass', data.confirmPass);
                
                if (data.email) formData.append('email', data.email);
                if (data.sex) formData.append('sex', data.sex);
                if (data.country) formData.append('country', data.country);
                if (data.avatar) formData.append('avatar', data.avatar);
            }

            const response = await userEndpoints.register(formData);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur inscription:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de l\'inscription');
            }
            throw error;
        }
    }

    // Connexion
    async login(credentials: LoginDTO): Promise<{ user: User; token: string }> {
        try {
            const response = await userEndpoints.login(credentials);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur connexion:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Numéro ou mot de passe incorrect');
            }
            throw error;
        }
    }

    // Demande de réinitialisation
    async forgotPassword(data: ForgotPasswordDTO): Promise<{ message: string }> {
        try {
            const response = await userEndpoints.forgotPassword(data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur demande réinitialisation:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Email non trouvé');
            }
            throw error;
        }
    }

    // Réinitialisation avec OTP
    async resetPassword(data: ResetPasswordDTO): Promise<{ user: User; token: string }> {
        try {
            const response = await userEndpoints.resetPassword(data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur réinitialisation:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Code OTP invalide');
            }
            throw error;
        }
    }

    // Changement de mot de passe
    async changePassword(data: ChangePasswordDTO): Promise<{ message: string }> {
        try {
            const response = await userEndpoints.changePassword(data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur changement mot de passe:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Ancien mot de passe incorrect');
            }
            throw error;
        }
    }

    // Réinitialisation par admin
    async reinitialisePassword(data: ReinitialisePasswordDTO): Promise<{ message: string }> {
        try {
            const response = await userEndpoints.reinitialisePassword(data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur réinitialisation admin:', error);
            throw error;
        }
    }

    // ============================================
    // RELATIONS
    // ============================================

    // Récupérer les transactions d'un utilisateur
    async getUserTransactions(userId: string): Promise<any[]> {
        try {
            const response = await userEndpoints.getUserTransactions(userId);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur chargement transactions:', error);
            throw error;
        }
    }

    // Récupérer les tickets d'un utilisateur
    async getUserTickets(userId: string): Promise<any[]> {
        try {
            const response = await userEndpoints.getUserTickets(userId);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur chargement tickets:', error);
            throw error;
        }
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    // Calculer les statistiques globales
    calculateGlobalStats(users: UserDisplay[]) {
        const totalUsers = users.length;
        const activeUsers = users.filter(u => u.isActivated).length;
        const inactiveUsers = totalUsers - activeUsers;
        const usersWithResetRequest = users.filter(u => u.askForReset).length;
        
        // Solde total
        const totalSolde = users.reduce((sum, u) => sum + (u.solde || 0), 0);
        const averageSolde = totalUsers > 0 ? totalSolde / totalUsers : 0;

        // Répartition par sexe
        const maleUsers = users.filter(u => u.sex === SexEnum.MALE).length;
        const femaleUsers = users.filter(u => u.sex === SexEnum.FEMALE).length;
        const otherUsers = users.filter(u => u.sex === SexEnum.OTHER || !u.sex).length;

        // Utilisateurs avec email vs sans email
        const usersWithEmail = users.filter(u => u.email).length;
        const usersWithoutEmail = totalUsers - usersWithEmail;

        return {
            totalUsers,
            activeUsers,
            inactiveUsers,
            usersWithResetRequest,
            totalSolde,
            averageSolde: averageSolde.toFixed(2),
            maleUsers,
            femaleUsers,
            otherUsers,
            usersWithEmail,
            usersWithoutEmail,
            malePercentage: totalUsers > 0 ? ((maleUsers / totalUsers) * 100).toFixed(1) : "0",
            femalePercentage: totalUsers > 0 ? ((femaleUsers / totalUsers) * 100).toFixed(1) : "0",
            activePercentage: totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(1) : "0",
        };
    }

    // Valider les données avant envoi
    validateUserData(data: Partial<CreateUserDTO | RegisterUserDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.firstname || data.firstname.trim() === '') {
            errors.push('Le prénom est requis');
        }
        
        if (!data.lastname || data.lastname.trim() === '') {
            errors.push('Le nom est requis');
        }
        
        if (!data.phone || data.phone.trim() === '') {
            errors.push('Le numéro de téléphone est requis');
        } else if (!/^[0-9+\-\s]+$/.test(data.phone)) {
            errors.push('Format de téléphone invalide');
        }
        
        if ('password' in data && data.password && data.password.length < 8) {
            errors.push('Le mot de passe doit contenir au moins 8 caractères');
        }
        
        if ('confirmPass' in data && data.password !== data.confirmPass) {
            errors.push('Les mots de passe ne correspondent pas');
        }
        
        return errors;
    }
}

export default new UserService();