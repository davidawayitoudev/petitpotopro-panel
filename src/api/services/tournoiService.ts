// api/services/tournoiService.ts
import axios from 'axios';
import { Tournoi, CreateTournoiDTO, UpdateTournoiDTO, TournoiDisplay, TournamentMember, CreateTournamentMemberDTO, UpdateTournamentMemberDTO } from '@/data/models/Tournoi';
import { tournoiEndpoints } from '../endpoints/tournoi';
import { organizationEndpoints } from '../endpoints/organizations';

class TournoiService {
  private readonly baseUrl = '/tournois';

  private extractItems(data: unknown): Tournoi[] {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (typeof data !== 'object') return [];
    const response = data as Record<string, unknown>;
    if (Array.isArray(response.data)) return response.data as Tournoi[];
    if (Array.isArray(response.items)) return response.items as Tournoi[];
    return [];
  }

  async getAllTournois(): Promise<TournoiDisplay[]> {
    const response = await tournoiEndpoints.getAll();
    const items = this.extractItems(response.data);
    return items.map((t: Tournoi) => this.formatForDisplay(t));
  }

  /** Tournois accessibles par le compte connecté */
  async getMyTournois(): Promise<TournoiDisplay[]> {
    const response = await tournoiEndpoints.getMyTournois();
    const items = this.extractItems(response.data);
    return items.map((t: Tournoi) => this.formatForDisplay(t));
  }

  async getTournoiById(id: string): Promise<TournoiDisplay> {
    const response = await tournoiEndpoints.getById(id);
    const t = response.data?.data || response.data;
    return this.formatForDisplay(t);
  }

  async searchTournois(query: string): Promise<TournoiDisplay[]> {
    const response = await tournoiEndpoints.search(query);
    const data = response.data.data || response.data;
    return Array.isArray(data) ? data.map((t: Tournoi) => this.formatForDisplay(t)) : [];
  }

  async createTournoi(data: CreateTournoiDTO): Promise<Tournoi> {
    const payload: CreateTournoiDTO = { name: data.name };
    if (data.editionName) payload.editionName = data.editionName;
    if (data.edition) payload.edition = data.edition;
    if (data.annee) payload.annee = data.annee;

    const response = data.organizationId
      ? await organizationEndpoints.createTournoi(data.organizationId, payload)
      : await tournoiEndpoints.create(payload);
    return response.data.data || response.data;
  }

  async updateTournoi(data: UpdateTournoiDTO): Promise<Tournoi> {
    const payload: UpdateTournoiDTO = { id: data.id };
    if (data.name) payload.name = data.name;
    if (data.editionName) payload.editionName = data.editionName;
    if (data.edition) payload.edition = data.edition;
    if (data.annee) payload.annee = data.annee;
    if (data.status) payload.status = data.status;

    const response = await tournoiEndpoints.update(payload);
    return response.data.data || response.data;
  }

  async deleteTournoi(id: string): Promise<boolean> {
    const response = await tournoiEndpoints.delete(id);
    return response.data;
  }

  // ── Membres ────────────────────────────────

  async getTournamentMembers(tournoiId: string): Promise<TournamentMember[]> {
    try {
      const response = await tournoiEndpoints.getMembers(tournoiId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(axios.isAxiosError(error) ? error.response?.data?.message || 'Erreur lors du chargement des membres' : 'Erreur lors du chargement des membres');
    }
  }

  async addTournamentMember(tournoiId: string, data: CreateTournamentMemberDTO): Promise<TournamentMember> {
    try {
      const response = await tournoiEndpoints.addMember(tournoiId, data);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(axios.isAxiosError(error) ? error.response?.data?.message || 'Erreur lors de l\'ajout du membre' : 'Erreur lors de l\'ajout du membre');
    }
  }

  async updateTournamentMember(tournoiId: string, memberId: string, data: UpdateTournamentMemberDTO): Promise<TournamentMember> {
    try {
      const response = await tournoiEndpoints.updateMember(tournoiId, memberId, data);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(axios.isAxiosError(error) ? error.response?.data?.message || 'Erreur lors de la mise à jour du membre' : 'Erreur lors de la mise à jour du membre');
    }
  }

  async removeTournamentMember(tournoiId: string, memberId: string): Promise<void> {
    try {
      await tournoiEndpoints.removeMember(tournoiId, memberId);
    } catch (error: unknown) {
      throw new Error(axios.isAxiosError(error) ? error.response?.data?.message || 'Erreur lors de la suppression du membre' : 'Erreur lors de la suppression du membre');
    }
  }

  // ── Affichage ─────────────────────────────

  formatForDisplay(tournoi: Tournoi): TournoiDisplay {
    return {
      ...tournoi,
      editionDisplay: tournoi.editionName
        ? `${tournoi.name} - ${tournoi.editionName}`
        : `${tournoi.name} Édition ${tournoi.edition || 1}`,
    };
  }
}

export default new TournoiService();