// api/endpoints/poule.ts — enrichi avec tournoiId
import api from '../config/axios';

const POULE_ENDPOINT = '/poules';

export const pouleEndpoints = {
  // Récupérer toutes les poules
  getAll: (params?: { tournoiId?: string }) =>
    api.get(POULE_ENDPOINT, { params }),

  // Récupérer une poule par ID
  getById: (id: string) =>
    api.get(`${POULE_ENDPOINT}/${id}`),

  // Créer une poule
  create: (pouleData: FormData) =>
    api.post(POULE_ENDPOINT, pouleData, {
      headers: { 'Content-Type': 'application/json' },
    }),

  // Mettre à jour une poule
  update: (pouleData: FormData) =>
    api.patch(POULE_ENDPOINT, pouleData, {
      headers: { 'Content-Type': 'application/json' },
    }),

  // Changer l'état d'une poule
  updateState: (id: string, params?: { tournoiId?: string }) =>
    api.patch(`${POULE_ENDPOINT}/state/${id}`, {}, { params }),

  // Supprimer une poule
  delete: (id: string, params?: { tournoiId?: string }) =>
    api.delete(`${POULE_ENDPOINT}/${id}`, { params }),

  // Rechercher des poules
  search: (query: string, params?: { tournoiId?: string }) =>
    api.get(`${POULE_ENDPOINT}/search?q=${query}`, { params }),
};