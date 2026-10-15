// api/services/teamService.ts — enrichi avec tournoiId
import { teamEndpoints } from '../endpoints/teams';
import { Team, TeamDisplay, transformTeamForDisplay } from '@/data/models/Team';
import axios from 'axios';

class TeamService {

  private extractItems(data: any): Team[] {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.items)) return data.items;
    return [];
  }

  async getAllTeams(tournoiId?: string): Promise<TeamDisplay[]> {
    try {
      const response = await teamEndpoints.getAll(tournoiId ? { tournoiId } : undefined);
      const teams = this.extractItems(response.data);
      return teams.map((team: Team) => transformTeamForDisplay(team));
    } catch (error) {
      console.error('Erreur chargement équipes:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des équipes');
      }
      throw error;
    }
  }

  async getTeamsByTournoi(tournoiId: string): Promise<TeamDisplay[]> {
    try {
      const response = await teamEndpoints.getByTournoi(tournoiId);
      const teams = this.extractItems(response.data);
      return teams.map((team: Team) => transformTeamForDisplay(team));
    } catch (error) {
      console.error('Erreur chargement équipes du tournoi:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des équipes du tournoi');
      }
      throw error;
    }
  }

  async getTeamById(id: string): Promise<Team> {
    try {
      const response = await teamEndpoints.getById(id);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur récupération équipe:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement de l\'équipe');
      }
      throw error;
    }
  }

  async createTeam(formData: FormData): Promise<Team> {
    try {
      const response = await teamEndpoints.create(formData);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur création équipe:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la création');
      }
      throw error;
    }
  }

  async updateTeam(id: string, formData: FormData): Promise<Team> {
    try {
      if (!formData.has('id')) {
        formData.append('id', id);
      }
      const response = await teamEndpoints.update(formData);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification équipe:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
      }
      throw error;
    }
  }

  async deleteTeam(id: string, tournoiId?: string): Promise<void> {
    try {
      await teamEndpoints.delete(id, tournoiId ? { tournoiId } : undefined);
    } catch (error) {
      console.error('Erreur suppression équipe:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
      }
      throw error;
    }
  }

  async getTeamPlayers(teamId: string) {
    try {
      const response = await teamEndpoints.getPlayers(teamId);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur chargement joueurs:', error);
      throw error;
    }
  }

  calculateGlobalStats(teams: TeamDisplay[]) {
    const totalTeams = teams.length;
    const totalPoints = teams.reduce((sum, team) => sum + team.points, 0);
    const totalGoals = teams.reduce((sum, team) => sum + team.butMarques, 0);
    const totalMatches = teams.reduce((sum, team) => sum + team.matchJoues, 0);

    const bestAttack = teams.reduce(
      (best, current) => (!best || current.butMarques > best.butMarques ? current : best),
      null as TeamDisplay | null,
    );

    const bestDefense = teams.reduce(
      (best, current) => (!best || current.butConcedes < best.butConcedes ? current : best),
      null as TeamDisplay | null,
    );

    return {
      totalTeams,
      totalPoints,
      totalGoals,
      averageGoalsPerMatch: totalMatches > 0 ? (totalGoals / totalMatches).toFixed(2) : '0',
      bestAttack,
      bestDefense,
    };
  }
}

export default new TeamService();