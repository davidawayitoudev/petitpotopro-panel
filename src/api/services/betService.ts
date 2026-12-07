import { 
    Bet, BetDisplay, transformBetForDisplay, 
    CreateBetDTO, UpdateBetDTO, CategoryName 
} from '@/data/models/Bet';
import { Match, MatchState } from '@/data/models/Match';
import axios from 'axios';
import { betEndpoints } from '../endpoints/bets';

class BetService {
    // ============================================
    // GESTION DES BETS
    // ============================================
    
    /**
     * Récupérer tous les bets
     */
    async getAllBets(): Promise<BetDisplay[]> {
        try {
            const response = await betEndpoints.getAll();
            
            console.log('API Response:', response.data);
            
            const bets = response.data.data || response.data;
            
            return bets.map((bet: Bet) => transformBetForDisplay(bet));
        } catch (error) {
            console.error('Erreur détaillée:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des bets');
            }
            throw error;
        }
    }

    /**
     * Récupérer un bet par ID
     */
    async getBetById(id: string): Promise<BetDisplay> {
        try {
            const response = await betEndpoints.getById(id);
            const bet = response.data.data || response.data;
            return transformBetForDisplay(bet);
        } catch (error) {
            console.error('Erreur chargement bet:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement du bet');
            }
            throw error;
        }
    }

    /**
     * Rechercher des bets
     * ✅ FIX: retourne maintenant BetDisplay[] au lieu de BetDisplay
     */
    async searchBets(params: Partial<Bet>): Promise<BetDisplay[]> {
        try {
            const response = await betEndpoints.search(params);
            const bets = response.data.data || response.data;
            // ✅ Gère à la fois un tableau et un objet unique renvoyé par l'API
            if (Array.isArray(bets)) {
                return bets.map((bet: Bet) => transformBetForDisplay(bet));
            }
            return [transformBetForDisplay(bets)];
        } catch (error) {
            console.error('Erreur recherche bet:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la recherche');
            }
            throw error;
        }
    }

    /**
     * Créer un nouveau bet
     * ✅ FIX: validateBetData est maintenant appelée avant l'envoi
     * ✅ FIX: vérification que le match est bien à l'état A_VENIR
     */
    async createBet(data: CreateBetDTO, match?: Match): Promise<Bet> {
        try {
            // ✅ Validation métier : le match doit être À VENIR
            if (match && match.etat !== MatchState.A_VENIR) {
                throw new Error(
                    `Impossible de créer un bet : le match est en état "${match.etat}". ` +
                    `Les bets ne peuvent être créés que sur des matchs à venir.`
                );
            }

            // ✅ Validation des données avant envoi
            const errors = this.validateBetData(data);
            if (errors.length > 0) {
                throw new Error(`Données invalides : ${errors.join(', ')}`);
            }

            // ✅ FIX: le backend attend { odds: { odds: { ... } } }
            // La validation utilise data.odds à plat, mais l'API NestJS
            // attend odds imbriqué dans un objet odds (class-validator @IsObject sur odds.odds)
            const payload = {
                ...data,
                odds: { odds: data.odds },
            };

            console.log('Creating bet with payload:', payload);
            const response = await betEndpoints.create(payload);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création bet:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    async createOrganizationMatchBet(
        organizationId: string,
        tournoiId: string,
        matchId: string,
        data: CreateBetDTO,
        match?: Match,
    ): Promise<Bet> {
        try {
            if (match && match.etat !== MatchState.A_VENIR) {
                throw new Error(
                    `Impossible de créer un bet : le match est en état "${match.etat}". ` +
                    `Les bets ne peuvent être créés que sur des matchs à venir.`,
                );
            }

            if (
                data.category === CategoryName.COMPETITION_WINNER
                || data.category === CategoryName.COMPETITION_TOP_SCORER
                || data.category === CategoryName.COMPETITION_TOP_ASSIST
            ) {
                throw new Error('Cette catégorie de pari est réservée aux compétitions.');
            }

            const errors = this.validateBetData({ ...data, matchId });
            if (errors.length > 0) {
                throw new Error(`Données invalides : ${errors.join(', ')}`);
            }

            const response = await betEndpoints.createForOrganizationMatch(
                organizationId,
                tournoiId,
                matchId,
                {
                    category: data.category,
                    odds: { odds: data.odds },
                },
            );
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création bet pour un match d’organisation:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors de la création du pari');
            }
            throw error;
        }
    }

    /**
     * Mettre à jour un bet
     * ✅ FIX: validateBetData est maintenant appelée avant l'envoi
     */
    async updateBet(data: UpdateBetDTO): Promise<Bet> {
        try {
            // ✅ Validation des données avant envoi
            const errors = this.validateBetData(data);
            if (errors.length > 0) {
                throw new Error(`Données invalides : ${errors.join(', ')}`);
            }

            console.log('Updating bet with data:', data);
            const response = await betEndpoints.update(data);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification bet:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    /**
     * Changer l'état d'un bet (actif/inactif)
     */
    async setBetState(id: string): Promise<boolean> {
        try {
            console.log('Changing bet state:', id);
            const response = await betEndpoints.setState(id);
            console.log('State change response:', response.data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur changement état bet:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors du changement d\'état');
            }
            throw error;
        }
    }

    /**
     * Supprimer un bet
     */
    async deleteBet(id: string): Promise<boolean> {
        try {
            console.log('Deleting bet:', id);
            const response = await betEndpoints.delete(id);
            console.log('Delete response:', response.data);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur suppression bet:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    /**
     * Activer/Désactiver un bet (alias pour setBetState)
     */
    async toggleBetState(id: string): Promise<boolean> {
        return this.setBetState(id);
    }

    /**
     * Récupérer les bets par match
     */
    async getBetsByMatch(matchId: string, matches?: Match[]): Promise<BetDisplay[]> {
        try {
            const response = await betEndpoints.getByMatch(matchId);
            const bets = response.data.data || response.data;
            return bets.map((bet: Bet) => transformBetForDisplay(bet, matches));
        } catch (error) {
            console.warn('Endpoint /match non disponible, fallback sur getAllBets()');
            const allBets = await this.getAllBets();
            return allBets.filter(bet => bet.matchId === matchId);
        }
    }

    /**
     * Récupérer les bets par compétition
     */
    async getBetsByCompetition(competitionId: string): Promise<BetDisplay[]> {
        try {
            const response = await betEndpoints.getByCompetition(competitionId);
            const bets = response.data.data || response.data;
            return bets.map((bet: Bet) => transformBetForDisplay(bet));
        } catch (error) {
            console.warn('Endpoint /competition non disponible, fallback sur getAllBets()');
            const allBets = await this.getAllBets();
            return allBets.filter(bet => bet.competitionId === competitionId);
        }
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    /**
     * Calculer les statistiques globales des bets
     */
    calculateGlobalStats(bets: BetDisplay[]) {
        const totalBets = bets.length;
        
        const betsByCategory: Record<string, number> = {};
        Object.values(CategoryName).forEach(cat => {
            betsByCategory[cat] = bets.filter(b => b.category === cat).length;
        });

        const activeBets = bets.filter(b => b.isActive).length;
        const inactiveBets = bets.filter(b => !b.isActive).length;
        const closedBets = bets.filter(b => b.isClosed).length;
        const betsWithMatch = bets.filter(b => b.matchId).length;
        const betsWithCompetition = bets.filter(b => b.competitionId).length;
        const totalOddsOptions = bets.reduce((sum, b) => sum + Object.keys(b.odds).length, 0);
        const allOdds = bets.flatMap(b => Object.values(b.odds));
        const averageOdds = allOdds.length > 0 
            ? (allOdds.reduce((a, b) => a + b, 0) / allOdds.length).toFixed(2)
            : "0";

        return {
            totalBets,
            betsByCategory,
            activeBets,
            inactiveBets,
            closedBets,
            betsWithMatch,
            betsWithCompetition,
            totalOddsOptions,
            averageOdds,
            activePercentage: totalBets > 0 ? ((activeBets / totalBets) * 100).toFixed(1) : "0",
        };
    }

    /**
     * Valider les données avant envoi
     * ✅ FIX: validation des cotes avec seuil > 1 (strictement)
     */
    validateBetData(data: Partial<CreateBetDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.category) {
            errors.push('La catégorie du pari est requise');
        }
        
        if (!data.odds || Object.keys(data.odds).length === 0) {
            errors.push('Au moins une cote est requise');
        } else {
            Object.entries(data.odds).forEach(([key, value]) => {
                if (typeof value !== 'number' || isNaN(value)) {
                    errors.push(`La cote "${key}" doit être un nombre valide`);
                } else if (value <= 1) {
                    errors.push(`La cote "${key}" doit être strictement supérieure à 1 (valeur reçue : ${value})`);
                }
            });
        }
        
        if (!data.matchId && !data.competitionId) {
            errors.push('Un match ou une compétition doit être associé au pari');
        }
        
        return errors;
    }

    /**
     * ✅ NOUVEAU : Vérifier si un match autorise la création d'un bet
     */
    canCreateBetForMatch(match: Match): { allowed: boolean; reason?: string } {
        if (match.etat !== MatchState.A_VENIR) {
            return {
                allowed: false,
                reason: `Les bets ne peuvent être créés que sur des matchs à venir. Ce match est "${match.etat}".`,
            };
        }
        return { allowed: true };
    }

    /**
     * Grouper les bets par catégorie
     */
    groupBetsByCategory(bets: BetDisplay[]): Record<CategoryName, BetDisplay[]> {
        const grouped: Partial<Record<CategoryName, BetDisplay[]>> = {};
        
        bets.forEach(bet => {
            if (!grouped[bet.category]) {
                grouped[bet.category] = [];
            }
            grouped[bet.category]?.push(bet);
        });
        
        return grouped as Record<CategoryName, BetDisplay[]>;
    }

    /**
     * Filtrer les bets par statut
     */
    filterBetsByStatus(bets: BetDisplay[], isActive: boolean): BetDisplay[] {
        return bets.filter(bet => bet.isActive === isActive);
    }

    /**
     * Trier les bets par date de création (plus récents d'abord)
     */
    sortBetsByDate(bets: BetDisplay[]): BetDisplay[] {
        return [...bets].sort((a, b) => {
            const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return dateB - dateA;
        });
    }

    /**
     * Rechercher des bets par texte
     */
    searchBetsByText(bets: BetDisplay[], query: string): BetDisplay[] {
        const searchTerm = query.toLowerCase();
        return bets.filter(bet => 
            bet.categoryLabel.toLowerCase().includes(searchTerm) ||
            bet.matchName?.toLowerCase().includes(searchTerm) ||
            bet.id.toLowerCase().includes(searchTerm)
        );
    }

    /**
     * Formater les cotes pour l'affichage
     */
    formatOddsForDisplay(odds: Record<string, number>): string {
        return Object.entries(odds)
            .map(([key, value]) => `${key}: ${value.toFixed(2)}`)
            .join(' | ');
    }
}

export default new BetService();