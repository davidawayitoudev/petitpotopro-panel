import axios from 'axios';
import { tournamentPlanningEndpoints } from '@/api/endpoints/tournamentPlanning';

class TournamentPlanningService {
  async generateGroups(tournamentId: string): Promise<void> {
    try {
      await tournamentPlanningEndpoints.generateGroups(tournamentId);
    } catch (error) {
      console.error('Erreur génération des poules:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Impossible de générer les poules');
      }
      throw error;
    }
  }

  async generateMatches(tournamentId: string): Promise<void> {
    try {
      await tournamentPlanningEndpoints.generateMatches(tournamentId);
    } catch (error) {
      console.error('Erreur génération des matchs:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Impossible de générer les matchs');
      }
      throw error;
    }
  }
}

export default new TournamentPlanningService();
