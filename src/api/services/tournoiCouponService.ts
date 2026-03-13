// api/services/tournoiCouponService.ts
import { 
    TournoiCoupon, TournoiCouponDisplay, transformTournoiCouponForDisplay,
    CreateTournoiCouponDTO, UpdateTournoiCouponDTO, TournoiCouponState
} from '@/data/models/TournoiCoupon';
import axios from 'axios';
import { tournoiCouponEndpoints } from '../endpoints/tournoiCoupon';
class TournoiCouponService {
    // ============================================
    // GESTION DES COUPONS DE TOURNOI
    // ============================================

    /**
     * Récupérer tous les coupons de tournoi
     */
    async getAllTournoiCoupons(): Promise<TournoiCouponDisplay[]> {
        try {
            const response = await tournoiCouponEndpoints.getAll();
            console.log('API Response tournoi coupons:', response.data);
            
            const coupons = response.data.data || response.data;
            
            // Transformer chaque coupon pour l'affichage
            // Les tournoiCouponBets et user sont déjà inclus dans la réponse
            return coupons.map((coupon: TournoiCoupon) => transformTournoiCouponForDisplay(coupon));
        } catch (error) {
            console.error('Erreur chargement coupons de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des coupons de tournoi');
            }
            throw error;
        }
    }

    /**
     * Récupérer les coupons de tournoi en attente
     */
    async getPendingTournoiCoupons(): Promise<TournoiCouponDisplay[]> {
        try {
            const response = await tournoiCouponEndpoints.getPending();
            const coupons = response.data.data || response.data;
            return coupons.map((coupon: TournoiCoupon) => transformTournoiCouponForDisplay(coupon));
        } catch (error) {
            console.error('Erreur chargement coupons de tournoi en attente:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
            }
            throw error;
        }
    }

    /**
     * Récupérer un coupon de tournoi par ID
     */
    async getTournoiCouponById(id: string): Promise<TournoiCouponDisplay> {
        try {
            const response = await tournoiCouponEndpoints.getById(id);
            const coupon = response.data.data || response.data;
            return transformTournoiCouponForDisplay(coupon);
        } catch (error) {
            console.error('Erreur chargement coupon de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
            }
            throw error;
        }
    }

    /**
     * Rechercher des coupons de tournoi
     */
    async searchTournoiCoupons(params: any): Promise<TournoiCouponDisplay[]> {
        try {
            const response = await tournoiCouponEndpoints.search(params);
            const coupons = response.data.data || response.data;
            
            if (Array.isArray(coupons)) {
                return coupons.map((coupon: TournoiCoupon) => transformTournoiCouponForDisplay(coupon));
            }
            return [transformTournoiCouponForDisplay(coupons)];
        } catch (error) {
            console.error('Erreur recherche coupons de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la recherche');
            }
            throw error;
        }
    }

    /**
     * Créer un coupon de tournoi
     */
    async createTournoiCoupon(data: CreateTournoiCouponDTO): Promise<TournoiCoupon> {
        try {
            // Validation préliminaire
            const errors = this.validateTournoiCouponData(data);
            if (errors.length > 0) {
                throw new Error(`Données invalides : ${errors.join(', ')}`);
            }

            // Calcul du totalOdds (produit des cotes)
            const totalOdds = data.tournoiCouponBets.reduce((acc, bet) => {
                const betOdds = Object.values(bet.selectedOptions).reduce((sum, odd) => sum * odd, 1);
                return acc * betOdds;
            }, 1);

            const payload = {
                ...data,
                totalOdds,
                gains: totalOdds * data.amount,
                etat: TournoiCouponState.PENDING,
                isDeleted: false,
                isPaid: false
            };

            console.log('Creating tournoi coupon with payload:', payload);
            const response = await tournoiCouponEndpoints.create(payload);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création coupon de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    /**
     * Mettre à jour un coupon de tournoi
     */
    async updateTournoiCoupon(data: UpdateTournoiCouponDTO): Promise<TournoiCoupon> {
        try {
            console.log('Updating tournoi coupon with data:', data);
            const response = await tournoiCouponEndpoints.update(data);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification coupon de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    /**
     * Mettre à jour le statut d'un coupon de tournoi
     */
    async updateTournoiCouponStatus(id: string, etat: TournoiCouponState): Promise<TournoiCoupon> {
        try {
            console.log('Updating tournoi coupon status:', { id, etat });
            const response = await tournoiCouponEndpoints.updateStatus({ id, etat });
            console.log('Status update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur mise à jour statut coupon de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la mise à jour');
            }
            throw error;
        }
    }

    /**
     * Supprimer un coupon de tournoi
     */
    async deleteTournoiCoupon(id: string): Promise<boolean> {
        try {
            console.log('Deleting tournoi coupon:', id);
            const response = await tournoiCouponEndpoints.delete(id);
            console.log('Delete response:', response.data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur suppression coupon de tournoi:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    /**
     * Payer un coupon de tournoi gagnant
     */
    async payTournoiCoupon(id: string): Promise<TournoiCoupon> {
        return this.updateTournoiCoupon({
            id,
            isPaid: true
        });
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    calculateGlobalStats(coupons: TournoiCouponDisplay[]) {
        const totalCoupons = coupons.length;
        
        const couponsByStatus = {
            [TournoiCouponState.WIN]: coupons.filter(c => c.etat === TournoiCouponState.WIN).length,
            [TournoiCouponState.LOOSE]: coupons.filter(c => c.etat === TournoiCouponState.LOOSE).length,
            [TournoiCouponState.PENDING]: coupons.filter(c => c.etat === TournoiCouponState.PENDING).length,
        };

        const totalAmount = coupons.reduce((sum, c) => sum + c.amount, 0);
        const totalGains = coupons.reduce((sum, c) => sum + (c.gains || 0), 0);
        const totalPaid = coupons.filter(c => c.isPaid).length;
        const totalUnpaid = coupons.filter(c => c.isWin && !c.isPaid).length;

        const winRate = couponsByStatus[TournoiCouponState.WIN] > 0 
            ? ((couponsByStatus[TournoiCouponState.WIN] / totalCoupons) * 100).toFixed(1)
            : "0";

        const averageOdds = coupons.reduce((sum, c) => sum + c.totalOdds, 0) / totalCoupons || 0;

        return {
            totalCoupons,
            couponsByStatus,
            totalAmount,
            totalGains,
            totalPaid,
            totalUnpaid,
            winRate,
            averageOdds: averageOdds.toFixed(2),
            profit: totalGains - totalAmount,
        };
    }

    validateTournoiCouponData(data: Partial<CreateTournoiCouponDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.user) {
            errors.push('L\'utilisateur est requis');
        }
        
        if (!data.tournoiCouponBets || data.tournoiCouponBets.length === 0) {
            errors.push('Au moins un pari est requis');
        } else if (data.tournoiCouponBets.length < 2) {
            errors.push('Un coupon de tournoi doit contenir au moins 2 paris');
        }
        
        if (!data.amount || data.amount <= 0) {
            errors.push('Le montant doit être supérieur à 0');
        }
        
        return errors;
    }
}

export default new TournoiCouponService();