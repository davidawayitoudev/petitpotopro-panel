// api/services/infoService.ts
import { InfoDisplay, Info, transformInfoForDisplay } from '@/data/models/Info';
import axios from 'axios';
import { infoEndpoints } from '../endpoints/infos';

class InfoService {
  async getAllInfos(tournoiId?: string): Promise<InfoDisplay[]> {
    try {
      const response = await infoEndpoints.getAll(tournoiId ? { tournoiId } : undefined);
      const infos: Info[] = response.data.data || response.data;
      return Array.isArray(infos) ? infos.map((info) => transformInfoForDisplay(info)) : [];
    } catch (error) {
      console.error('Erreur récupération infos:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des informations');
      }
      throw error;
    }
  }

  async getInfoById(id: string): Promise<InfoDisplay> {
    try {
      const response = await infoEndpoints.getById(id);
      const info: Info = response.data.data || response.data;
      return transformInfoForDisplay(info);
    } catch (error) {
      console.error(`Erreur récupération info ${id}:`, error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement de l\'information');
      }
      throw error;
    }
  }

  async createInfo(formData: FormData, tournoiId: string): Promise<InfoDisplay> {
    try {
      const response = await infoEndpoints.create(formData, tournoiId);
      const info: Info = response.data.data || response.data;
      return transformInfoForDisplay(info);
    } catch (error) {
      console.error('Erreur création info:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(
          Array.isArray(error.response?.data?.message)
            ? error.response.data.message.join(', ')
            : error.response?.data?.message || 'Erreur lors de la création'
        );
      }
      throw error;
    }
  }

  async updateInfo(id: string, formData: FormData): Promise<InfoDisplay> {
    try {
      if (!formData.has('id')) {
        formData.append('id', id);
      }
      const response = await infoEndpoints.update(formData, id);
      const info: Info = response.data.data || response.data;
      return transformInfoForDisplay(info);
    } catch (error) {
      console.error('Erreur modification info:', error);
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

  async deleteInfo(id: string): Promise<void> {
    try {
      await infoEndpoints.delete(id);
    } catch (error) {
      console.error(`Erreur suppression info ${id}:`, error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
      }
      throw error;
    }
  }
}

export default new InfoService();