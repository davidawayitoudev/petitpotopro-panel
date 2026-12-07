// api/services/refereeService.ts
import axios from 'axios';
import { refereeEndpoints } from '../endpoints/referee';
import { CreateRefereeDTO, RefereeDisplay, Referee, transformRefereeForDisplay } from '@/data/models/referee';

class RefereeService {
  // Récupérer tous les arbitres (optionnellement filtrés par tournoi)
  async getAllReferees(tournoiId?: string): Promise<RefereeDisplay[]> {
    try {
      const response = await refereeEndpoints.getAll(tournoiId ? { tournoiId } : undefined);
      const referees = response.data.data || response.data;
      return Array.isArray(referees)
        ? referees.map((referee: Referee) => transformRefereeForDisplay(referee))
        : [];
    } catch (error) {
      console.error('Erreur chargement arbitres:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des arbitres');
      }
      throw error;
    }
  }

  // Créer un arbitre
  async createReferee(formData: FormData): Promise<Referee> {
    try {
      // Afficher le contenu du FormData pour déboguer
      console.log('FormData contents:');
      for (const pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await refereeEndpoints.create(formData);
      console.log('Create response:', response.data);
      
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur création arbitre:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la création');
      }
      throw error;
    }
  }

  async createOrganizationTournamentReferee(
    organizationId: string,
    tournoiId: string,
    referee: Pick<CreateRefereeDTO, 'name' | 'phone' | 'role'>,
    avatar?: File,
  ): Promise<Referee> {
    try {
      const payload = { name: referee.name, phone: referee.phone, role: referee.role ?? 'principal' };
      let requestData: typeof payload | FormData = payload;
      if (avatar) {
        requestData = new FormData();
        requestData.append('name', payload.name);
        requestData.append('phone', payload.phone);
        requestData.append('role', payload.role);
        requestData.append('avatar', avatar);
      }
      const response = await refereeEndpoints.createForOrganizationTournament(
        organizationId,
        tournoiId,
        requestData,
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur création arbitre:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la création');
      }
      throw error;
    }
  }

  async updateOrganizationTournamentReferee(
    organizationId: string,
    tournoiId: string,
    id: string,
    formData: FormData,
  ): Promise<Referee> {
    try {
      const payload: Record<string, unknown> = { id };
      for (const field of ['name', 'phone', 'role']) {
        const value = formData.get(field);
        if (typeof value === 'string') payload[field] = value;
      }
      const response = await refereeEndpoints.updateOrganizationTournamentReferee(
        organizationId,
        tournoiId,
        id,
        payload,
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification arbitre de l’organisation:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
      }
      throw error;
    }
  }

  async deleteOrganizationTournamentReferee(
    organizationId: string,
    tournoiId: string,
    refereeId: string,
  ): Promise<void> {
    try {
      await refereeEndpoints.deleteOrganizationTournamentReferee(organizationId, tournoiId, refereeId);
    } catch (error) {
      console.error('Erreur suppression arbitre de l’organisation:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
      }
      throw error;
    }
  }

  // Mettre à jour un arbitre
  async updateReferee(id: string, formData: FormData): Promise<Referee> {
    try {
      console.log('Updating referee with ID in FormData:', id);
      console.log('FormData contents for update:');
      for (const pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      // Vérifier que l'ID est bien dans le FormData
      // Si ce n'est pas le cas, l'ajouter
      if (!formData.has('id')) {
        console.log('Adding ID to FormData:', id);
        formData.append('id', id);
      }

      // Appel sans ID dans l'URL car il est dans le FormData
      const response = await refereeEndpoints.update(formData);
      console.log('Update response:', response.data);
      
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification arbitre:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
      }
      throw error;
    }
  }

  // Supprimer un arbitre
  async deleteReferee(id: string): Promise<void> {
    try {
      console.log('Deleting referee:', id);
      const response = await refereeEndpoints.delete(id);
      console.log('Delete response:', response.data);
    } catch (error) {
      console.error('Erreur suppression arbitre:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
      }
      throw error;
    }
  }

  // Calculer les statistiques globales des arbitres
//   calculateGlobalStats(referees: RefereeDisplay[]) {
//     const totalReferees = referees.length;
//     const totalMatches = referees.reduce((sum, referee) => sum + (referee.nbMatchs || 0), 0);
    
//     // Arbitre avec le plus de matchs
//     const mostActiveReferee = referees.reduce((best, current) => 
//       !best || (current.nbMatchs || 0) > (best.nbMatchs || 0) ? current : best
//     , null as RefereeDisplay | null);
    
//     // Calcul de la moyenne de matchs par arbitre
//     const averageMatchesPerReferee = totalReferees > 0 
//       ? (totalMatches / totalReferees).toFixed(2) 
//       : "0";

//     // Répartition par niveau (si applicable)
//     const niveauStats = referees.reduce((acc: Record<string, number>, referee) => {
//       const niveau = referee.niveau || 'Non spécifié';
//       acc[niveau] = (acc[niveau] || 0) + 1;
//       return acc;
//     }, {});

//     return {
//       totalReferees,
//       totalMatches,
//       averageMatchesPerReferee,
//       mostActiveReferee,
//       niveauStats,
//     };
//   }

  // Rechercher des arbitres
  async searchReferees(query: string): Promise<RefereeDisplay[]> {
    try {
      const response = await refereeEndpoints.search(query);
      const referees = response.data.data || response.data;
      return referees.map((referee: Referee) => transformRefereeForDisplay(referee));
    } catch (error) {
      console.error('Erreur recherche arbitres:', error);
      throw error;
    }
  }

}

export default new RefereeService();