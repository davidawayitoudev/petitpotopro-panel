// api/services/matchService.ts
import { 
    Match, MatchDisplay, transformMatchForDisplay, 
    CreateMatchDTO, UpdateMatchDTO, UpdateHalfTimeDTO,
    MatchState, MatchType 
} from '@/data/models/Match';
import axios from 'axios';
import { matchEndpoints } from '../endpoints/matches';

class MatchService {
    // ============================================
    // GESTION DES MATCHS
    // ============================================
    
    // Récupérer tous les matchs (optionnellement filtrés par tournoi)
    async getAllMatches(tournoiId?: string): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.getAll(tournoiId ? { tournoiId } : undefined);
            const raw = response.data;
            const matches = Array.isArray(raw)
              ? raw
              : Array.isArray(raw?.data)
              ? raw.data
              : Array.isArray(raw?.items)
              ? raw.items
              : [];
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur chargement matchs:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des matchs');
            }
            throw error;
        }
    }

    async createOrganizationTournamentMatch(
        organizationId: string,
        tournoiId: string,
        data: CreateMatchDTO,
    ): Promise<Match> {
        try {
            const payload = {
                lieu: data.lieu,
                type: data.type,
                date: data.date,
                home: data.home,
                away: data.away,
                arbitres: data.arbitres,
                ...(data.poule ? { poule: data.poule } : {}),
            };
            const response = await matchEndpoints.createOrganizationTournamentMatch(
                organizationId,
                tournoiId,
                payload,
            );
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création match de l’organisation:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la création du match');
            }
            throw error;
        }
    }

    async updateOrganizationTournamentMatch(
        organizationId: string,
        tournoiId: string,
        data: UpdateMatchDTO,
    ): Promise<Match> {
        try {
            const payload: Record<string, unknown> = { id: data.id };
            for (const field of ['lieu', 'type', 'date', 'home', 'away', 'arbitres', 'poule'] as const) {
                if (data[field] !== undefined) payload[field] = data[field];
            }
            const response = await matchEndpoints.updateOrganizationTournamentMatch(
                organizationId,
                tournoiId,
                data.id,
                payload,
            );
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification match de l’organisation:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification du match');
            }
            throw error;
        }
    }

    async deleteOrganizationTournamentMatch(
        organizationId: string,
        tournoiId: string,
        matchId: string,
    ): Promise<void> {
        try {
            await matchEndpoints.deleteOrganizationTournamentMatch(organizationId, tournoiId, matchId);
        } catch (error) {
            console.error('Erreur suppression match de l’organisation:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression du match');
            }
            throw error;
        }
    }

    // Créer un match
    async createMatch(data: CreateMatchDTO): Promise<Match> {
        try {
            console.log('Creating match with data:', JSON.stringify(data, null, 2));
            
            // Vérifie la structure des bets
            if (data.bets) {
                console.log('Bets structure:', data.bets.map(b => ({
                    category: b.category,
                    odds: b.odds
                })));
            }

            const response = await matchEndpoints.create(data);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création match:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                console.error('Request data:', JSON.stringify(data, null, 2));
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    // Mettre à jour un match
    async updateMatch(data: UpdateMatchDTO): Promise<Match> {
        try {
            console.log('Updating match with data:', data);

            const response = await matchEndpoints.update(data);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification match:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    // Supprimer un match (soft delete)
    async deleteMatch(id: string): Promise<void> {
        try {
            console.log('Deleting match:', id);
            const response = await matchEndpoints.delete(id);
            console.log('Delete response:', response.data);
        } catch (error) {
            console.error('Erreur suppression match:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    // Récupérer un match par ID
    async getMatchById(id: string): Promise<MatchDisplay> {
        try {
            const response = await matchEndpoints.getById(id);
            const match = response.data.data || response.data;
            return transformMatchForDisplay(match);
        } catch (error) {
            console.error('Erreur chargement match:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement du match');
            }
            throw error;
        }
    }

    // Mettre à jour l'état de la mi-temps
    async updateHalfTime(data: UpdateHalfTimeDTO): Promise<Match> {
        try {
            const response = await matchEndpoints.updateHalfTime(data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur mise à jour mi-temps:', error);
            throw error;
        }
    }

    // Récupérer les matchs d'une journée
    async getMatchesByJournee(journee: number): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.getByJournee(journee);
            const matches = response.data.data || response.data;
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur chargement matchs par journée:', error);
            throw error;
        }
    }

    // Récupérer les matchs d'une poule
    async getMatchesByPoule(pouleId: string): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.getByPoule(pouleId);
            const matches = response.data.data || response.data;
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur chargement matchs par poule:', error);
            throw error;
        }
    }

    // Récupérer les matchs d'une équipe
    async getMatchesByTeam(teamId: string): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.getByTeam(teamId);
            const matches = response.data.data || response.data;
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur chargement matchs par équipe:', error);
            throw error;
        }
    }

    // Récupérer les matchs à venir
    async getUpcomingMatches(limit?: number): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.getUpcoming(limit !== undefined ? { limit } : undefined);
            const matches = response.data.data || response.data;
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur chargement matchs à venir:', error);
            throw error;
        }
    }

    // Récupérer les matchs en cours
    async getLiveMatches(): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.getLive();
            const matches = response.data.data || response.data;
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur chargement matchs en cours:', error);
            throw error;
        }
    }

    // Rechercher des matchs
    async searchMatches(query: string): Promise<MatchDisplay[]> {
        try {
            const response = await matchEndpoints.search(query);
            const matches = response.data.data || response.data;
            return matches.map((match: Match) => transformMatchForDisplay(match));
        } catch (error) {
            console.error('Erreur recherche matchs:', error);
            throw error;
        }
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    // Calculer les statistiques globales des matchs
    calculateGlobalStats(matches: MatchDisplay[]) {
        const totalMatches = matches.length;
        
        // Matchs par état
        const matchesAVenir = matches.filter(m => m.etat === MatchState.A_VENIR).length;
        const matchesEnCours = matches.filter(m => m.etat === MatchState.EN_COURS).length;
        const matchesTermines = matches.filter(m => m.etat === MatchState.TERMINER).length;
        // const matchesAnnules = matches.filter(m => m.etat === MatchState.ANNULE).length;
        // const matchesReportes = matches.filter(m => m.etat === MatchState.REPORTE).length;

        // Matchs par type
        const matchesChampionnat = matches.filter(m => m.type === MatchType.POULE).length;
        const matchesCoupe = matches.filter(m => m.type === MatchType.FINALE).length;
        const matchesAmicaux = matches.filter(m => m.type === MatchType.AMICAL).length;
        const matchesEliminatoires = matches.filter(m => m.type === MatchType.HUITIEME).length;
        const matchesPhaseFinale = matches.filter(m => m.type === MatchType.QUART).length;

        // Statistiques de buts
        const totalButs = matches.reduce((sum, m) => {
            if (m.scores) {
                return sum + (m.scores.home || 0) + (m.scores.away || 0);
            }
            return sum;
        }, 0);

        const moyenneButs = totalMatches > 0 ? (totalButs / totalMatches).toFixed(2) : "0";

        // Plus large victoire
        let largestVictory = { match: null as MatchDisplay | null, difference: 0 };
        matches.forEach(m => {
            if (m.scores) {
                const diff = Math.abs((m.scores.home || 0) - (m.scores.away || 0));
                if (diff > largestVictory.difference) {
                    largestVictory = { match: m, difference: diff };
                }
            }
        });

        return {
            totalMatches,
            matchesAVenir,
            matchesEnCours,
            matchesTermines,
            // matchesAnnules,
            // matchesReportes,
            matchesChampionnat,
            matchesCoupe,
            matchesAmicaux,
            matchesEliminatoires,
            matchesPhaseFinale,
            totalButs,
            moyenneButs,
            largestVictory: largestVictory.match,
            largestVictoryDiff: largestVictory.difference,
            pourcentageTermines: totalMatches > 0 
                ? ((matchesTermines / totalMatches) * 100).toFixed(1) 
                : "0",
        };
    }

    // Valider les données avant envoi
    validateMatchData(data: Partial<CreateMatchDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.lieu || data.lieu.trim() === '') {
            errors.push('Le lieu est requis');
        }
        
        if (!data.type) {
            errors.push('Le type de match est requis');
        }
        
        if (!data.date) {
            errors.push('La date du match est requise');
        }
        
        if (!data.home) {
            errors.push('L\'équipe à domicile est requise');
        }
        
        if (!data.away) {
            errors.push('L\'équipe à l\'extérieur est requise');
        }
        
        if (data.home === data.away) {
            errors.push('Les équipes doivent être différentes');
        }
        
        if (!data.arbitres || data.arbitres.length === 0) {
            errors.push('Au moins un arbitre est requis');
        }
        
        return errors;
    }

    // Formater la date pour l'envoi
    formatDateForAPI(date: Date): string {
        return date.toISOString();
    }
}

export default new MatchService();