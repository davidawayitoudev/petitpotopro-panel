// api/services/pouleService.ts
import { Poule, PouleDisplay, transformPouleForDisplay, CreatePouleDTO, UpdatePouleDTO, ClassementEntry } from '@/data/models/Poule';
import axios from 'axios';
import { pouleEndpoints } from '../endpoints/poule';

class PouleService {
  // Récupérer toutes les poules (optionnellement filtrées par tournoi)
  async getAllPoules(tournoiId?: string): Promise<PouleDisplay[]> {
    try {
      const response = await pouleEndpoints.getAll(tournoiId ? { tournoiId } : undefined);
      const poules = response.data.data || response.data;
      return Array.isArray(poules) ? poules.map((poule: Poule) => transformPouleForDisplay(poule)) : [];
    } catch (error) {
      console.error('Erreur chargement poules:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des poules');
      }
      throw error;
    }
  }

  async createOrganizationTournamentPoule(
    organizationId: string,
    tournoiId: string,
    data: CreatePouleDTO,
  ): Promise<Poule> {
    if (data.equipes.length !== 4) {
      throw new Error('Une poule doit contenir exactement 4 équipes');
    }
    try {
      const response = await pouleEndpoints.createOrganizationTournamentPoule(
        organizationId,
        tournoiId,
        { name: data.name, equipes: data.equipes },
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur création poule de l’organisation:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la création de la poule');
      }
      throw error;
    }
  }

  async updateOrganizationTournamentPoule(
    organizationId: string,
    tournoiId: string,
    data: UpdatePouleDTO,
  ): Promise<Poule> {
    if (data.equipes && data.equipes.length !== 4) {
      throw new Error('Une poule doit contenir exactement 4 équipes');
    }
    try {
      const response = await pouleEndpoints.updateOrganizationTournamentPoule(
        organizationId,
        tournoiId,
        data.id,
        data,
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification poule de l’organisation:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification de la poule');
      }
      throw error;
    }
  }

  async deleteOrganizationTournamentPoule(
    organizationId: string,
    tournoiId: string,
    pouleId: string,
  ): Promise<void> {
    try {
      await pouleEndpoints.deleteOrganizationTournamentPoule(organizationId, tournoiId, pouleId);
    } catch (error) {
      console.error('Erreur suppression poule de l’organisation:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression de la poule');
      }
      throw error;
    }
  }

  // Créer une poule avec FormData
  async createPoule(data: CreatePouleDTO): Promise<Poule> {
    try {
      // Validation : une poule doit avoir exactement 4 équipes
      if (data.equipes.length !== 4) {
        throw new Error('Une poule doit contenir exactement 4 équipes');
      }

      const formData = new FormData();
      
      // Ajouter les champs au FormData
      formData.append('name', data.name);
      
      // Ajouter chaque équipe individuellement
      data.equipes.forEach((equipeId, index) => {
        formData.append(`equipes[${index}]`, equipeId);
      });

      // Afficher le contenu du FormData pour déboguer
      console.log('FormData contents for create:');
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await pouleEndpoints.create(formData);
      console.log('Create response:', response.data);
      
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur création poule:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la création');
      }
      throw error;
    }
  }

  // Mettre à jour une poule avec FormData
  async updatePoule(data: UpdatePouleDTO): Promise<Poule> {
    try {
      // Validation optionnelle pour les équipes
      if (data.equipes && data.equipes.length !== 4) {
        throw new Error('Une poule doit contenir exactement 4 équipes');
      }

      const formData = new FormData();
      
      // Ajouter l'ID obligatoirement
      formData.append('id', data.id);
      
      // Ajouter le nom si présent
      if (data.name) {
        formData.append('name', data.name);
      }
      
      // Ajouter les équipes si présentes
      if (data.equipes) {
        data.equipes.forEach((equipeId, index) => {
          formData.append(`equipes[${index}]`, equipeId);
        });
      }

      console.log('FormData contents for update:');
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await pouleEndpoints.update(formData);
      console.log('Update response:', response.data);
      
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification poule:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
      }
      throw error;
    }
  }

  // Supprimer une poule (soft delete)
  async deletePoule(id: string): Promise<void> {
    try {
      console.log('Deleting poule:', id);
      const response = await pouleEndpoints.delete(id);
      console.log('Delete response:', response.data);
    } catch (error) {
      console.error('Erreur suppression poule:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
      }
      throw error;
    }
  }

  // Récupérer une poule par ID
  async getPouleById(id: string): Promise<PouleDisplay> {
    try {
      const response = await pouleEndpoints.getById(id);
      const poule = response.data.data || response.data;
      return transformPouleForDisplay(poule);
    } catch (error) {
      console.error('Erreur chargement poule:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement de la poule');
      }
      throw error;
    }
  }

  // Récupérer le classement d'une poule
//   async getPouleClassement(id: string): Promise<ClassementEntry[]> {
//     try {
//       const response = await pouleEndpoints.getClassement(id);
//       return response.data.data || response.data;
//     } catch (error) {
//       console.error('Erreur chargement classement:', error);
//       throw error;
//     }
//   }

  // Rechercher des poules
  async searchPoules(query: string): Promise<PouleDisplay[]> {
    try {
      const response = await pouleEndpoints.search(query);
      const poules = response.data.data || response.data;
      return poules.map((poule: Poule) => transformPouleForDisplay(poule));
    } catch (error) {
      console.error('Erreur recherche poules:', error);
      throw error;
    }
  }

  // Calculer les statistiques globales des poules
  calculateGlobalStats(poules: PouleDisplay[]) {
    const totalPoules = poules.length;
    const totalEquipes = poules.reduce((sum, poule) => sum + poule.equipesCount, 0);
    const totalMatches = poules.reduce((sum, poule) => sum + poule.matchesCount, 0);
    
    // Poule avec le plus d'équipes
    const biggestPoule = poules.reduce((biggest, current) => 
      !biggest || current.equipesCount > biggest.equipesCount ? current : biggest
    , null as PouleDisplay | null);

    // Poule avec le plus de matches
    const mostActivePoule = poules.reduce((most, current) => 
      !most || current.matchesCount > most.matchesCount ? current : most
    , null as PouleDisplay | null);

    // Répartition du nombre d'équipes par poule
    const equipeDistribution = poules.reduce((acc: Record<number, number>, poule) => {
      acc[poule.equipesCount] = (acc[poule.equipesCount] || 0) + 1;
      return acc;
    }, {});

    return {
      totalPoules,
      totalEquipes,
      totalMatches,
      averageEquipesPerPoule: totalPoules > 0 ? (totalEquipes / totalPoules).toFixed(2) : "0",
      averageMatchesPerPoule: totalPoules > 0 ? (totalMatches / totalPoules).toFixed(2) : "0",
      biggestPoule,
      mostActivePoule,
      equipeDistribution,
    };
  }

  // Valider les données avant envoi
  validatePouleData(data: Partial<CreatePouleDTO>): string[] {
    const errors: string[] = [];
    
    if (!data.name || data.name.trim() === '') {
      errors.push('Le nom de la poule est requis');
    }
    
    if (!data.equipes || data.equipes.length === 0) {
      errors.push('Au moins une équipe est requise');
    } else if (data.equipes.length !== 4) {
      errors.push('Une poule doit contenir exactement 4 équipes');
    }
    
    // Vérifier les doublons d'équipes
    if (data.equipes && data.equipes.length > 0) {
      const uniqueEquipes = new Set(data.equipes);
      if (uniqueEquipes.size !== data.equipes.length) {
        errors.push('Une équipe ne peut apparaître qu\'une seule fois dans la poule');
      }
    }
    
    return errors;
  }

  // Générer automatiquement les matchs pour une poule
  generateMatches(equipeIds: string[]): Array<{ equipeDomicile: string; equipeExterieur: string }> {
    const matches = [];
    
    // Générer tous les matchs aller-retour entre les équipes
    for (let i = 0; i < equipeIds.length; i++) {
      for (let j = i + 1; j < equipeIds.length; j++) {
        // Match aller
        matches.push({
          equipeDomicile: equipeIds[i],
          equipeExterieur: equipeIds[j],
        });
        // Match retour
        matches.push({
          equipeDomicile: equipeIds[j],
          equipeExterieur: equipeIds[i],
        });
      }
    }
    
    return matches;
  }

  // Convertir un objet en FormData (méthode utilitaire)
  objectToFormData(data: Record<string, any>): FormData {
    const formData = new FormData();
    
    Object.keys(data).forEach(key => {
      const value = data[key];
      
      if (Array.isArray(value)) {
        // Pour les tableaux (comme equipes)
        value.forEach((item, index) => {
          formData.append(`${key}[${index}]`, item);
        });
      } else if (value !== undefined && value !== null) {
        // Pour les valeurs simples
        formData.append(key, value);
      }
    });
    
    return formData;
  }
}

export default new PouleService();