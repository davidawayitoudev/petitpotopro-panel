// api/services/playerService.ts
import { PlayerDisplay, Player, transformPlayerForDisplay } from '@/data/models/Player';
import { playerEndpoints } from '../endpoints/players';
import axios from 'axios';

class PlayerService {
  async getAllPlayers(): Promise<PlayerDisplay[]> {
    try {
      const response = await playerEndpoints.getAll();
      return response.data.map((player: Player) => transformPlayerForDisplay(player));
    } catch (error) {
      console.error('Erreur lors de la récupération des joueurs:', error);
      throw error;
    }
  }

  async getPlayerById(id: string): Promise<PlayerDisplay> {
    try {
      const response = await playerEndpoints.getById(id);
      return transformPlayerForDisplay(response.data);
    } catch (error) {
      console.error(`Erreur lors de la récupération du joueur ${id}:`, error);
      throw error;
    }
  }

  async createPlayer(formData: FormData): Promise<PlayerDisplay> {
    try {
      // Reconstruire le FormData en forçant les types numériques
      const sanitized = this.sanitizeFormData(formData);

      const response = await playerEndpoints.create(sanitized);
      return transformPlayerForDisplay(response.data);
    } catch (error) {
      console.error('Erreur lors de la création du joueur:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(
          Array.isArray(error.response.data.message)
            ? error.response.data.message.join(', ')
            : error.response.data.message || 'Erreur lors de la création'
        );
      }
      throw error;
    }
  }

  async updatePlayer(id: string, formData: FormData): Promise<PlayerDisplay> {
    try {
      // ✅ Fix 1 : injecter l'id dans le FormData
      formData.set('id', id);

      // ✅ Fix 2 : forcer les champs numériques en Number (pas string)
      const sanitized = this.sanitizeFormData(formData);

      const response = await playerEndpoints.update(sanitized);
      return transformPlayerForDisplay(response.data);
    } catch (error) {
      console.error('Erreur modification joueur:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(
          Array.isArray(error.response?.data?.message)
            ? error.response.data.message.join(', ')
            : error.response?.data?.message || 'Erreur lors de la modification'
        );
      }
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

  /**
   * Reconstruit un FormData en convertissant age/buts/passes en Number.
   * NestJS class-validator reçoit les champs multipart comme strings et
   * @Type(() => Number) est nécessaire côté backend — ou on envoie le bon type ici.
   * On utilise Blob pour "tromper" le FormData et forcer le type number JSON.
   */
  private sanitizeFormData(formData: FormData): FormData {
    const numericFields = ['age', 'buts', 'passes'];
    const out = new FormData();

    for (const [key, value] of formData.entries()) {
      if (numericFields.includes(key)) {
        // Envoyer comme nombre pur (pas string)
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
        (max, p) => (p.buts || 0) > (max?.buts || 0) ? p : max,
        players[0]
      ),
      topAssister: players.reduce(
        (max, p) => (p.passes || 0) > (max?.passes || 0) ? p : max,
        players[0]
      ),
    };
  }
}

export default new PlayerService();