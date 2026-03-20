// api/services/tournoiCouponBetService.ts
import { 
    TournoiCouponBet, TournoiCouponBetDisplay, transformTournoiCouponBetForDisplay,
    BetStatus
} from '@/data/models/TournoiCouponBet';
import axios from 'axios';
import { tournoiCouponBetEndpoints } from '../endpoints/tournoiCouponBets';

class TournoiCouponBetService {
    // ============================================
    // GESTION DES COUPON BETS DE TOURNOI
    // ============================================

    /**
     * Récupérer tous les couponBets de tournoi
     */
    async getAllTournoiCouponBets(): Promise<TournoiCouponBetDisplay[]> {
        try {
            const response = await tournoiCouponBetEndpoints.getAll();
            console.log('API Response tournoi couponBets:', response.data);
            
            const couponBets = response.data.data || response.data;
            
            return couponBets.map((couponBet: TournoiCouponBet) => 
                transformTournoiCouponBetForDisplay(couponBet)
            );
        } catch (error) {
            console.error('Erreur chargement tournoi couponBets:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des tournoi couponBets');
            }
            throw error;
        }
    }

    /**
     * Récupérer un couponBet de tournoi par ID
     */
    async getTournoiCouponBetById(id: string): Promise<TournoiCouponBetDisplay> {
        try {
            const response = await tournoiCouponBetEndpoints.getById(id);
            const couponBet = response.data.data || response.data;
            return transformTournoiCouponBetForDisplay(couponBet);
        } catch (error) {
            console.error('Erreur chargement tournoi couponBet:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
            }
            throw error;
        }
    }

    /**
     * Récupérer les couponBets par coupon de tournoi
     */
    async getTournoiCouponBetsByCoupon(tournoiCouponId: string): Promise<TournoiCouponBetDisplay[]> {
        try {
            const all = await this.getAllTournoiCouponBets();
            return all.filter(cb => cb.tournoiCoupon === tournoiCouponId);
        } catch (error) {
            console.warn('Erreur récupération tournoi couponBets par coupon:', error);
            return [];
        }
    }

    /**
     * Mettre à jour le statut d'un couponBet de tournoi
     */
    async updateTournoiCouponBetStatus(id: string, status: BetStatus): Promise<TournoiCouponBet> {
        try {
            console.log('Updating tournoi couponBet status:', { id, status });
            const response = await tournoiCouponBetEndpoints.update({ id, status });
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur mise à jour statut tournoi couponBet:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la mise à jour');
            }
            throw error;
        }
    }
}

export default new TournoiCouponBetService();