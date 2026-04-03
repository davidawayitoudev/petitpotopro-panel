// api/endpoints/admins.ts
import { AdminLoginDTO } from '@/data/models/Admin';
import api from '../config/axios';

const ADMINS_ENDPOINT = '/admins';

export const adminEndpoints = {
    // Récupérer tous les admins
    getAll: () => api.get(ADMINS_ENDPOINT),
    
    // Récupérer un admin par ID
    getById: (id: string) => api.get(`${ADMINS_ENDPOINT}/${id}`),
    
    // Créer un nouvel admin
    create: (adminData: FormData) => api.post(ADMINS_ENDPOINT, adminData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Mettre à jour un admin
    update: (adminData: FormData) => api.patch(ADMINS_ENDPOINT, adminData, {
        headers: { 'Content-Type': 'application/json' }
    }),

    changePassword: (adminData: FormData) => api.patch(`${ADMINS_ENDPOINT}/change-password`, adminData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Supprimer un admin (soft delete)
    delete: (id: string) => api.delete(`${ADMINS_ENDPOINT}/${id}`),
    
    // Connexion admin
    login: (credentials: AdminLoginDTO) => api.post(`${ADMINS_ENDPOINT}/login`, credentials),
    
    // Récupérer les transactions d'un admin
    getAdminTransactions: (adminId: string) => api.get(`${ADMINS_ENDPOINT}/${adminId}/transactions`),
    
    // Rechercher des admins
    search: (query: string) => api.get(`${ADMINS_ENDPOINT}/search?q=${query}`),

    // Récupérer le rapport
    getReport: () => api.get(`${ADMINS_ENDPOINT}/report`),
};