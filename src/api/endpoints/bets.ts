import { UpdateBetDTO } from '@/data/models/Bet';
import api from '../config/axios';
import { organizationTournamentPath } from './organizationTournament';

const BETS_ENDPOINT = '/bets';

// Type interne pour le payload réel envoyé au backend NestJS.
// Le backend attend { category, matchId?, competitionId?, odds: { odds: {...} } }
// ce qui diffère du CreateBetDTO (où odds est à plat).
// On utilise un type séparé pour éviter les conflits TypeScript.
interface BetApiPayload {
    category: string;
    matchId?: string;
    competitionId?: string;
    odds: { odds: Record<string, number> };
}

export const betEndpoints = {
    // Récupérer tous les bets
    getAll: () => api.get(BETS_ENDPOINT),
    
    // Récupérer un bet par ID
    getById: (id: string) => api.get(`${BETS_ENDPOINT}/${id}`),
    
    // Rechercher des bets
    search: (params: any) => api.get(`${BETS_ENDPOINT}/search`, { params }),
    
    // Créer un nouveau bet
    // Le payload réel diffère du CreateBetDTO : le backend NestJS
    // valide odds.odds via @IsObject(), d'où le wrapping { odds: { odds: {...} } }
    create: (betData: BetApiPayload) => api.post(BETS_ENDPOINT, betData, {
        headers: { 'Content-Type': 'application/json' }
    }),

    createForOrganizationMatch: (
        organizationId: string,
        tournoiId: string,
        matchId: string,
        betData: Omit<BetApiPayload, 'matchId' | 'competitionId'>,
    ) => api.post(
        organizationTournamentPath(organizationId, tournoiId, 'matchs', matchId, 'bets'),
        betData,
        { headers: { 'Content-Type': 'application/json' } },
    ),
    
    // Mettre à jour un bet
    update: (betData: UpdateBetDTO) => api.patch(BETS_ENDPOINT, betData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Changer l'état d'un bet (actif/inactif)
    setState: (id: string) => api.patch(`${BETS_ENDPOINT}/state/${id}`),
    
    // Supprimer un bet
    delete: (id: string) => api.delete(`${BETS_ENDPOINT}/${id}`),
    
    // Récupérer les bets par match (si l'API le supporte)
    getByMatch: (matchId: string) => api.get(`${BETS_ENDPOINT}/match/${matchId}`),
    
    // Récupérer les bets par compétition (si l'API le supporte)
    getByCompetition: (competitionId: string) => api.get(`${BETS_ENDPOINT}/competition/${competitionId}`),
};