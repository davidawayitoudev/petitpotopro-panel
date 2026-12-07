import { Match } from './Match';

// Ton enum CategoryName
export enum CategoryName {
  MATCH_RESULT = "MATCH_RESULT",
  BOTH_TEAMS_SCORE = "BOTH_TEAMS_SCORE",
  MATCH_GOAL_SCORER = "MATCH_GOAL_SCORER",
  MATCH_TEAM_QUALIFY = "MATCH_TEAM_QUALIFY",
  FIRST_HALF_RESULT = "FIRST_HALF_RESULT",
  SECOND_HALF_RESULT = "SECOND_HALF_RESULT",
  COMPETITION_WINNER = "COMPETITION_WINNER",
  COMPETITION_TOP_SCORER = "COMPETITION_TOP_SCORER",
  COMPETITION_TOP_ASSIST = "COMPETITION_TOP_ASSIST",
  YELLOW_CARD = "YELLOW_CARD",
  RED_CARD = "RED_CARD"
}

// Interface pour les cotes (Record<string, number>)
export interface Odds {
    [key: string]: number;
}

// Interface principale du Bet
export interface Bet {
    id: string;
    category: CategoryName;
    odds: Odds;
    matchId?: string;
    competitionId?: string;
    isActive: boolean;
    closedAt?: Date | string | null;
    createdAt?: string;
    updatedAt?: string;
    
    // Relations optionnelles (peuplées par l'API)
    match?: Match;
}

// Interface pour l'affichage avec propriétés calculées
export interface BetDisplay extends Bet {
    categoryLabel: string;
    categoryColor: string;
    oddsList: Array<{ key: string; value: number }>;
    matchName?: string;
    statusLabel: string;
    statusColor: string;
    isClosed: boolean;
    formattedClosedAt?: string;
}

// DTO pour la création d'un bet (basé sur BetAccountDto)
export interface CreateBetDTO {
    category: CategoryName;
    matchId?: string;
    competitionId?: string;
    odds: Odds;
}

// DTO pour la mise à jour d'un bet
export interface UpdateBetDTO extends Partial<CreateBetDTO> {
    id: string;
}

// Fonction utilitaire pour obtenir le label de la catégorie (en français)
export const getCategoryLabel = (category: CategoryName): string => {
    const labels: Record<CategoryName, string> = {
        [CategoryName.MATCH_RESULT]: 'Résultat match',
        [CategoryName.BOTH_TEAMS_SCORE]: 'Les deux équipes marquent',
        [CategoryName.MATCH_GOAL_SCORER]: 'Buteur du match',
        [CategoryName.MATCH_TEAM_QUALIFY]: 'Équipe qualifiée',
        [CategoryName.FIRST_HALF_RESULT]: 'Résultat 1ère mi-temps',
        [CategoryName.SECOND_HALF_RESULT]: 'Résultat 2ème mi-temps',
        [CategoryName.COMPETITION_WINNER]: 'Vainqueur compétition',
        [CategoryName.COMPETITION_TOP_SCORER]: 'Meilleur buteur',
        [CategoryName.COMPETITION_TOP_ASSIST]: 'Meilleur passeur',
        [CategoryName.YELLOW_CARD]: 'Carton jaune',
        [CategoryName.RED_CARD]: 'Carton rouge'
    };
    return labels[category] || category;
};

const BET_ODDS_DISPLAY_ORDER: Partial<Record<CategoryName, readonly string[]>> = {
    [CategoryName.MATCH_RESULT]: ['V1', 'X', 'V2'],
    [CategoryName.FIRST_HALF_RESULT]: ['V1', 'X', 'V2'],
    [CategoryName.SECOND_HALF_RESULT]: ['V1', 'X', 'V2'],
    [CategoryName.BOTH_TEAMS_SCORE]: ['OUI', 'NON'],
};

export const getOrderedBetOdds = (
    category: CategoryName,
    oddsValue: unknown,
): Array<{ key: string; value: number }> => {
    if (oddsValue === null || typeof oddsValue !== 'object' || Array.isArray(oddsValue)) return [];

    const outerOdds = oddsValue as Record<string, unknown>;
    const rawOdds = outerOdds.odds !== null
        && typeof outerOdds.odds === 'object'
        && !Array.isArray(outerOdds.odds)
        ? outerOdds.odds as Record<string, unknown>
        : outerOdds;
    const optionOrder = BET_ODDS_DISPLAY_ORDER[category] ?? [];
    const rank = new Map(optionOrder.map((key, index) => [key, index]));

    return Object.entries(rawOdds)
        .flatMap(([rawKey, rawValue], index) => {
            const value = typeof rawValue === 'number'
                ? rawValue
                : typeof rawValue === 'string' && rawValue.trim() !== ''
                    ? Number(rawValue)
                    : Number.NaN;
            if (!Number.isFinite(value)) return [];

            let key = rawKey;
            if (category === CategoryName.BOTH_TEAMS_SCORE) {
                if (['OUI', 'YES'].includes(rawKey.toUpperCase())) key = 'OUI';
                if (['NON', 'NO'].includes(rawKey.toUpperCase())) key = 'NON';
            } else if (
                category === CategoryName.MATCH_RESULT
                || category === CategoryName.FIRST_HALF_RESULT
                || category === CategoryName.SECOND_HALF_RESULT
            ) {
                if (rawKey === '1' || rawKey.toLowerCase() === 'home') key = 'V1';
                if (rawKey === '2' || rawKey.toLowerCase() === 'away') key = 'V2';
                if (rawKey.toUpperCase() === 'X') key = 'X';
            }

            return [{ key, value, index }];
        })
        .sort((a, b) => (rank.get(a.key) ?? optionOrder.length) - (rank.get(b.key) ?? optionOrder.length) || a.index - b.index)
        .map(({ key, value }) => ({ key, value }));
};

// Fonction utilitaire pour obtenir la couleur de la catégorie (pour Tailwind)
export const getCategoryColor = (category: CategoryName): string => {
    const colors: Record<CategoryName, string> = {
        [CategoryName.MATCH_RESULT]: 'bg-purple-100 text-purple-600 border-purple-200',
        [CategoryName.BOTH_TEAMS_SCORE]: 'bg-blue-100 text-blue-600 border-blue-200',
        [CategoryName.MATCH_GOAL_SCORER]: 'bg-green-100 text-green-600 border-green-200',
        [CategoryName.MATCH_TEAM_QUALIFY]: 'bg-yellow-100 text-yellow-600 border-yellow-200',
        [CategoryName.FIRST_HALF_RESULT]: 'bg-orange-100 text-orange-600 border-orange-200',
        [CategoryName.SECOND_HALF_RESULT]: 'bg-amber-100 text-amber-600 border-amber-200',
        [CategoryName.COMPETITION_WINNER]: 'bg-red-100 text-red-600 border-red-200',
        [CategoryName.COMPETITION_TOP_SCORER]: 'bg-indigo-100 text-indigo-600 border-indigo-200',
        [CategoryName.COMPETITION_TOP_ASSIST]: 'bg-pink-100 text-pink-600 border-pink-200',
        [CategoryName.YELLOW_CARD]: 'bg-yellow-100 text-yellow-600 border-yellow-200',
        [CategoryName.RED_CARD]: 'bg-red-100 text-red-600 border-red-200'
    };
    return colors[category] || 'bg-gray-100 text-gray-600 border-gray-200';
};

// Fonction de transformation pour l'affichage
export const transformBetForDisplay = (bet: Bet, matches?: Match[]): BetDisplay => {
    // Trouver le match associé si disponible
    const associatedMatch = bet.match || (matches?.find(m => m.id === bet.matchId));
    
    // Formater la date de fermeture
    const formatDate = (date?: Date | string | null): string | undefined => {
        if (!date) return undefined;
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Convertir l'objet odds en liste pour l'affichage
    const oddsList = getOrderedBetOdds(bet.category, bet.odds);

    // Obtenir le nom du match
    const getMatchName = (): string | undefined => {
        if (!associatedMatch) return undefined;
        
        const homeName = typeof associatedMatch.home === 'string' 
            ? 'Domicile' 
            : associatedMatch.home?.name || 'Domicile';
        const awayName = typeof associatedMatch.away === 'string' 
            ? 'Extérieur' 
            : associatedMatch.away?.name || 'Extérieur';
        
        return `${homeName} vs ${awayName}`;
    };

    return {
        ...bet,
        categoryLabel: getCategoryLabel(bet.category),
        categoryColor: getCategoryColor(bet.category),
        oddsList,
        matchName: getMatchName(),
        statusLabel: bet.isActive ? 'Actif' : 'Inactif',
        statusColor: bet.isActive 
            ? 'bg-green-100 text-green-600 border-green-200'
            : 'bg-red-100 text-red-600 border-red-200',
        isClosed: !bet.isActive || (bet.closedAt ? new Date(bet.closedAt) < new Date() : false),
        formattedClosedAt: bet.closedAt ? formatDate(bet.closedAt) : undefined
    };
};

// Type pour les options de pari (utile pour l'affichage des boutons)
export interface BetOption {
    key: string;
    label: string;
    value: number;
    selected?: boolean;
}

// Fonction pour obtenir les options de pari en fonction de la catégorie
export const getBetOptions = (bet: Bet): BetOption[] => {
    const options: BetOption[] = [];
    
    switch (bet.category) {
        case CategoryName.MATCH_RESULT:
            options.push(
                { key: '1', label: 'Domicile', value: bet.odds['1'] || 0 },
                { key: 'X', label: 'Nul', value: bet.odds['X'] || 0 },
                { key: '2', label: 'Extérieur', value: bet.odds['2'] || 0 }
            );
            break;
            
        case CategoryName.FIRST_HALF_RESULT:
        case CategoryName.SECOND_HALF_RESULT:
            options.push(
                { key: '1', label: 'Domicile', value: bet.odds['1'] || 0 },
                { key: 'X', label: 'Nul', value: bet.odds['X'] || 0 },
                { key: '2', label: 'Extérieur', value: bet.odds['2'] || 0 }
            );
            break;
            
        case CategoryName.BOTH_TEAMS_SCORE:
            options.push(
                { key: 'yes', label: 'Oui', value: bet.odds['yes'] || 0 },
                { key: 'no', label: 'Non', value: bet.odds['no'] || 0 }
            );
            break;
            
        case CategoryName.MATCH_TEAM_QUALIFY:
            // Pour la qualification, on peut avoir les deux équipes
            if (bet.odds['home']) {
                const homeName = bet.match && typeof bet.match.home !== 'string' 
                    ? bet.match.home?.name || 'Domicile' 
                    : 'Domicile';
                options.push({ key: 'home', label: homeName, value: bet.odds['home'] });
            }
            if (bet.odds['away']) {
                const awayName = bet.match && typeof bet.match.away !== 'string' 
                    ? bet.match.away?.name || 'Extérieur' 
                    : 'Extérieur';
                options.push({ key: 'away', label: awayName, value: bet.odds['away'] });
            }
            break;
            
        case CategoryName.MATCH_GOAL_SCORER:
            // Pour les buteurs, on peut avoir plusieurs joueurs
            Object.entries(bet.odds).forEach(([key, value]) => {
                // key pourrait être un ID de joueur, on affiche simplement "Joueur X"
                options.push({ key, label: `Joueur ${key.substring(0, 4)}`, value });
            });
            break;
            
        case CategoryName.YELLOW_CARD:
        case CategoryName.RED_CARD:
            options.push(
                { key: 'over_0.5', label: 'Oui', value: bet.odds['over_0.5'] || 0 },
                { key: 'under_0.5', label: 'Non', value: bet.odds['under_0.5'] || 0 }
            );
            break;
            
        case CategoryName.COMPETITION_WINNER:
        case CategoryName.COMPETITION_TOP_SCORER:
        case CategoryName.COMPETITION_TOP_ASSIST:
            // Pour les compétitions, on affiche toutes les options disponibles
            Object.entries(bet.odds).forEach(([key, value]) => {
                options.push({ key, label: key, value });
            });
            break;
            
        default:
            // Pour les autres catégories, on affiche simplement les clés
            Object.entries(bet.odds).forEach(([key, value]) => {
                options.push({ key, label: key, value });
            });
    }
    
    return options;
};