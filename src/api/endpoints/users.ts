// api/endpoints/users.ts
import { LoginDTO, ForgotPasswordDTO, ResetPasswordDTO, ChangePasswordDTO, ReinitialisePasswordDTO } from '@/data/models/User';
import api from '../config/axios';

const USERS_ENDPOINT = '/users';

export const userEndpoints = {
    // Récupérer tous les utilisateurs
    getAll: () => api.get(USERS_ENDPOINT),
    
    // Récupérer un utilisateur par ID
    getById: (id: string) => api.get(`${USERS_ENDPOINT}/${id}`),
    
    // Créer un nouvel utilisateur (admin)
    create: (userData: FormData) => api.post(`${USERS_ENDPOINT}/register`, userData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Mettre à jour un utilisateur
    update: (userData: FormData) => api.patch(`${USERS_ENDPOINT}/update`, userData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Supprimer un utilisateur (soft delete)
    delete: (id: string) => api.delete(`${USERS_ENDPOINT}/${id}`),
    
    // Inscription d'un nouvel utilisateur
    register: (userData: FormData) => api.post(`${USERS_ENDPOINT}/register`, userData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    
    // Connexion
    login: (credentials: LoginDTO) => api.post(`${USERS_ENDPOINT}/login`, credentials),
    
    // Demande de réinitialisation de mot de passe
    forgotPassword: (data: ForgotPasswordDTO) => api.post(`${USERS_ENDPOINT}/forgot-password`, data),
    
    // Réinitialisation avec OTP
    resetPassword: (data: ResetPasswordDTO) => api.post(`${USERS_ENDPOINT}/reset-password`, data),
    
    // Changement de mot de passe (utilisateur connecté)
    changePassword: (data: ChangePasswordDTO) => api.post(`${USERS_ENDPOINT}/change-password`, data),
    
    // Réinitialisation de mot de passe par admin
    reinitialisePassword: (data: ReinitialisePasswordDTO) => api.post(`${USERS_ENDPOINT}/reinitialise-password`, data),
    
    // Activer/Désactiver un utilisateur
    toggleActivation: (id: string) => api.patch(`${USERS_ENDPOINT}/${id}/toggle-activation`),
    
    // Rechercher des utilisateurs
    search: (query: string) => api.get(`${USERS_ENDPOINT}/search?q=${query}`),
    
    // Récupérer les transactions d'un utilisateur
    getUserTransactions: (userId: string) => api.get(`${USERS_ENDPOINT}/${userId}/transactions`),
    
    // Récupérer les tickets d'un utilisateur
    getUserTickets: (userId: string) => api.get(`${USERS_ENDPOINT}/${userId}/tickets`),
};