// api/endpoints/tournoiCouponBets.ts
import api from '../config/axios';

const TOURNOI_COUPON_BETS_ENDPOINT = '/tournoi-coupon-bets';

export const tournoiCouponBetEndpoints = {
    // Récupérer tous les couponBets de tournoi
    getAll: () => api.get(TOURNOI_COUPON_BETS_ENDPOINT),
    
    // Récupérer un couponBet par ID
    getById: (id: string) => api.get(`${TOURNOI_COUPON_BETS_ENDPOINT}/${id}`),
    
    // Rechercher des couponBets
    search: (params: any) => api.get(`${TOURNOI_COUPON_BETS_ENDPOINT}/search`, { params }),
    
    // Créer un couponBet
    create: (data: any) => api.post(TOURNOI_COUPON_BETS_ENDPOINT, data),
    
    // Mettre à jour un couponBet
    update: (data: any) => api.patch(TOURNOI_COUPON_BETS_ENDPOINT, data),
    
    // Changer l'état d'un couponBet
    setState: (id: string) => api.patch(`${TOURNOI_COUPON_BETS_ENDPOINT}/state/${id}`),
    
    // Supprimer un couponBet
    delete: (id: string) => api.delete(`${TOURNOI_COUPON_BETS_ENDPOINT}/${id}`),
};