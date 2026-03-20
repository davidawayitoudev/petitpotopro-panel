// api/endpoints/teams.ts
import api from '../config/axios';

const PLAYERS_ENDPOINT = '/players';

export const playerEndpoints = {
  // Récupérer toutes les équipes
  getAll: () => api.get(PLAYERS_ENDPOINT),
  
  // Récupérer une équipe par ID
  getById: (id: string) => api.get(`${PLAYERS_ENDPOINT}/${id}`),
  
  // Créer une nouvelle équipe
  create: (playerData: FormData) => api.post(PLAYERS_ENDPOINT, playerData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Mettre à jour une équipe
  update: (playerData: FormData) => api.patch(PLAYERS_ENDPOINT, playerData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Supprimer une équipe (soft delete)
  delete: (id: string) => api.delete(`${PLAYERS_ENDPOINT}/${id}`),
  
  // Rechercher des équipes
  search: (query: string) => api.get(`${PLAYERS_ENDPOINT}/search?q=${query}`),
};