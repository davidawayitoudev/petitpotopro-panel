// api/endpoints/referee.ts — enrichi avec tournoiId
import api from '../config/axios';
import { organizationTournamentPath } from './organizationTournament';

const REFEREES_ENDPOINT = '/arbitres';

export const refereeEndpoints = {
  getAll: (params?: { tournoiId?: string }) =>
    api.get(REFEREES_ENDPOINT, { params }),

  getById: (id: string) =>
    api.get(`${REFEREES_ENDPOINT}/${id}`),

  search: (query: string, params?: { tournoiId?: string }) =>
    api.get(`${REFEREES_ENDPOINT}/search?q=${query}`, { params }),

  create: (refereeData: FormData) =>
    api.post(REFEREES_ENDPOINT, refereeData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  createForOrganizationTournament: (
    organizationId: string,
    tournoiId: string,
    refereeData: Record<string, unknown> | FormData,
  ) =>
    api.post(
      organizationTournamentPath(organizationId, tournoiId, 'arbitres'),
      refereeData,
      refereeData instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined,
    ),

  updateOrganizationTournamentReferee: (
    organizationId: string,
    tournoiId: string,
    refereeId: string,
    data: Record<string, unknown>,
  ) =>
    api.patch(organizationTournamentPath(organizationId, tournoiId, 'arbitres', refereeId), data),

  deleteOrganizationTournamentReferee: (organizationId: string, tournoiId: string, refereeId: string) =>
    api.delete(organizationTournamentPath(organizationId, tournoiId, 'arbitres', refereeId)),

  update: (refereeData: FormData) =>
    api.patch(REFEREES_ENDPOINT, refereeData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateState: (id: string) =>
    api.patch(`${REFEREES_ENDPOINT}/state/${id}`),

  delete: (id: string) =>
    api.delete(`${REFEREES_ENDPOINT}/${id}`),
};