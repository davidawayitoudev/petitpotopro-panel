// api/services/playerService.ts — enrichi avec tournoiId
import { PlayerDisplay, Player, transformPlayerForDisplay } from '@/data/models/Player';
import { playerEndpoints } from '../endpoints/players';
import axios from 'axios';
import { fetchAllPaginatedItems, PaginationQuery } from '@/data/models/Pagination';

interface TournamentPlayerRegistration {
  id?: string;
  buts?: number;
  passes?: number;
  player?: Partial<Player>;
  team?: {
    id?: string;
    name?: string;
    logo?: string;
  } | null;
}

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
        const registration = item as TournamentPlayerRegistration;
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

  async getPlayerHistory(id: string): Promise<TournamentPlayerRegistration[]> {
    try {
      const response = await playerEndpoints.getHistory(id);
      return this.extractItems<TournamentPlayerRegistration>(response.data);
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
    return {
      totalPlayers: players.length,
      totalGoals: players.reduce((sum, p) => sum + (p.buts || 0), 0),
      totalAssists: players.reduce((sum, p) => sum + (p.passes || 0), 0),
      topScorer: players.reduce(
        (max, p) => ((p.buts || 0) > (max?.buts || 0) ? p : max),
        players[0],
      ),
      topAssister: players.reduce(
        (max, p) => ((p.passes || 0) > (max?.passes || 0) ? p : max),
        players[0],
      ),
    };
  }
}

export default new PlayerService();