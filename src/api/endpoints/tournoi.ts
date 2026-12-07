// api/endpoints/tournoi.ts
import api from '../config/axios';
import { UpdateTournoiDTO } from '@/data/models/Tournoi';

const TOURNOIS_ENDPOINT = '/tournois';

export const tournoiEndpoints = {
  // Liste générale des tournois
  getAll: () => api.get(TOURNOIS_ENDPOINT),

  // Liste des tournois accessibles par l'utilisateur connecté
  getMyTournois: () => api.get(`${TOURNOIS_ENDPOINT}/my-tournois`),

  // Recherche de tournois
  search: (query: string) => api.get(`${TOURNOIS_ENDPOINT}/search?q=${query}`),

  // Détail d'un tournoi par ID
  getById: (id: string) => api.get(`${TOURNOIS_ENDPOINT}/${id}`),

  // Créer un tournoi
  create: (data: FormData) =>
    api.post(TOURNOIS_ENDPOINT, data, { headers: { 'Content-Type': 'multipart/form-data' } }),

  // Mettre à jour un tournoi
  update: (data: UpdateTournoiDTO) => api.patch(TOURNOIS_ENDPOINT, data),

  // Mettre à jour l'état d'un tournoi
  updateState: (id: string, state: any) => api.patch(`${TOURNOIS_ENDPOINT}/state/${id}`, state),

  // Supprimer un tournoi
  delete: (id: string) => api.delete(`${TOURNOIS_ENDPOINT}/${id}`),

  // Membres d'un tournoi
  getMembers: (tournoiId: string) => api.get(`${TOURNOIS_ENDPOINT}/${tournoiId}/members`),

  // Ajouter un membre au tournoi
  addMember: (tournoiId: string, memberData: { accountId: string; role: string; status?: string }) =>
    api.post(`${TOURNOIS_ENDPOINT}/${tournoiId}/members`, memberData),

  // Modifier un membre du tournoi
  updateMember: (tournoiId: string, memberId: string, data: { role?: string; status?: string }) =>
    api.patch(`${TOURNOIS_ENDPOINT}/${tournoiId}/members/${memberId}`, data),

  // Supprimer un membre du tournoi
  removeMember: (tournoiId: string, memberId: string) =>
    api.delete(`${TOURNOIS_ENDPOINT}/${tournoiId}/members/${memberId}`),
};
