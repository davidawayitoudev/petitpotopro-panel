// api/endpoints/couponBets.ts
import api from '../config/axios';

const COUPON_BETS_ENDPOINT = '/coupon-bets';

export const couponBetEndpoints = {
    // Récupérer tous les couponBets
    getAll: () => api.get(COUPON_BETS_ENDPOINT),
    
    // Récupérer un couponBet par ID
    getById: (id: string) => api.get(`${COUPON_BETS_ENDPOINT}/${id}`),
    
    // Rechercher des couponBets
    search: (params: any) => api.get(`${COUPON_BETS_ENDPOINT}/search`, { params }),
    
    // Créer un couponBet
    create: (data: any) => api.post(COUPON_BETS_ENDPOINT, data),
    
    // Mettre à jour un couponBet
    update: (data: any) => api.patch(COUPON_BETS_ENDPOINT, data),
    
    // Changer l'état d'un couponBet (PENDING/GAGNE/PERDU)
    setState: (id: string) => api.patch(`${COUPON_BETS_ENDPOINT}/state/${id}`),
    
    // Supprimer un couponBet
    delete: (id: string) => api.delete(`${COUPON_BETS_ENDPOINT}/${id}`),
};