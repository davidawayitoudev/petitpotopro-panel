// api/services/teamService.ts — enrichi avec tournoiId
import { teamEndpoints } from '../endpoints/teams';
import { CreateTeamDTO, Team, TeamDisplay, transformTeamForDisplay } from '@/data/models/Team';
import axios from 'axios';
import { fetchAllPaginatedItems, mapPaginatedResponse, PaginatedResponse, PaginationQuery } from '@/data/models/Pagination';

class TeamService {

  private isTeam(value: unknown): value is Team {
    return typeof value === 'object'
      && value !== null
      && 'id' in value
      && typeof value.id === 'string'
      && 'name' in value
      && typeof value.name === 'string';
  }

  private extractItems(data: unknown): Team[] {
    if (!data) return [];
    if (Array.isArray(data)) return data.filter((item): item is Team => this.isTeam(item));
    if (typeof data !== 'object') return [];
    if ('data' in data && Array.isArray(data.data)) {
      return data.data.filter((item): item is Team => this.isTeam(item));
    }
    if ('items' in data && Array.isArray(data.items)) {
      return data.items.filter((item): item is Team => this.isTeam(item));
    }
    return [];
  }

  async getAllTeams(tournoiId?: string): Promise<TeamDisplay[]> {
    try {
      return await fetchAllPaginatedItems(
        async (query) => (await teamEndpoints.getAll(query)).data,
        transformTeamForDisplay,
        tournoiId ? { tournoiId } : {},
      );
    } catch (error) {
      console.error('Erreur chargement équipes:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des équipes');
      }
      throw error;
    }
  }

  async getAllTeamsPage(query: PaginationQuery): Promise<PaginatedResponse<TeamDisplay>> {
    try {
      const response = await teamEndpoints.getAll(query);
      return mapPaginatedResponse(
        response.data,
        transformTeamForDisplay,
      );
    } catch (error) {
      console.error('Erreur chargement paginé des équipes:', error);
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

  async createOrganizationTournamentTeam(
    organizationId: string,
    tournoiId: string,
    team: Pick<CreateTeamDTO, 'name' | 'coach' | 'commune'>,
    logo?: File,
  ): Promise<Team> {
    try {
      const payload = {
        name: team.name,
        coach: team.coach ?? '',
        commune: team.commune ?? '',
      };
      let requestData: typeof payload | FormData = payload;
      if (logo) {
        const formData = new FormData();
        formData.append('name', payload.name);
        formData.append('coach', payload.coach);
        formData.append('commune', payload.commune);
        formData.append('logo', logo);
        requestData = formData;
      }

      const response = await teamEndpoints.createForOrganizationTournament(
        organizationId,
        tournoiId,
        requestData,
      );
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

  async updateOrganizationTournamentTeam(
    organizationId: string,
    tournoiId: string,
    id: string,
    formData: FormData,
  ): Promise<Team> {
    try {
      const name = formData.get('name');
      const coach = formData.get('coach');
      const payload: Record<string, unknown> = { id };
      if (typeof name === 'string') payload.name = name;
      if (typeof coach === 'string') payload.coach = coach;
      const response = await teamEndpoints.updateOrganizationTournamentTeam(
        organizationId,
        tournoiId,
        id,
        payload,
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error('Erreur modification équipe de l’organisation:', error);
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

  async deleteOrganizationTournamentTeam(
    organizationId: string,
    tournoiId: string,
    teamId: string,
  ): Promise<void> {
    try {
      await teamEndpoints.deleteOrganizationTournamentTeam(organizationId, tournoiId, teamId);
    } catch (error) {
      console.error('Erreur retrait équipe du tournoi:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du retrait de l’équipe du tournoi');
      }
      throw error;
    }
  }

  async restoreTeam(id: string, tournoiId?: string): Promise<void> {
    return this.toggleTeamState(id, tournoiId);
  }

  async toggleTeamState(id: string, tournoiId?: string): Promise<void> {
    try {
      await teamEndpoints.updateState(id, tournoiId ? { tournoiId } : undefined);
    } catch (error) {
      console.error('Erreur restauration équipe:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors de la restauration');
      }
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