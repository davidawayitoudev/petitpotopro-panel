// data/models/Coupon.ts
import { CouponBet, CouponBetDisplay, transformCouponBetForDisplay } from './CouponBet';
import { User } from './User';
import { EntityReference } from './EntityRelation';

export enum CouponState {
    WIN = "GAGNER",
    LOOSE = "PERDU",
    PENDING = "PENDING"
}

export interface Coupon {
    id: string;
    user?: Partial<Pick<User, 'id' | 'firstname' | 'lastname' | 'phone' | 'avatar'>> | string | null;
    couponBets: CouponBet[]; // Dans la réponse API, c'est déjà un tableau d'objets complets
    totalOdds: number;
    gains: number;
    amount: number;
    etat: CouponState;
    isDeleted: boolean;
    isPaid: boolean;
    organizationName?: string;
    tournoiName?: string;
    organizationId?: string;
    organisationId?: string;
    tournoiId?: string;
    tournamentId?: string;
    organization?: EntityReference;
    organisation?: EntityReference;
    tournoi?: EntityReference;
    tournament?: EntityReference;
    createdAt?: string;
    updatedAt?: string;
}

// Interface pour l'affichage avec propriétés calculées
export interface CouponDisplay extends Omit<Coupon, 'couponBets'> {
    couponBets: CouponBetDisplay[];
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

// DTO pour la création d'un coupon
export interface CreateCouponDTO {
    user: string; // ID de l'utilisateur
    couponBets: Array<{
        bet: string; // ID du bet
        selectedOptions: Record<string, number>; // Options sélectionnées avec leurs cotes
    }>;
    amount: number;
}

// DTO pour la mise à jour d'un coupon
export interface UpdateCouponDTO extends Partial<CreateCouponDTO> {
    id: string;
    gains?: number;
    totalOdds?: number;
    etat?: CouponState;
    isPaid?: boolean;
}

// Fonction de transformation pour l'affichage (simplifiée)
export const transformCouponForDisplay = (coupon: Coupon): CouponDisplay => {
    // Transformer tous les couponBets
    const couponBetsDisplay = coupon.couponBets?.map(transformCouponBetForDisplay) || [];
    const user = typeof coupon.user === 'object' && coupon.user !== null ? coupon.user : undefined;
    const userName = [user?.firstname, user?.lastname].filter(Boolean).join(' ').trim();
    const organizationName = coupon.organizationName
        || (typeof coupon.organization === 'object' && coupon.organization ? coupon.organization.name || coupon.organization.nom : undefined)
        || (typeof coupon.organisation === 'object' && coupon.organisation ? coupon.organisation.name || coupon.organisation.nom : undefined);
    const tournament = coupon.tournoi ?? coupon.tournament;
    const tournoiName = coupon.tournoiName
        || (typeof tournament === 'object' && tournament ? tournament.name || tournament.nom : undefined);

    // Calculer les gains potentiels
    const potentialGains = coupon.amount * coupon.totalOdds;

    // Formatter les nombres
    const formatNumber = (num: number): string => {
        return num.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + ' FCFA';
    };

    // Obtenir le libellé du statut
    const getStatusLabel = (etat: CouponState): string => {
        const labels: Record<CouponState, string> = {
            [CouponState.WIN]: 'Gagné',
            [CouponState.LOOSE]: 'Perdu',
            [CouponState.PENDING]: 'En attente'
        };
        return labels[etat] || etat;
    };

    // Obtenir la couleur du statut
    const getStatusColor = (etat: CouponState): string => {
        const colors: Record<CouponState, string> = {
            [CouponState.WIN]: 'bg-green-100 text-green-600 border-green-200',
            [CouponState.LOOSE]: 'bg-red-100 text-red-600 border-red-200',
            [CouponState.PENDING]: 'bg-yellow-100 text-yellow-600 border-yellow-200'
        };
        return colors[etat] || 'bg-gray-100 text-gray-600 border-gray-200';
    };

    // Formatter la date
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
        couponBets: couponBetsDisplay,
        userName: userName || 'Utilisateur inconnu',
        userPhone: user?.phone || '',
        userAvatar: user?.avatar,
        organizationName,
        tournoiName,
        betsCount: coupon.couponBets?.length || 0,
        gainsFormatted: formatNumber(coupon.gains || 0),
        amountFormatted: formatNumber(coupon.amount),
        totalOddsFormatted: coupon.totalOdds.toFixed(2),
        statusLabel: getStatusLabel(coupon.etat),
        statusColor: getStatusColor(coupon.etat),
        potentialGains,
        potentialGainsFormatted: formatNumber(potentialGains),
        isWin: coupon.etat === CouponState.WIN,
        isLoose: coupon.etat === CouponState.LOOSE,
        isPending: coupon.etat === CouponState.PENDING,
        canBePaid: coupon.etat === CouponState.WIN && !coupon.isPaid,
        dateFormatted: formatDate(coupon.createdAt)
    };
};