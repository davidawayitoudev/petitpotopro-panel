// api/services/playerService.ts — enrichi avec tournoiId
import {
  CreateTournamentPlayerInput,
  getPlayerCareerStats,
  PlayerDisplay,
  Player,
  PlayerTeamRegistration,
  transformPlayerForDisplay,
} from '@/data/models/Player';
import { playerEndpoints } from '../endpoints/players';
import axios from 'axios';
import { fetchAllPaginatedItems, PaginationQuery } from '@/data/models/Pagination';

const asObject = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' ? value as Record<string, unknown> : null;

class PlayerService {
  private extractItems<T>(data: unknown): T[] {
    if (!data) return [];
    if (Array.isArray(data)) return data as T[];
    const response = asObject(data);
    if (response && Array.isArray(response.data)) return response.data as T[];
    if (response && Array.isArray(response.items)) return response.items as T[];
    return [];
  }

  async getAllPlayers(tournoiId?: string): Promise<PlayerDisplay[]> {
    try {
      return await fetchAllPaginatedItems(
        async (query: PaginationQuery) => (await playerEndpoints.getAll(query)).data,
        transformPlayerForDisplay,
        tournoiId ? { tournoiId } : {},
      );
    } catch (error) {
      console.error('Erreur lors de la récupération des joueurs:', error);
      throw error;
    }
  }

  async getPlayersByTournoi(tournoiId: string): Promise<PlayerDisplay[]> {
    try {
      const response = await playerEndpoints.getByTournoi(tournoiId);
      const data = this.extractItems<unknown>(response.data);
      return data.map((item) => {
        const registration = item as PlayerTeamRegistration;
        const nestedPlayer = asObject(registration.player);
        if (!nestedPlayer) {
          return transformPlayerForDisplay(item as Player);
        }

        const player: Player = {
          id: String(nestedPlayer.id ?? registration.id ?? ''),
          name: String(nestedPlayer.name ?? ''),
          firstname: typeof nestedPlayer.firstName === 'string' ? nestedPlayer.firstName : undefined,
          lastname: typeof nestedPlayer.lastName === 'string' ? nestedPlayer.lastName : undefined,
          licenceNo: typeof nestedPlayer.licenceNo === 'string' ? nestedPlayer.licenceNo : undefined,
          age: Number(nestedPlayer.age ?? 0),
          phone: String(nestedPlayer.phone ?? ''),
          avatar: typeof nestedPlayer.avatar === 'string' ? nestedPlayer.avatar : undefined,
          photoUrl: typeof nestedPlayer.photoUrl === 'string' ? nestedPlayer.photoUrl : undefined,
          buts: Number(registration.buts ?? nestedPlayer.buts ?? 0),
          passes: Number(registration.passes ?? nestedPlayer.passes ?? 0),
          team: registration.team
            ? {
                id: String(registration.team.id ?? ''),
                name: String(registration.team.name ?? ''),
                logo: typeof registration.team.logo === 'string' ? registration.team.logo : undefined,
              }
            : null,
          createdAt: String(nestedPlayer.createdAt ?? ''),
          updatedAt: String(nestedPlayer.updatedAt ?? ''),
          deletedAt: typeof nestedPlayer.deletedAt === 'string' ? nestedPlayer.deletedAt : null,
        };
        return transformPlayerForDisplay(player);
      });
    } catch (error) {
      console.error('Erreur chargement joueurs du tournoi:', error);
      throw error;
    }
  }

  async getPlayerById(id: string): Promise<PlayerDisplay> {
    try {
      const response = await playerEndpoints.getById(id);
      const data = response.data.data || response.data;
      return transformPlayerForDisplay(data);
    } catch (error) {
      console.error(`Erreur lors de la récupération du joueur ${id}:`, error);
      throw error;
    }
  }

  async getPlayerHistory(id: string): Promise<PlayerTeamRegistration[]> {
    try {
      const response = await playerEndpoints.getHistory(id);
      return this.extractItems<PlayerTeamRegistration>(response.data);
    } catch (error) {
      console.error(`Erreur historique joueur ${id}:`, error);
      throw error;
    }
  }

  async createPlayer(formData: FormData): Promise<PlayerDisplay> {
    try {
      const sanitized = this.sanitizeFormData(formData);
      const response = await playerEndpoints.create(sanitized);
      const data = response.data.data || response.data;
      return transformPlayerForDisplay(data);
    } catch (error) {
      console.error('Erreur lors de la création du joueur:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          Array.isArray(error.response.data.message)
            ? error.response.data.message.join(', ')
            : error.response.data.message || 'Erreur lors de la création',
        );
      }
      throw error;
    }
  }

  async createOrganizationTournamentTeamPlayer(
    organizationId: string,
    tournoiId: string,
    teamId: string,
    player: CreateTournamentPlayerInput,
    image?: File,
  ): Promise<PlayerDisplay> {
    try {
      let requestData: CreateTournamentPlayerInput | FormData = player;
      if (image) {
        const formData = new FormData();
        formData.append('name', player.name);
        if (player.age !== undefined) formData.append('age', String(player.age));
        if (player.phone) formData.append('phone', player.phone);
        if (player.numeroMaillot !== undefined) {
          formData.append('numeroMaillot', String(player.numeroMaillot));
        }
        if (player.poste) formData.append('poste', player.poste);
        if (player.statut) formData.append('statut', player.statut);
        formData.append('image', image);
        requestData = formData;
      }
      const response = await playerEndpoints.createForOrganizationTournamentTeam(
        organizationId,
        tournoiId,
        teamId,
        requestData,
      );
      return transformPlayerForDisplay(response.data.data || response.data);
    } catch (error) {
      console.error('Erreur lors de l’ajout du joueur à l’équipe:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          Array.isArray(error.response.data.message)
            ? error.response.data.message.join(', ')
            : error.response.data.message || 'Erreur lors de l’ajout du joueur',
        );
      }
      throw error;
    }
  }

  async updateOrganizationTournamentTeamPlayer(
    organizationId: string,
    tournoiId: string,
    teamId: string,
    playerId: string,
    data: Record<string, unknown>,
  ): Promise<PlayerDisplay> {
    try {
      const response = await playerEndpoints.updateOrganizationTournamentTeamPlayer(
        organizationId,
        tournoiId,
        teamId,
        playerId,
        data,
      );
      return transformPlayerForDisplay(response.data.data || response.data);
    } catch (error) {
      console.error('Erreur modification du joueur dans l’effectif:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification du joueur');
      }
      throw error;
    }
  }

  async deleteOrganizationTournamentTeamPlayer(
    organizationId: string,
    tournoiId: string,
    teamId: string,
    playerId: string,
  ): Promise<void> {
    try {
      await playerEndpoints.deleteOrganizationTournamentTeamPlayer(
        organizationId,
        tournoiId,
        teamId,
        playerId,
      );
    } catch (error) {
      console.error('Erreur retrait du joueur de l’effectif:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du retrait du joueur');
      }
      throw error;
    }
  }

  async updatePlayer(id: string, formData: FormData): Promise<PlayerDisplay> {
    try {
      formData.set('id', id);
      const sanitized = this.sanitizeFormData(formData);
      const response = await playerEndpoints.update(sanitized);
      const data = response.data.data || response.data;
      return transformPlayerForDisplay(data);
    } catch (error) {
      console.error('Erreur modification joueur:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(
          Array.isArray(error.response?.data?.message)
            ? error.response!.data.message.join(', ')
            : error.response?.data?.message || 'Erreur lors de la modification',
        );
      }
      throw error;
    }
  }

  /**
   * Supprimer l'inscription d'un joueur (sans supprimer son compte).
   * Utiliser deletePlayer uniquement si l'on veut supprimer le joueur entier.
   */
  async deleteInscription(inscriptionId: string): Promise<void> {
    try {
      await playerEndpoints.deleteInscription(inscriptionId);
    } catch (error) {
      console.error(`Erreur suppression inscription ${inscriptionId}:`, error);
      throw error;
    }
  }

  async deletePlayer(id: string): Promise<void> {
    try {
      await playerEndpoints.delete(id);
    } catch (error) {
      console.error(`Erreur lors de la suppression du joueur ${id}:`, error);
      throw error;
    }
  }

  /** Reconstruit un FormData en convertissant age/buts/passes en Number. */
  private sanitizeFormData(formData: FormData): FormData {
    const numericFields = ['age', 'buts', 'passes'];
    const out = new FormData();
    for (const [key, value] of formData.entries()) {
      if (numericFields.includes(key)) {
        const num = parseInt(value as string, 10);
        out.append(key, isNaN(num) ? '0' : String(num));
      } else {
        out.append(key, value);
      }
    }
    return out;
  }

  calculateGlobalStats(players: PlayerDisplay[]) {
    const careerStats = players.map((player) => ({
      player,
      ...getPlayerCareerStats(player),
    }));
    const topScorer = careerStats.reduce<(typeof careerStats)[number] | undefined>(
      (max, stats) => (!max || stats.buts > max.buts ? stats : max),
      undefined,
    );
    const topAssister = careerStats.reduce<(typeof careerStats)[number] | undefined>(
      (max, stats) => (!max || stats.passes > max.passes ? stats : max),
      undefined,
    );

    return {
      totalPlayers: players.length,
      totalGoals: careerStats.reduce((sum, stats) => sum + stats.buts, 0),
      totalAssists: careerStats.reduce((sum, stats) => sum + stats.passes, 0),
      topScorer: topScorer?.player ?? null,
      topAssister: topAssister?.player ?? null,
    };
  }
}

export default new PlayerService();