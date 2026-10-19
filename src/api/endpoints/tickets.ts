// api/endpoints/tickets.ts
import { UpdateTicketDTO } from '@/data/models/Ticket';
import api from '../config/axios';
import { PaginationQuery } from '@/data/models/Pagination';

const TICKETS_ENDPOINT = '/tickets';
type TicketListQuery = Partial<PaginationQuery>;

export const ticketEndpoints = {
    // Récupérer tous les tickets
    getAll: (params?: TicketListQuery) => api.get(TICKETS_ENDPOINT, { params }),
    
    // Récupérer un ticket par ID
    getById: (id: string) => api.get(`${TICKETS_ENDPOINT}/${id}`),
    
    // Créer un nouveau ticket
    create: (ticketData: any) => api.post(TICKETS_ENDPOINT, ticketData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Mettre à jour un ticket
    update: (ticketData: UpdateTicketDTO) => api.patch(TICKETS_ENDPOINT, ticketData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Supprimer un ticket (soft delete)
    delete: (id: string) => api.delete(`${TICKETS_ENDPOINT}/${id}`),
    
    // Récupérer les tickets d'un utilisateur
    getUserTickets: (userId: string) => api.get(`${TICKETS_ENDPOINT}/user/${userId}`),
    
    // Scanner un ticket (QR code)
    scanTicket: (code: string) => api.post(`${TICKETS_ENDPOINT}/scan/${code}`),
    
    // Valider un ticket
    validateTicket: (id: string) => api.patch(`${TICKETS_ENDPOINT}/${id}/validate`),
    
    // Rechercher des tickets
    search: (query: string) => api.get(`${TICKETS_ENDPOINT}/search?q=${query}`),
};