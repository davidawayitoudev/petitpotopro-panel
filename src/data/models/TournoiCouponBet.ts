// data/models/TournoiCouponBet.ts
import { Bet } from './Bet';

export enum BetStatus {
    PENDING = 'PENDING',
    GAGNE = 'GAGNE',
    PERDU = 'PERDU',
}

export interface TournoiCouponBet {
    id: string;
    tournoiCoupon: string; // ID du coupon de tournoi
    bet: Bet; // Dans la réponse API, c'est déjà un objet complet
    selectedOptions: Record<string, number>;
    status: BetStatus;
    createdAt?: string;
    updatedAt?: string;
}

// Interface pour l'affichage
export interface TournoiCouponBetDisplay extends Omit<TournoiCouponBet, 'bet'> {
    bet: Bet;
    selectedOptionsList: Array<{ key: string; value: number; label: string }>;
    selectedOdds: number;
    statusLabel: string;
    statusColor: string;
    isPending: boolean;
    isGagne: boolean;
    isPerdu: boolean;
    matchName?: string;
}

// Fonction pour transformer un tournoiCouponBet pour l'affichage
export const transformTournoiCouponBetForDisplay = (couponBet: TournoiCouponBet): TournoiCouponBetDisplay => {
    // Calculer la cote totale sélectionnée (produit des cotes)
    const selectedOdds = Object.values(couponBet.selectedOptions).reduce((acc, odd) => acc * odd, 1);

    // Créer la liste des options sélectionnées avec leurs labels
    const selectedOptionsList = Object.entries(couponBet.selectedOptions).map(([key, value]) => ({
        key,
        value,
        label: key // Par défaut, utiliser la clé comme label
    }));

    // Obtenir le nom du match si disponible
    const matchName = couponBet.bet?.match
        ? (() => {
            const home = typeof couponBet.bet.match.home === 'object' 
                ? couponBet.bet.match.home?.name 
                : 'Domicile';
            const away = typeof couponBet.bet.match.away === 'object' 
                ? couponBet.bet.match.away?.name 
                : 'Extérieur';
            return `${home} vs ${away}`;
        })()
        : undefined;

    // Obtenir le libellé du statut
    const getStatusLabel = (status: BetStatus): string => {
        const labels: Record<BetStatus, string> = {
            [BetStatus.PENDING]: 'En attente',
            [BetStatus.GAGNE]: 'Gagné',
            [BetStatus.PERDU]: 'Perdu'
        };
        return labels[status] || status;
    };

    // Obtenir la couleur du statut
    const getStatusColor = (status: BetStatus): string => {
        const colors: Record<BetStatus, string> = {
            [BetStatus.PENDING]: 'bg-yellow-100 text-yellow-600 border-yellow-200',
            [BetStatus.GAGNE]: 'bg-green-100 text-green-600 border-green-200',
            [BetStatus.PERDU]: 'bg-red-100 text-red-600 border-red-200'
        };
        return colors[status] || 'bg-gray-100 text-gray-600 border-gray-200';
    };

    return {
        ...couponBet,
        bet: couponBet.bet,
        selectedOptionsList,
        selectedOdds,
        statusLabel: getStatusLabel(couponBet.status),
        statusColor: getStatusColor(couponBet.status),
        isPending: couponBet.status === BetStatus.PENDING,
        isGagne: couponBet.status === BetStatus.GAGNE,
        isPerdu: couponBet.status === BetStatus.PERDU,
        matchName
    };
};