// api/services/couponBetService.ts
import { 
    CouponBet, CouponBetDisplay, transformCouponBetForDisplay, BetStatus
} from '@/data/models/CouponBet';
import axios from 'axios';
import { couponBetEndpoints } from '../endpoints/couponBet';

class CouponBetService {
    // ============================================
    // GESTION DES COUPON BETS
    // ============================================

    /**
     * Récupérer tous les couponBets
     */
    async getAllCouponBets(): Promise<CouponBetDisplay[]> {
        try {
            const response = await couponBetEndpoints.getAll();
            console.log('API Response couponBets:', response.data);
            
            const couponBets = response.data.data || response.data;
            
            return couponBets.map((couponBet: CouponBet) => 
                transformCouponBetForDisplay(couponBet)
            );
        } catch (error) {
            console.error('Erreur chargement couponBets:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des couponBets');
            }
            throw error;
        }
    }

    /**
     * Récupérer un couponBet par ID
     */
    async getCouponBetById(id: string): Promise<CouponBetDisplay> {
        try {
            const response = await couponBetEndpoints.getById(id);
            const couponBet = response.data.data || response.data;
            return transformCouponBetForDisplay(couponBet);
        } catch (error) {
            console.error('Erreur chargement couponBet:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
            }
            throw error;
        }
    }

    /**
     * Récupérer les couponBets par coupon
     */
    async getCouponBetsByCoupon(couponId: string): Promise<CouponBetDisplay[]> {
        try {
            const all = await this.getAllCouponBets();
            return all.filter(cb => cb.coupon === couponId);
        } catch (error) {
            console.warn('Erreur récupération couponBets par coupon:', error);
            return [];
        }
    }

    /**
     * Mettre à jour le statut d'un couponBet
     */
    async updateCouponBetStatus(id: string, status: BetStatus): Promise<CouponBet> {
        try {
            console.log('Updating couponBet status:', { id, status });
            const response = await couponBetEndpoints.update({ id, status });
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur mise à jour statut couponBet:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la mise à jour');
            }
            throw error;
        }
    }
}

export default new CouponBetService();