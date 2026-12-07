// api/services/tournoiBetService.ts
import { 
  TournoiBet, 
  TournoiBetDisplay, 
  BET_CATEGORY_LABELS, 
  BET_CATEGORY_ICONS,
  TournoiBetCategory
} from '@/data/models/TournoiBet';
import playerService from './playerService';
import teamService from './teamService';
import { betEndpoints } from '../endpoints/bets';
import { registerSessionCleanup } from '@/session/storeResetRegistry';
import { getSessionGeneration, isCurrentSession } from '@/session/session';

// Type pour le payload de création
interface CreateTournoiBetPayload {
  category: TournoiBetCategory;
  competitionId: string;
  odds: Record<string, number>;
}

// Type pour le payload de mise à jour
interface UpdateTournoiBetPayload {
  id: string;
  category?: TournoiBetCategory;
  competitionId?: string;
  odds?: Record<string, number>;
}

class TournoiBetService {
  private playersCache: Map<string, { nom: string; prenom?: string }> = new Map();
  private teamsCache: Map<string, { name: string; logo?: string }> = new Map();
  private cacheInitialized = false;

  // Récupérer tous les bets de tournoi (ceux qui ont une compétition)
  async getAllTournoiBets(): Promise<TournoiBet[]> {
    try {
      const response = await betEndpoints.getAll();
      const allBets = response.data;
      return allBets.filter((bet: any) => bet.competition !== null);
    } catch (error) {
      console.error('Erreur lors du chargement des bets de tournoi:', error);
      throw error;
    }
  }

  // Charger tous les joueurs pour le cache
  private async loadPlayersToCache() {
    const requestGeneration = getSessionGeneration();
    try {
      const players = await playerService.getAllPlayers();
      if (!isCurrentSession(requestGeneration)) return;
      players.forEach(player => {
        const firstName = player.firstname ?? player.name?.split(' ')[0] ?? '';
        const lastName = player.lastname ?? player.name?.split(' ').slice(1).join(' ') ?? '';
        this.playersCache.set(player.id, {
          nom: lastName || player.name || '',
          prenom: firstName || ''
        });
      });
    } catch (error) {
      console.error('Erreur chargement joueurs:', error);
    }
  }

  // Charger toutes les équipes pour le cache
  private async loadTeamsToCache() {
    const requestGeneration = getSessionGeneration();
    try {
      const teams = await teamService.getAllTeams();
      if (!isCurrentSession(requestGeneration)) return;
      teams.forEach(team => {
        this.teamsCache.set(team.id, {
          name: team.name,
          logo: team.logo
        });
      });
    } catch (error) {
      console.error('Erreur chargement équipes:', error);
    }
  }

  // Obtenir le nom d'un joueur par son ID
  getPlayerName(playerId: string): string {
    const player = this.playersCache.get(playerId);
    if (player) {
      return player.prenom 
        ? `${player.prenom} ${player.nom}`
        : player.nom;
    }
    return playerId; // Fallback à l'ID si non trouvé
  }

  // Obtenir le nom d'une équipe par son ID
  getTeamName(teamId: string): string {
    const team = this.teamsCache.get(teamId);
    return team?.name || teamId; // Fallback à l'ID si non trouvé
  }

  // Récupérer les bets par compétition
  async getBetsByCompetition(competitionId: string): Promise<TournoiBet[]> {
    try {
      const response = await betEndpoints.getByCompetition(competitionId);
      return response.data;
    } catch (error) {
      console.error('Erreur lors du chargement des bets par compétition:', error);
      throw error;
    }
  }

  // Créer un bet pour tournoi
  async createTournoiBet(data: CreateTournoiBetPayload) {
    try {
      const payload = {
        category: data.category,
        competitionId: data.competitionId,
        odds: { odds: data.odds }
      };
      const response = await betEndpoints.create(payload);
      
      // Recharger les caches après création
      await this.refreshCaches();
      
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la création du bet:', error);
      throw error;
    }
  }

  // Mettre à jour un bet
  async updateTournoiBet(id: string, data: Omit<UpdateTournoiBetPayload, 'id'>) {
    try {
      const payload: any = {
        id,
        ...data,
      };
      
      if (data.odds) {
        payload.odds = { odds: data.odds };
      }

      const response = await betEndpoints.update(payload);
      
      // Recharger les caches après mise à jour
      await this.refreshCaches();
      
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du bet:', error);
      throw error;
    }
  }

  // Supprimer un bet
  async deleteTournoiBet(id: string): Promise<boolean> {
    try {
      const response = await betEndpoints.delete(id);
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la suppression du bet:', error);
      throw error;
    }
  }

  // Rafraîchir les caches
  async refreshCaches() {
    const requestGeneration = getSessionGeneration();
    await Promise.all([
      this.loadPlayersToCache(),
      this.loadTeamsToCache()
    ]);
    if (isCurrentSession(requestGeneration)) this.cacheInitialized = true;
  }

  clearCaches(): void {
    this.playersCache.clear();
    this.teamsCache.clear();
    this.cacheInitialized = false;
  }

  // Initialiser les caches
  async initializeCaches() {
    if (!this.cacheInitialized) {
      await this.refreshCaches();
    }
  }

  // Formater pour l'affichage avec noms
  async formatForDisplay(bet: TournoiBet): Promise<TournoiBetDisplay> {
    // S'assurer que les caches sont chargés
    await this.initializeCaches();

    const oddsWithNames: Record<string, { value: number; name: string; type: 'player' | 'team' }> = {};
    
    // Déterminer le type d'entité selon la catégorie
    const isPlayerCategory = bet.category === 'COMPETITION_TOP_SCORER' || bet.category === 'COMPETITION_TOP_ASSIST';
    const isTeamCategory = bet.category === 'COMPETITION_WINNER';

    for (const [key, value] of Object.entries(bet.odds)) {
      let name = key;
      
      if (isPlayerCategory) {
        name = this.getPlayerName(key);
        oddsWithNames[key] = {
          value,
          name,
          type: 'player'
        };
      } else if (isTeamCategory) {
        name = this.getTeamName(key);
        oddsWithNames[key] = {
          value,
          name,
          type: 'team'
        };
      }
    }

    return {
      ...bet,
      categoryLabel: BET_CATEGORY_LABELS[bet.category] || bet.category,
      competitionDisplay: bet.competition 
        ? `${bet.competition.name} ${bet.competition.editionName ? `- ${bet.competition.editionName}` : ''}`
        : 'Compétition inconnue',
      oddsCount: Object.keys(bet.odds).length,
      oddsDisplay: Object.entries(bet.odds)
        .map(([key, value]) => {
          const name = isPlayerCategory 
            ? this.getPlayerName(key) 
            : isTeamCategory 
              ? this.getTeamName(key) 
              : key;
          return `${name}: ${value}`;
        })
        .join(' • '),
      categoryIcon: BET_CATEGORY_ICONS[bet.category],
      oddsWithNames,
    };
  }

  // Formater plusieurs bets
  async formatManyForDisplay(bets: TournoiBet[]): Promise<TournoiBetDisplay[]> {
    await this.initializeCaches();
    return Promise.all(bets.map(bet => this.formatForDisplay(bet)));
  }
}

const tournoiBetService = new TournoiBetService();

registerSessionCleanup(() => tournoiBetService.clearCaches());

export default tournoiBetService;