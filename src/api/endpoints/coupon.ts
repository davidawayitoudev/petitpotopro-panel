// api/endpoints/coupons.ts
import api from '../config/axios';

const COUPONS_ENDPOINT = '/coupons';

export const couponEndpoints = {
    // Récupérer tous les coupons
    getAll: (tournoiId?: string) =>
        api.get(COUPONS_ENDPOINT, { params: { limit: 100, ...(tournoiId ? { tournoiId } : {}) } }),
    getByOrganization: (organizationId: string, tournoiId?: string) =>
        api.get(`${COUPONS_ENDPOINT}/organization/${organizationId}`, {
            params: { limit: 100, ...(tournoiId ? { tournoiId } : {}) },
        }),
    
    // Récupérer les coupons en attente
    getPending: () => api.get(`${COUPONS_ENDPOINT}/pending-coupons`),
    
    // Récupérer un coupon par ID
    getById: (id: string) => api.get(`${COUPONS_ENDPOINT}/${id}`),
    
    // Rechercher des coupons
    search: (params: any) => api.get(`${COUPONS_ENDPOINT}/search`, { params }),
    
    // Créer un coupon
    create: (data: any) => api.post(COUPONS_ENDPOINT, data),
    
    // Mettre à jour un coupon
    update: (data: any) => api.patch(COUPONS_ENDPOINT, data),
    
    // Changer l'état d'un coupon (activer/désactiver)
    setState: (id: string) => api.patch(`${COUPONS_ENDPOINT}/state/${id}`),
    
    // Supprimer un coupon
    delete: (id: string) => api.delete(`${COUPONS_ENDPOINT}/${id}`),
    
    // Mettre à jour le statut d'un coupon (WIN/LOOSE/PENDING)
    updateStatus: (data: any) => api.post(`${COUPONS_ENDPOINT}/status`, data),
};