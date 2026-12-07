// api/endpoints/teams.ts — enrichi avec tournoiId
import api from '../config/axios';
import { PaginationQuery } from '@/data/models/Pagination';
import { Team } from '@/data/models/Team';
import { organizationTournamentPath } from './organizationTournament';

const TEAMS_ENDPOINT = '/teams';
type TeamListQuery = Partial<PaginationQuery>;

export const teamEndpoints = {
  // Récupérer toutes les équipes
  getAll: (params?: TeamListQuery) =>
    api.get(TEAMS_ENDPOINT, { params }),

  // Récupérer les équipes d'un tournoi
  getByTournoi: (tournoiId: string) =>
    api.get(`${TEAMS_ENDPOINT}/tournoi/${tournoiId}`),

  // Récupérer une équipe par ID
  getById: (id: string, params?: { tournoiId?: string }) =>
    api.get(`${TEAMS_ENDPOINT}/${id}`, { params }),

  // Créer une nouvelle équipe
  create: (teamData: FormData) =>
    api.post(TEAMS_ENDPOINT, teamData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  createForOrganizationTournament: (
    organizationId: string,
    tournoiId: string,
    teamData: Record<string, unknown> | FormData,
  ) =>
    api.post(
      organizationTournamentPath(organizationId, tournoiId, 'equipes'),
      teamData,
      teamData instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined,
    ),

  updateOrganizationTournamentTeam: (
    organizationId: string,
    tournoiId: string,
    teamId: string,
    data: Record<string, unknown>,
  ) =>
    api.patch(organizationTournamentPath(organizationId, tournoiId, 'equipes', teamId), data),

  deleteOrganizationTournamentTeam: (organizationId: string, tournoiId: string, teamId: string) =>
    api.delete(organizationTournamentPath(organizationId, tournoiId, 'equipes', teamId)),

  // Mettre à jour une équipe
  update: (teamData: FormData) =>
    api.patch(TEAMS_ENDPOINT, teamData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  // Changer l'état d'une équipe
  updateState: (id: string, params?: { tournoiId?: string }) =>
    api.patch(`${TEAMS_ENDPOINT}/state/${id}`, {}, { params }),

  // Supprimer une équipe
  delete: (id: string, params?: { tournoiId?: string }) =>
    api.delete(`${TEAMS_ENDPOINT}/${id}`, { params }),

  // Mettre à jour les statistiques d'une équipe
  updateStats: (id: string, stats: Partial<Pick<Team, 'points' | 'matchJoues' | 'butMarques' | 'butConcedes'>>) =>
    api.patch(`${TEAMS_ENDPOINT}/${id}/stats`, stats),

  // Rechercher des équipes
  search: (query: string, params?: { tournoiId?: string }) =>
    api.get(`${TEAMS_ENDPOINT}/search?q=${query}`, { params }),
};