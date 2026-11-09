// api/endpoints/teams.ts — enrichi avec tournoiId
import api from '../config/axios';
import { PaginationQuery } from '@/data/models/Pagination';
import { Team } from '@/data/models/Team';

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