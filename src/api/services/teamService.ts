// api/services/teamService.ts
import { teamEndpoints } from '../endpoints/teams';
import { Team, TeamDisplay, transformTeamForDisplay } from '@/data/models/Team';
import axios from 'axios';

class TeamService {

  async getTeamById(id: string): Promise<Team> {
    try {
      console.log('Récupération équipe ID:', id);
      const response = await teamEndpoints.getById(id);
      
      console.log('Réponse API getTeamById:', response.data);
      
      // Adapter selon la structure de votre API
      const team = response.data.data || response.data;
      
      return team;
    } catch (error) {
      console.error('Erreur récupération équipe:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement de l\'équipe');
      }
      throw error;
    }
  }
  // Récupérer toutes les équipes
  async getAllTeams(): Promise<TeamDisplay[]> {
    try {
      const response = await teamEndpoints.getAll();
      
      // Vérifier la structure de la réponse
      console.log('API Response:', response.data);
      
      // Adapter selon la structure de votre API
      const teams = response.data.data || response.data; // Si l'API retourne { data: [...] }
      
      return teams.map((team: Team) => transformTeamForDisplay(team));
    } catch (error) {
      console.error('Erreur détaillée:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des équipes');
      }
      throw error;
    }
  }

  // Créer une équipe
  async createTeam(formData: FormData): Promise<Team> {
    try {
      // Afficher le contenu du FormData pour déboguer
      console.log('FormData contents:');
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await teamEndpoints.create(formData);
      console.log('Create response:', response.data);
      
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur création équipe:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la création');
      }
      throw error;
    }
  }

  // Mettre à jour une équipe
  async updateTeam(id: string, formData: FormData): Promise<Team> {
    try {
      console.log('Updating team with ID in FormData:', id);
      console.log('FormData contents for update:');
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      // Vérifier que l'ID est bien dans le FormData
      // Si ce n'est pas le cas, l'ajouter
      if (!formData.has('id')) {
        console.log('Adding ID to FormData:', id);
        formData.append('id', id);
      }

      // Appel sans ID dans l'URL car il est dans le FormData
      const response = await teamEndpoints.update(formData);
      console.log('Update response:', response.data);
      
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification équipe:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
      }
      throw error;
    }
  }

  // Supprimer une équipe
  async deleteTeam(id: string): Promise<void> {
    try {
      console.log('Deleting team:', id);
      const response = await teamEndpoints.delete(id);
      console.log('Delete response:', response.data);
    } catch (error) {
      console.error('Erreur suppression équipe:', error);
      if (axios.isAxiosError(error)) {
        console.error('Status:', error.response?.status);
        console.error('Data:', error.response?.data);
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
      }
      throw error;
    }
  }

  // Récupérer les joueurs d'une équipe
  async getTeamPlayers(teamId: string) {
    try {
      const response = await teamEndpoints.getPlayers(teamId);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur chargement joueurs:', error);
      throw error;
    }
  }

  // Calculer les statistiques globales
  calculateGlobalStats(teams: TeamDisplay[]) {
    const totalTeams = teams.length;
    const totalPoints = teams.reduce((sum, team) => sum + team.points, 0);
    const totalGoals = teams.reduce((sum, team) => sum + team.butMarques, 0);
    const totalMatches = teams.reduce((sum, team) => sum + team.matchJoues, 0);
    
    // Meilleure attaque
    const bestAttack = teams.reduce((best, current) => 
      !best || current.butMarques > best.butMarques ? current : best
    , null as TeamDisplay | null);
    
    // Meilleure défense
    const bestDefense = teams.reduce((best, current) => 
      !best || current.butConcedes < best.butConcedes ? current : best
    , null as TeamDisplay | null);

    return {
      totalTeams,
      totalPoints,
      totalGoals,
      averageGoalsPerMatch: totalMatches > 0 ? (totalGoals / totalMatches).toFixed(2) : "0",
      bestAttack,
      bestDefense,
    };
  }
}

export default new TeamService();