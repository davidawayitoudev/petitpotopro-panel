// data/models/Ticket.ts
import { EntityReference } from './EntityRelation';

export enum TicketDuration {
    SIMPLE = "SIMPLE",
    PHASE_POULE = "PHASE DE POULE",
    TOURNOI_COMPLET = "TOURNOI COMPLET"
}

export enum TicketType {
    STANDARD = "STANDARD",
    VIP = "VIP",
}

export enum TicketState {
    VALIDE = "VALIDE",
    UTILISER = "UTILISER",
    SUPPRIMER = "SUPPRIMER",
}

export interface Ticket {
    id: string;
    qrCode?: string;
    code?: string;
    type: TicketType;
    duree: TicketDuration;
    etat: TicketState;
    user: string | { id?: string; firstname?: string; lastname?: string; phone?: string } | null;
    matchs?: Array<string | { id: string }>;
    amount: number;
    date: Date | string;
    lastScanDate?: Date | string;
    isDeleted: boolean;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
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
}

// Interface pour l'affichage avec propriétés calculées
export interface TicketDisplay extends Ticket {
    typeLabel: string;
    typeColor: string;
    dureeLabel: string;
    dureeColor: string;
    etatLabel: string;
    etatColor: string;
    dateFormatted: string;
    lastScanFormatted?: string;
    amountFormatted: string;
    userName: string;
    userPhone: string;
    matchsCount: number;
    qrCodeUrl?: string;
}

// Fonction pour transformer un ticket API en format d'affichage
export const transformTicketForDisplay = (ticket: Ticket): TicketDisplay => {
    const getTypeLabel = (type: TicketType): string => {
        const labels: Record<TicketType, string> = {
            [TicketType.STANDARD]: 'Standard',
            [TicketType.VIP]: 'VIP'
        };
        return labels[type] || type;
    };

    const getTypeColor = (type: TicketType): string => {
        const colors: Record<TicketType, string> = {
            [TicketType.STANDARD]: 'bg-blue-100 text-blue-600 border-blue-200',
            [TicketType.VIP]: 'bg-purple-100 text-purple-600 border-purple-200'
        };
        return colors[type] || 'bg-gray-100 text-gray-600';
    };

    const getDureeLabel = (duree: TicketDuration): string => {
        const labels: Record<TicketDuration, string> = {
            [TicketDuration.SIMPLE]: 'Simple',
            [TicketDuration.PHASE_POULE]: 'Phase de poule',
            [TicketDuration.TOURNOI_COMPLET]: 'Tournoi complet'
        };
        return labels[duree] || duree;
    };

    const getDureeColor = (duree: TicketDuration): string => {
        const colors: Record<TicketDuration, string> = {
            [TicketDuration.SIMPLE]: 'bg-gray-100 text-gray-600',
            [TicketDuration.PHASE_POULE]: 'bg-green-100 text-green-600',
            [TicketDuration.TOURNOI_COMPLET]: 'bg-yellow-100 text-yellow-600'
        };
        return colors[duree] || 'bg-gray-100 text-gray-600';
    };

    const getEtatLabel = (etat: TicketState): string => {
        const labels: Record<TicketState, string> = {
            [TicketState.VALIDE]: 'Valide',
            [TicketState.UTILISER]: 'Utilisé',
            [TicketState.SUPPRIMER]: 'Supprimé'
        };
        return labels[etat] || etat;
    };

    const getEtatColor = (etat: TicketState): string => {
        const colors: Record<TicketState, string> = {
            [TicketState.VALIDE]: 'bg-green-100 text-green-600 border-green-200',
            [TicketState.UTILISER]: 'bg-gray-100 text-gray-600 border-gray-200',
            [TicketState.SUPPRIMER]: 'bg-red-100 text-red-600 border-red-200'
        };
        return colors[etat] || 'bg-gray-100 text-gray-600';
    };

    const formatDate = (date?: Date | string): string => {
        if (!date) return 'Non disponible';
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatAmount = (amount: number): string => {
        return amount.toLocaleString('fr-FR') + ' FCFA';
    };

    // Extraire les infos de l'utilisateur
    let userName = 'Utilisateur inconnu';
    let userPhone = '';
    if (ticket.user && typeof ticket.user === 'object') {
        userName = `${ticket.user.firstname || ''} ${ticket.user.lastname || ''}`.trim() || 'Utilisateur';
        userPhone = ticket.user.phone || '';
    }
    const organizationName = ticket.organizationName
        || (typeof ticket.organization === 'object' && ticket.organization ? ticket.organization.name || ticket.organization.nom : undefined)
        || (typeof ticket.organisation === 'object' && ticket.organisation ? ticket.organisation.name || ticket.organisation.nom : undefined);
    const tournament = ticket.tournoi ?? ticket.tournament;
    const tournoiName = ticket.tournoiName
        || (typeof tournament === 'object' && tournament ? tournament.name || tournament.nom : undefined);

    return {
        ...ticket,
        typeLabel: getTypeLabel(ticket.type),
        typeColor: getTypeColor(ticket.type),
        dureeLabel: getDureeLabel(ticket.duree),
        dureeColor: getDureeColor(ticket.duree),
        etatLabel: getEtatLabel(ticket.etat),
        etatColor: getEtatColor(ticket.etat),
        dateFormatted: formatDate(ticket.date),
        lastScanFormatted: ticket.lastScanDate ? formatDate(ticket.lastScanDate) : undefined,
        amountFormatted: formatAmount(ticket.amount),
        userName,
        userPhone,
        organizationName,
        tournoiName,
        matchsCount: ticket.matchs?.length || 0,
        qrCodeUrl: ticket.qrCode ? `/api/qrcodes/${ticket.qrCode}` : undefined,
    };
};

// DTO pour la création d'un ticket
export interface CreateTicketDTO {
    type: TicketType;
    duree: TicketDuration;
    etat: TicketState;
    user: string; // ID de l'utilisateur
    amount: number;
    date: Date | string;
    lastScanDate?: Date | string;
    matchs?: string[]; // IDs des matchs
    isDeleted?: boolean;
}

// DTO pour la mise à jour d'un ticket
export interface UpdateTicketDTO extends Partial<CreateTicketDTO> {
    id: string;
}
