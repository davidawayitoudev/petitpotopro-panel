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
    const formData = new FormData();
    formData.append('name', data.name);
    if (data.editionName) formData.append('editionName', data.editionName);
    if (data.edition) formData.append('edition', data.edition.toString());
    if (data.annee) formData.append('annee', data.annee.toISOString());
    if (data.logo) formData.append('logo', data.logo);

    const response = await api.post(this.baseUrl, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async updateTournoi(data: UpdateTournoiDTO): Promise<Tournoi> {
    const formData = new FormData();
    formData.append('id', data.id);
    if (data.name) formData.append('name', data.name);
    if (data.editionName) formData.append('editionName', data.editionName);
    if (data.edition) formData.append('edition', data.edition.toString());
    if (data.annee) formData.append('annee', data.annee.toISOString());
    if (data.logo) formData.append('logo', data.logo);

    const response = await api.patch(this.baseUrl, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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
        : tournoi.name,
      anneeDisplay: tournoi.annee 
        ? new Date(tournoi.annee).getFullYear().toString()
        : new Date().getFullYear().toString(),
      logoUrl: tournoi.logo ? `${process.env.NEXT_PUBLIC_API_URL}${tournoi.logo}` : undefined,
    };
  }
}

export default new TournoiService();