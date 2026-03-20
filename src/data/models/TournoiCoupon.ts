// data/models/TournoiCoupon.ts
import { TournoiCouponBet, TournoiCouponBetDisplay, transformTournoiCouponBetForDisplay } from './TournoiCouponBet';
import { User } from './User';

export enum TournoiCouponState {
    WIN = "GAGNER",
    LOOSE = "PERDU",
    PENDING = "PENDING"
}

export interface TournoiCoupon {
    id: string;
    user: User;
    tournoiCouponBets: TournoiCouponBet[];
    totalOdds: number;
    gains: number;
    amount: number;
    etat: TournoiCouponState;
    isDeleted: boolean;
    isPaid: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface TournoiCouponDisplay extends Omit<TournoiCoupon, 'tournoiCouponBets'> {
    tournoiCouponBets: TournoiCouponBetDisplay[];
    userName: string;
    userPhone: string;
    userAvatar?: string;
    betsCount: number;
    gainsFormatted: string;
    amountFormatted: string;
    totalOddsFormatted: string;
    statusLabel: string;
    statusColor: string;
    potentialGains: number;
    potentialGainsFormatted: string;
    isWin: boolean;
    isLoose: boolean;
    isPending: boolean;
    canBePaid: boolean;
    dateFormatted: string;
}

export interface CreateTournoiCouponDTO {
    user: string;
    tournoiCouponBets: Array<{
        bet: string;
        selectedOptions: Record<string, number>;
    }>;
    amount: number;
}

export interface UpdateTournoiCouponDTO extends Partial<CreateTournoiCouponDTO> {
    id: string;
    gains?: number;
    totalOdds?: number;
    etat?: TournoiCouponState;
    isPaid?: boolean;
}

// Fonction de transformation pour l'affichage
export const transformTournoiCouponForDisplay = (coupon: TournoiCoupon): TournoiCouponDisplay => {
    
    const tournoiCouponBetsDisplay = coupon.tournoiCouponBets?.map(
        bet => transformTournoiCouponBetForDisplay(bet)
    ) || [];

    const potentialGains = coupon.amount * coupon.totalOdds;

    const formatNumber = (num: number): string => {
        return num.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' FCFA';
    };

    const getStatusLabel = (etat: TournoiCouponState): string => {
        const labels: Record<TournoiCouponState, string> = {
            [TournoiCouponState.WIN]: 'Gagné',
            [TournoiCouponState.LOOSE]: 'Perdu',
            [TournoiCouponState.PENDING]: 'En attente'
        };
        return labels[etat] || etat;
    };

    const getStatusColor = (etat: TournoiCouponState): string => {
        const colors: Record<TournoiCouponState, string> = {
            [TournoiCouponState.WIN]: 'bg-green-100 text-green-600 border-green-200',
            [TournoiCouponState.LOOSE]: 'bg-red-100 text-red-600 border-red-200',
            [TournoiCouponState.PENDING]: 'bg-yellow-100 text-yellow-600 border-yellow-200'
        };
        return colors[etat] || 'bg-gray-100 text-gray-600 border-gray-200';
    };

    const formatDate = (date?: string): string => {
        if (!date) return 'Date inconnue';
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return {
        ...coupon,
        tournoiCouponBets: tournoiCouponBetsDisplay,
        userName: `${coupon.user.firstname} ${coupon.user.lastname}`,
        userPhone: coupon.user.phone,
        userAvatar: coupon.user.avatar,
        betsCount: coupon.tournoiCouponBets?.length || 0,
        gainsFormatted: formatNumber(coupon.gains || 0),
        amountFormatted: formatNumber(coupon.amount),
        totalOddsFormatted: coupon.totalOdds.toFixed(2),
        statusLabel: getStatusLabel(coupon.etat),
        statusColor: getStatusColor(coupon.etat),
        potentialGains,
        potentialGainsFormatted: formatNumber(potentialGains),
        isWin: coupon.etat === TournoiCouponState.WIN,
        isLoose: coupon.etat === TournoiCouponState.LOOSE,
        isPending: coupon.etat === TournoiCouponState.PENDING,
        canBePaid: coupon.etat === TournoiCouponState.WIN && !coupon.isPaid,
        dateFormatted: formatDate(coupon.createdAt)
    };
};