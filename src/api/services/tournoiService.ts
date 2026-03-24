// api/services/tournoiService.ts
import { Tournoi, CreateTournoiDTO, UpdateTournoiDTO, TournoiDisplay } from '@/data/models/Tournoi';
import api from '@/lib/api';

class TournoiService {
  private readonly baseUrl = '/tournois';

  async getAllTournois(): Promise<Tournoi[]> {
    const response = await api.get(this.baseUrl);
    return response.data;
  }

  async getTournoiById(id: string): Promise<Tournoi> {
    const response = await api.get(`${this.baseUrl}/${id}`);
    return response.data;
  }

  async createTournoi(data: CreateTournoiDTO): Promise<Tournoi> {
    const payload: any = {
      name: data.name,
    };
    
    if (data.editionName) payload.editionName = data.editionName;
    if (data.edition) payload.edition = data.edition;

    const response = await api.post(this.baseUrl, payload);
    return response.data;
  }

  async updateTournoi(data: UpdateTournoiDTO): Promise<Tournoi> {
    const payload: any = {};
    
    if (data.name) payload.name = data.name;
    if (data.id) payload.id = data.id;
    if (data.editionName) payload.editionName = data.editionName;
    if (data.edition) payload.edition = data.edition;

    const response = await api.patch(`${this.baseUrl}`, payload);
    return response.data;
  }

  async deleteTournoi(id: string): Promise<boolean> {
    const response = await api.delete(`${this.baseUrl}/${id}`);
    return response.data;
  }

  // Helper pour formater l'affichage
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