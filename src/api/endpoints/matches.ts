// api/endpoints/matches.ts
import { UpdateMatchDTO, UpdateHalfTimeDTO } from '@/data/models/Match';
import api from '../config/axios';

const MATCHES_ENDPOINT = '/matchs';

export const matchEndpoints = {
    // Récupérer tous les matchs
    getAll: () => api.get(MATCHES_ENDPOINT),
    
    // Récupérer un match par ID
    getById: (id: string) => api.get(`${MATCHES_ENDPOINT}/${id}`),
    
    // Créer un nouveau match
    create: (matchData: any) => api.post(MATCHES_ENDPOINT, matchData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Mettre à jour un match
    update: (matchData: UpdateMatchDTO) => api.patch(MATCHES_ENDPOINT, matchData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Supprimer un match (soft delete)
    delete: (id: string) => api.delete(`${MATCHES_ENDPOINT}/${id}`),
    
    // Mettre à jour l'état de la mi-temps
    updateHalfTime: (data: UpdateHalfTimeDTO) => api.patch(`${MATCHES_ENDPOINT}/halftime`, data),
    
    // Récupérer les matchs d'une journée
    getByJournee: (journee: number) => api.get(`${MATCHES_ENDPOINT}/journee/${journee}`),
    
    // Récupérer les matchs d'une poule
    getByPoule: (pouleId: string) => api.get(`${MATCHES_ENDPOINT}/poule/${pouleId}`),
    
    // Récupérer les matchs d'une équipe
    getByTeam: (teamId: string) => api.get(`${MATCHES_ENDPOINT}/team/${teamId}`),
    
    // Récupérer les matchs à venir
    getUpcoming: (limit?: number) => api.get(`${MATCHES_ENDPOINT}/upcoming${limit ? `?limit=${limit}` : ''}`),
    
    // Récupérer les matchs en cours
    getLive: () => api.get(`${MATCHES_ENDPOINT}/live`),
    
    // Rechercher des matchs
    search: (query: string) => api.get(`${MATCHES_ENDPOINT}/search?q=${query}`),
};