// api/endpoints/referees.ts
import api from '../config/axios';

const REFEREES_ENDPOINT = '/arbitres';

export const refereeEndpoints = {
  // Récupérer tous les arbitres
  getAll: () => api.get(REFEREES_ENDPOINT),
  
  // Récupérer un arbitre par ID
  getById: (id: string) => api.get(`${REFEREES_ENDPOINT}/${id}`),
  
  // Créer un nouvel arbitre
  create: (refereeData: FormData) => api.post(REFEREES_ENDPOINT, refereeData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Mettre à jour un arbitre (ID dans le FormData)
  update: (refereeData: FormData) => api.patch(REFEREES_ENDPOINT, refereeData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  
  // Supprimer un arbitre (soft delete)
  delete: (id: string) => api.delete(`${REFEREES_ENDPOINT}/${id}`),
  
  // Rechercher des arbitres
  search: (query: string) => api.get(`${REFEREES_ENDPOINT}/search?q=${query}`),
};