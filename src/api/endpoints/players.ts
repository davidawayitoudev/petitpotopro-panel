// api/endpoints/players.ts — enrichi avec tournoiId
import api from '../config/axios';
import { PaginationQuery } from '@/data/models/Pagination';
import { organizationTournamentPath } from './organizationTournament';

const PLAYERS_ENDPOINT = '/players';

export const playerEndpoints = {
  // Récupérer tous les joueurs
  getAll: (params?: Partial<PaginationQuery>) =>
    api.get(PLAYERS_ENDPOINT, { params }),

  // Récupérer les joueurs d'un tournoi
  getByTournoi: (tournoiId: string) =>
    api.get(`${PLAYERS_ENDPOINT}/tournoi/${tournoiId}`),

  // Récupérer un joueur par ID
  getById: (id: string) =>
    api.get(`${PLAYERS_ENDPOINT}/${id}`),

  // Historique d'un joueur (multi-tournois)
  getHistory: (id: string) =>
    api.get(`${PLAYERS_ENDPOINT}/${id}/history`),

  // Créer un joueur
  create: (playerData: FormData) =>
    api.post(PLAYERS_ENDPOINT, playerData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  createForOrganizationTournamentTeam: (
    organizationId: string,
    tournoiId: string,
    teamId: string,
    playerData: object | FormData,
  ) =>
    api.post(
    organizationTournamentPath(organizationId, tournoiId, 'equipes', teamId, 'joueurs'),
      playerData,
      playerData instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined,
    ),

  updateOrganizationTournamentTeamPlayer: (
    organizationId: string,
    tournoiId: string,
    teamId: string,
    playerId: string,
    data: Record<string, unknown>,
  ) =>
    api.patch(
      organizationTournamentPath(organizationId, tournoiId, 'equipes', teamId, 'joueurs', playerId),
      data,
    ),

  deleteOrganizationTournamentTeamPlayer: (
    organizationId: string,
    tournoiId: string,
    teamId: string,
    playerId: string,
  ) =>
    api.delete(
      organizationTournamentPath(organizationId, tournoiId, 'equipes', teamId, 'joueurs', playerId),
    ),

  // Inscrire un joueur à un tournoi/équipe
  createInscription: (playerId: string, data: unknown) =>
    api.post(`${PLAYERS_ENDPOINT}/${playerId}/inscriptions`, data),

  // Mettre à jour un joueur
  update: (playerData: FormData) =>
    api.patch(PLAYERS_ENDPOINT, playerData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  // Mettre à jour une inscription
  updateInscription: (data: unknown) =>
    api.patch(`${PLAYERS_ENDPOINT}/inscriptions`, data),

  // Changer l'état d'un joueur
  updateState: (id: string) =>
    api.patch(`${PLAYERS_ENDPOINT}/state/${id}`),

  // Supprimer une inscription (sans supprimer le joueur)
  deleteInscription: (inscriptionId: string) =>
    api.delete(`${PLAYERS_ENDPOINT}/inscriptions/${inscriptionId}`),

  // Supprimer un joueur
  delete: (id: string) =>
    api.delete(`${PLAYERS_ENDPOINT}/${id}`),

  // Rechercher des joueurs
  search: (query: string, params?: { tournoiId?: string }) =>
    api.get(`${PLAYERS_ENDPOINT}/search?q=${query}`, { params }),
};