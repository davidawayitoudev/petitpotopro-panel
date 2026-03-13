// api/endpoints/teams.ts
import api from '../config/axios';

const TEAMS_ENDPOINT = '/teams';

export const teamEndpoints = {
  // Récupérer toutes les équipes
  getAll: () => api.get(TEAMS_ENDPOINT),
  
  // Récupérer une équipe par ID
  getById: (id: string) => api.get(`${TEAMS_ENDPOINT}/${id}`),
  
  // Créer une nouvelle équipe
  create: (teamData: FormData) => api.post(TEAMS_ENDPOINT, teamData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Mettre à jour une équipe
  update: (teamData: FormData) => api.patch(TEAMS_ENDPOINT, teamData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Supprimer une équipe (soft delete)
  delete: (id: string) => api.delete(`${TEAMS_ENDPOINT}/${id}`),
  
  // Récupérer les joueurs d'une équipe
  getPlayers: (teamId: string) => api.get(`${TEAMS_ENDPOINT}/${teamId}/joueurs`),
  
  // Mettre à jour les statistiques d'une équipe
  updateStats: (id: string, stats: any) => api.patch(`${TEAMS_ENDPOINT}/${id}/stats`, stats),
  
  // Rechercher des équipes
  search: (query: string) => api.get(`${TEAMS_ENDPOINT}/search?q=${query}`),
};