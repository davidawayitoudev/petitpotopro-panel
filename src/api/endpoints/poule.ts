// api/endpoints/referees.ts
import api from '../config/axios';

const POULE_ENDPOINT = '/poules';

export const pouleEndpoints = {
  // Récupérer tous les arbitres
  getAll: () => api.get(POULE_ENDPOINT),
  
  // Récupérer un arbitre par ID
  getById: (id: string) => api.get(`${POULE_ENDPOINT}/${id}`),
  
  // Créer un nouvel arbitre
  create: (refereeData: FormData) => api.post(POULE_ENDPOINT, refereeData, {
    headers: { 'Content-Type': 'application/json' }
  }),
  
  // Mettre à jour un arbitre (ID dans le FormData)
  update: (refereeData: FormData) => api.patch(POULE_ENDPOINT, refereeData, {
    headers: { 'Content-Type': 'application/json' }
  }),
  
  // Supprimer un arbitre (soft delete)
  delete: (id: string) => api.delete(`${POULE_ENDPOINT}/${id}`),
  
  // Rechercher des arbitres
  search: (query: string) => api.get(`${POULE_ENDPOINT}/search?q=${query}`),
};