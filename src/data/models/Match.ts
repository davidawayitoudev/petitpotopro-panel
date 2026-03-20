import { Bet, BetDisplay, CategoryName, transformBetForDisplay } from "./Bet";

// data/models/Match.ts
export enum MatchType {
    POULE = "PHASE DE POULE",
    HUITIEME = "1/8 FINALE",
    QUART = "1/4 FINALE",
    DEMI = "1/2 FINALE",
    FINALE = "FINALE",
    AMICAL = "AMICAL"
}

export enum MatchState {
    A_VENIR = "A_VENIR",
    EN_COURS = "EN_COURS",
    TERMINER = "TERMINER",
}

export enum HalfPauseState {
    FIRST_HALF = 'FIRST_HALF',
    HALF_TIME = 'HALF_TIME',
    SECOND_HALF = 'SECOND_HALF'
}

export enum EventType {
    BUT = "BUT",
    CARTON_JAUNE = "CARTON JAUNE",
    CARTON_ROUGE = "CARTON ROUGE",
}

export interface MatchScores {
    home: number;
    away: number;
    halfTime?: {
        home: number;
        away: number;
    };
}

export interface MatchEvent {
    id?: string;
    type: EventType;
    minute: number;
    player?: string;
    team: string;
    extraTime?: boolean;
}

export interface Match {
    id: string;
    lieu: string;
    type: MatchType;
    etat?: MatchState;
    journee?: number;
    date: Date | string;
    home: string | any;
    away: string | any;
    scores?: MatchScores;
    events?: MatchEvent[];
    poule?: string | any;
    arbitres: string[] | any[];
    isProlongation?: boolean;
    isTirAuxButs?: boolean;
    homePenalty?: number;
    awayPenalty?: number;
    teamQualify?: string | any;
    halfPauseState?: HalfPauseState;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
    bets?: Bet[];
}

export interface MatchDisplay extends Match {
    homeName: string;
    awayName: string;
    homeLogo?: string;
    awayLogo?: string;
    scoreText: string;
    statusLabel: string;
    statusColor: string;
    typeLabel: string;
    dateFormatted: string;
    timeFormatted: string;
    isFinished: boolean;
    isLive: boolean;
    winner?: string;
    arbitresNames: string[];
    pouleName?: string;
    availableBets?: BetDisplay[];
    hasActiveBets: boolean;
    betsByCategory?: Record<CategoryName, BetDisplay[]>;
}

export const transformMatchForDisplay = (match: Match): MatchDisplay => {
    const getStatusLabel = (etat?: MatchState): string => {
        const labels: Record<MatchState, string> = {
            [MatchState.A_VENIR]: 'À venir',
            [MatchState.EN_COURS]: 'En cours',
            [MatchState.TERMINER]: 'Terminé',
        };
        return etat ? labels[etat] : 'À venir';
    };

    const getStatusColor = (etat?: MatchState): string => {
        const colors: Record<MatchState, string> = {
            [MatchState.A_VENIR]: 'bg-blue-100 text-blue-600 border-blue-200',
            [MatchState.EN_COURS]: 'bg-green-100 text-green-600 border-green-200',
            [MatchState.TERMINER]: 'bg-gray-100 text-gray-600 border-gray-200',
        };
        return etat ? colors[etat] : colors[MatchState.A_VENIR];
    };

    const getTypeLabel = (type: MatchType): string => {
        const labels: Record<MatchType, string> = {
            [MatchType.POULE]: 'Phase de poule',
            [MatchType.HUITIEME]: '1/8 finale',
            [MatchType.QUART]: '1/4 finale',
            [MatchType.DEMI]: '1/2 finale',
            [MatchType.FINALE]: 'Finale',
            [MatchType.AMICAL]: 'Amical',
        };
        return labels[type] || type;
    };

    const formatDate = (date?: Date | string): string => {
        if (!date) return 'Date inconnue';
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit', month: '2-digit', year: 'numeric'
        });
    };

    const formatTime = (date?: Date | string): string => {
        if (!date) return '';
        return new Date(date).toLocaleTimeString('fr-FR', {
            hour: '2-digit', minute: '2-digit'
        });
    };

    const getScoreText = (scores?: MatchScores): string => {
        if (!scores) return '-';
        return `${scores.home} - ${scores.away}`;
    };

    const getHomeName = (): string => {
        if (typeof match.home === 'string') return 'Équipe domicile';
        return match.home?.name || 'Équipe domicile';
    };

    const getAwayName = (): string => {
        if (typeof match.away === 'string') return 'Équipe extérieur';
        return match.away?.name || 'Équipe extérieur';
    };

    const getWinner = (): string | undefined => {
        if (!match.scores) return undefined;
        if (match.scores.home > match.scores.away) return getHomeName();
        if (match.scores.home < match.scores.away) return getAwayName();
        if (match.homePenalty !== undefined && match.awayPenalty !== undefined) {
            if (match.homePenalty > match.awayPenalty) return getHomeName();
            if (match.homePenalty < match.awayPenalty) return getAwayName();
        }
        return undefined;
    };

    const availableBets = match.bets
        ?.filter(bet => bet.isActive)
        .map(bet => transformBetForDisplay(bet, [match]));

    const betsByCategory = availableBets?.reduce((acc, bet) => {
        if (!acc[bet.category]) acc[bet.category] = [];
        acc[bet.category].push(bet);
        return acc;
    }, {} as Record<CategoryName, BetDisplay[]>);

    return {
        ...match,
        homeName: getHomeName(),
        awayName: getAwayName(),
        homeLogo: typeof match.home !== 'string' ? match.home?.logo : undefined,
        awayLogo: typeof match.away !== 'string' ? match.away?.logo : undefined,
        scoreText: getScoreText(match.scores),
        statusLabel: getStatusLabel(match.etat),
        statusColor: getStatusColor(match.etat),
        typeLabel: getTypeLabel(match.type),
        dateFormatted: formatDate(match.date),
        timeFormatted: formatTime(match.date),
        isFinished: match.etat === MatchState.TERMINER,
        isLive: match.etat === MatchState.EN_COURS,
        winner: getWinner(),
        arbitresNames: Array.isArray(match.arbitres)
            ? match.arbitres.map(a => typeof a === 'string' ? 'Arbitre' : a.name || 'Arbitre')
            : [],
        pouleName: typeof match.poule !== 'string' ? match.poule?.name : undefined,
        availableBets,
        hasActiveBets: availableBets ? availableBets.length > 0 : false,
        betsByCategory
    };
};

// ✅ Type pour un bet inclus dans la création d'un match
// Structure exacte attendue par le backend NestJS :
// { category: CategoryName, odds: { odds: { key: number, ... } } }
export interface CreateMatchBetDTO {
    category: CategoryName;
    odds: {
        odds: Record<string, number>;
    };
}

// DTO pour la création d'un match
export interface CreateMatchDTO {
    lieu: string;
    type: MatchType;
    etat?: MatchState;
    journee?: number;
    date: Date | string;
    arbitres: string[];
    home: string;
    away: string;
    scores?: MatchScores;
    events?: MatchEvent[];
    poule?: string;
    isProlongation?: boolean;
    isTirAuxButs?: boolean;
    homePenalty?: number;
    awayPenalty?: number;
    teamQualify?: string;
    halfPauseState?: HalfPauseState;
    // ✅ Bets optionnels à créer avec le match
    bets?: CreateMatchBetDTO[];
}

// DTO pour la mise à jour d'un match
export interface UpdateMatchDTO extends Partial<CreateMatchDTO> {
    id: string;
}

export interface UpdateHalfTimeDTO {
    id: string;
    halfPauseState: HalfPauseState;
}

export interface UpdateStateDto {
    id: string;
    etat: MatchState;
}

export interface UpdateMatchScoreEventDto {
    id: string;
    teamId: string;
    playerId: string;
    minuite: number;
    eventType: EventType;
    homeScore: number;
    awayScore: number;
}

export interface UpdateMatchPenaltyScoreDto {
    id: string;
    homePenalty: number;
    awayPenalty: number;
}

export const getActiveBetsFromMatch = (match: Match): Bet[] =>
    match.bets?.filter(bet => bet.isActive) || [];

export const getBetsByCategoryFromMatch = (match: Match, category: CategoryName): Bet[] =>
    match.bets?.filter(bet => bet.isActive && bet.category === category) || [];

export const matchHasBets = (match: Match): boolean =>
    match.bets?.some(bet => bet.isActive) || false;

export const countBetsByCategory = (match: Match): Record<CategoryName, number> => {
    const counts: Partial<Record<CategoryName, number>> = {};
    match.bets?.forEach(bet => {
        if (bet.isActive) counts[bet.category] = (counts[bet.category] || 0) + 1;
    });
    return counts as Record<CategoryName, number>;
};

export const findBetInMatch = (match: Match, betId: string): Bet | undefined =>
    match.bets?.find(bet => bet.id === betId);