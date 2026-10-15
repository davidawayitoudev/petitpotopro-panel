// api/endpoints/tournoiCoupons.ts
import api from '../config/axios';

const TOURNOI_COUPONS_ENDPOINT = '/tournoi-coupons';

export const tournoiCouponEndpoints = {
    // Récupérer tous les coupons de tournoi
    getAll: (tournoiId?: string) =>
        api.get(TOURNOI_COUPONS_ENDPOINT, { params: { limit: 100, ...(tournoiId ? { tournoiId } : {}) } }),
    getByOrganization: (organizationId: string, tournoiId?: string) =>
        api.get(`${TOURNOI_COUPONS_ENDPOINT}/organization/${organizationId}`, {
            params: { limit: 100, ...(tournoiId ? { tournoiId } : {}) },
        }),
    
    // Récupérer les coupons en attente
    getPending: () => api.get(`${TOURNOI_COUPONS_ENDPOINT}/pending-coupons`),
    
    // Récupérer un coupon par ID
    getById: (id: string) => api.get(`${TOURNOI_COUPONS_ENDPOINT}/${id}`),
    
    // Rechercher des coupons
    search: (params: any) => api.get(`${TOURNOI_COUPONS_ENDPOINT}/search`, { params }),
    
    // Créer un coupon
    create: (data: any) => api.post(TOURNOI_COUPONS_ENDPOINT, data),
    
    // Mettre à jour un coupon
    update: (data: any) => api.patch(TOURNOI_COUPONS_ENDPOINT, data),
    
    // Changer l'état d'un coupon
    setState: (id: string) => api.patch(`${TOURNOI_COUPONS_ENDPOINT}/state/${id}`),
    
    // Supprimer un coupon
    delete: (id: string) => api.delete(`${TOURNOI_COUPONS_ENDPOINT}/${id}`),
    
    // Mettre à jour le statut
    updateStatus: (data: any) => api.post(`${TOURNOI_COUPONS_ENDPOINT}/status`, data),

    // api/endpoints/tournoiCoupons.ts
    checkTournoiCoupons: () => api.get(`${TOURNOI_COUPONS_ENDPOINT}/check-tournoi-coupons`),

    checkCoupons: () => api.post(`${TOURNOI_COUPONS_ENDPOINT}/check-tournoi-coupons`),
};