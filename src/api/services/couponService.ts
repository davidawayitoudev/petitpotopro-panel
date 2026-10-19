// api/services/couponService.ts
import { 
    Coupon, CouponDisplay, transformCouponForDisplay,
    CreateCouponDTO, UpdateCouponDTO, CouponState
} from '@/data/models/Coupon';
import axios from 'axios';
import { couponEndpoints } from '../endpoints/coupon';
import { fetchAllPaginatedItems, mapPaginatedResponse, PaginatedResponse, PaginationQuery } from '@/data/models/Pagination';

class CouponService {
    // ============================================
    // GESTION DES COUPONS
    // ============================================

    /**
     * Récupérer tous les coupons
     */
    async getAllCoupons(tournoiId?: string): Promise<CouponDisplay[]> {
        try {
            return await fetchAllPaginatedItems(
                async (query) => (await couponEndpoints.getAll(query)).data,
                transformCouponForDisplay,
                tournoiId ? { tournoiId } : {},
            );
        } catch (error) {
            console.error('Erreur chargement coupons:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des coupons');
            }
            throw error;
        }
    }

    async getCouponsPage(query: PaginationQuery): Promise<PaginatedResponse<CouponDisplay>> {
        try {
            const response = await couponEndpoints.getAll(query);
            return mapPaginatedResponse(
                response.data,
                transformCouponForDisplay,
            );
        } catch (error) {
            console.error('Erreur chargement paginé des coupons:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des coupons');
            }
            throw error;
        }
    }

    async getCouponsByOrganization(organizationId: string, tournoiId?: string): Promise<CouponDisplay[]> {
        try {
            return await fetchAllPaginatedItems(
                async (query) => (await couponEndpoints.getByOrganization(organizationId, query)).data,
                transformCouponForDisplay,
                tournoiId ? { tournoiId } : {},
            );
        } catch (error) {
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des coupons de l’organisation');
            }
            throw error;
        }
    }

    async getOrganizationCouponsPage(
        organizationId: string,
        query: PaginationQuery,
    ): Promise<PaginatedResponse<CouponDisplay>> {
        try {
            const response = await couponEndpoints.getByOrganization(organizationId, query);
            return mapPaginatedResponse(
                response.data,
                transformCouponForDisplay,
            );
        } catch (error) {
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des coupons');
            }
            throw error;
        }
    }

    /**
     * Récupérer les coupons en attente
     */
    async getPendingCoupons(): Promise<CouponDisplay[]> {
        try {
            const response = await couponEndpoints.getPending();
            const coupons = response.data.data || response.data;
            return coupons.map((coupon: Coupon) => transformCouponForDisplay(coupon));
        } catch (error) {
            console.error('Erreur chargement coupons en attente:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
            }
            throw error;
        }
    }

    /**
     * Récupérer un coupon par ID
     */
    async getCouponById(id: string): Promise<CouponDisplay> {
        try {
            const response = await couponEndpoints.getById(id);
            const coupon = response.data.data || response.data;
            return transformCouponForDisplay(coupon);
        } catch (error) {
            console.error('Erreur chargement coupon:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement');
            }
            throw error;
        }
    }

    /**
     * Rechercher des coupons
     */
    async searchCoupons(params: Partial<PaginationQuery>): Promise<CouponDisplay[]> {
        try {
            const response = await couponEndpoints.search(params);
            const coupons = response.data.data || response.data;
            
            if (Array.isArray(coupons)) {
                return coupons.map((coupon: Coupon) => transformCouponForDisplay(coupon));
            }
            return [transformCouponForDisplay(coupons)];
        } catch (error) {
            console.error('Erreur recherche coupons:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la recherche');
            }
            throw error;
        }
    }

    /**
     * Créer un coupon
     */
    async createCoupon(data: CreateCouponDTO): Promise<Coupon> {
        try {
            // Validation préliminaire
            const errors = this.validateCouponData(data);
            if (errors.length > 0) {
                throw new Error(`Données invalides : ${errors.join(', ')}`);
            }

            // Calcul du totalOdds (produit des cotes)
            const totalOdds = data.couponBets.reduce((acc, bet) => {
                const betOdds = Object.values(bet.selectedOptions).reduce((sum, odd) => sum * odd, 1);
                return acc * betOdds;
            }, 1);

            const payload = {
                ...data,
                totalOdds,
                gains: totalOdds * data.amount,
                etat: CouponState.PENDING,
                isDeleted: false,
                isPaid: false
            };

            console.log('Creating coupon with payload:', payload);
            const response = await couponEndpoints.create(payload);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création coupon:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    /**
     * Mettre à jour un coupon
     */
    async updateCoupon(data: UpdateCouponDTO): Promise<Coupon> {
        try {
            console.log('Updating coupon with data:', data);
            const response = await couponEndpoints.update(data);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification coupon:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    /**
     * Mettre à jour le statut d'un coupon
     */
    async updateCouponStatus(id: string, etat: CouponState): Promise<Coupon> {
        try {
            console.log('Updating coupon status:', { id, etat });
            const response = await couponEndpoints.updateStatus({ id, etat });
            console.log('Status update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur mise à jour statut coupon:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la mise à jour');
            }
            throw error;
        }
    }

    /**
     * Supprimer un coupon
     */
    async deleteCoupon(id: string): Promise<boolean> {
        try {
            console.log('Deleting coupon:', id);
            const response = await couponEndpoints.delete(id);
            console.log('Delete response:', response.data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur suppression coupon:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    /**
     * Payer un coupon gagnant
     */
    async payCoupon(id: string): Promise<Coupon> {
        return this.updateCoupon({
            id,
            isPaid: true
        });
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    calculateGlobalStats(coupons: CouponDisplay[]) {
        const totalCoupons = coupons.length;
        
        const couponsByStatus = {
            [CouponState.WIN]: coupons.filter(c => c.etat === CouponState.WIN).length,
            [CouponState.LOOSE]: coupons.filter(c => c.etat === CouponState.LOOSE).length,
            [CouponState.PENDING]: coupons.filter(c => c.etat === CouponState.PENDING).length,
        };

        const totalAmount = coupons.reduce((sum, c) => sum + c.amount, 0);
        const totalGains = coupons.reduce((sum, c) => sum + (c.gains || 0), 0);
        const totalPaid = coupons.filter(c => c.isPaid).length;
        const totalUnpaid = coupons.filter(c => c.isWin && !c.isPaid).length;

        const winRate = couponsByStatus[CouponState.WIN] > 0 
            ? ((couponsByStatus[CouponState.WIN] / totalCoupons) * 100).toFixed(1)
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

    validateCouponData(data: Partial<CreateCouponDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.user) {
            errors.push('L\'utilisateur est requis');
        }
        
        if (!data.couponBets || data.couponBets.length === 0) {
            errors.push('Au moins un pari est requis');
        } else if (data.couponBets.length < 2) {
            errors.push('Un coupon doit contenir au moins 2 paris');
        }
        
        if (!data.amount || data.amount <= 0) {
            errors.push('Le montant doit être supérieur à 0');
        }
        
        return errors;
    }
}

export default new CouponService();