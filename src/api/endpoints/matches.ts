// api/endpoints/matches.ts — enrichi avec tournoiId
import {
  CreateMatchDTO,
  UpdateHalfTimeDTO,
  UpdateMatchDTO,
  UpdateMatchPenaltyScoreDto,
  UpdateStateDto,
} from '@/data/models/Match';
import api from '../config/axios';
import { organizationTournamentPath } from './organizationTournament';

const MATCHES_ENDPOINT = '/matchs';

export const matchEndpoints = {
  createOrganizationTournamentMatch: (
    organizationId: string,
    tournoiId: string,
    data: Record<string, unknown>,
  ) => api.post(organizationTournamentPath(organizationId, tournoiId, 'matchs'), data),

  updateOrganizationTournamentMatch: (
    organizationId: string,
    tournoiId: string,
    matchId: string,
    data: Record<string, unknown>,
  ) => api.patch(organizationTournamentPath(organizationId, tournoiId, 'matchs', matchId), data),

  deleteOrganizationTournamentMatch: (organizationId: string, tournoiId: string, matchId: string) =>
    api.delete(organizationTournamentPath(organizationId, tournoiId, 'matchs', matchId)),

  // Récupérer tous les matchs
  getAll: (params?: { tournoiId?: string }) =>
    api.get(MATCHES_ENDPOINT, { params }),

  // Matchs en cours
  getLive: (params?: { tournoiId?: string }) =>
    api.get(`${MATCHES_ENDPOINT}/en-cours`, { params }),

  // Matchs à venir
  getUpcoming: (params?: { tournoiId?: string; limit?: number }) =>
    api.get(`${MATCHES_ENDPOINT}/a-venir`, { params }),

  // Matchs terminés
  getFinished: (params?: { tournoiId?: string }) =>
    api.get(`${MATCHES_ENDPOINT}/termines`, { params }),

  // Matchs d'un tournoi
  getByTournoi: (tournoiId: string) =>
    api.get(`${MATCHES_ENDPOINT}/tournoi/${tournoiId}`),

  // Événements d'un match
  getEvents: (id: string) =>
    api.get(`${MATCHES_ENDPOINT}/events/${id}`),

  // Recherche de matchs
  search: (query: string, params?: { tournoiId?: string }) =>
    api.get(`${MATCHES_ENDPOINT}/search?q=${query}`, { params }),

  // Récupérer un match par ID
  getById: (id: string) =>
    api.get(`${MATCHES_ENDPOINT}/${id}`),

  // Créer un nouveau match
  create: (matchData: CreateMatchDTO) =>
    api.post(MATCHES_ENDPOINT, matchData, {
      headers: { 'Content-Type': 'application/json' },
    }),

  // Mettre à jour un match
  update: (matchData: UpdateMatchDTO) =>
    api.patch(MATCHES_ENDPOINT, matchData, {
      headers: { 'Content-Type': 'application/json' },
    }),

  // Changer l'état d'un match
  updateState: (id: string, state: UpdateStateDto, params?: { tournoiId?: string }) =>
    api.patch(`${MATCHES_ENDPOINT}/state/${id}`, state, { params }),

  // Pénalités
  updatePenaltyScores: (id: string, data: UpdateMatchPenaltyScoreDto) =>
    api.patch(`${MATCHES_ENDPOINT}/${id}/penalty-scores`, data),

  // Tirs aux buts
  updateTirAuxButs: (id: string, data: UpdateMatchPenaltyScoreDto) =>
    api.patch(`${MATCHES_ENDPOINT}/${id}/tir-aux-buts`, data),

  // Supprimer un match
  delete: (id: string, params?: { tournoiId?: string }) =>
    api.delete(`${MATCHES_ENDPOINT}/${id}`, { params }),

  // Mi-temps (compat existant)
  updateHalfTime: (data: UpdateHalfTimeDTO) =>
    api.patch(`${MATCHES_ENDPOINT}/halftime`, data),

  // Matchs par journée
  getByJournee: (journee: number) =>
    api.get(`${MATCHES_ENDPOINT}/journee/${journee}`),

  // Matchs par poule
  getByPoule: (pouleId: string) =>
    api.get(`${MATCHES_ENDPOINT}/poule/${pouleId}`),

  // Matchs par équipe
  getByTeam: (teamId: string) =>
    api.get(`${MATCHES_ENDPOINT}/team/${teamId}`),
};