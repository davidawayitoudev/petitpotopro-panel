// api/endpoints/mvps.ts
import api from '../config/axios';

const MVP_ENDPOINT = '/mvp';

export const mvpEndpoints = {
  // Récupérer tous les votes
  getAll: () => api.get(MVP_ENDPOINT),
  
  // Récupérer un vote par ID
  getById: (id: string) => api.get(`${MVP_ENDPOINT}/${id}`),
  
  // Créer un vote
  create: (data: { userId: string; playerId: string; amount: number }) => 
    api.post(MVP_ENDPOINT, data),
  
  // Supprimer un vote
  delete: (id: string) => api.delete(`${MVP_ENDPOINT}/${id}`),
};