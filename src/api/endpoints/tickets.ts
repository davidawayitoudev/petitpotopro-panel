// api/endpoints/tickets.ts
import { CreateTicketDTO, UpdateTicketDTO } from '@/data/models/Ticket';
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
    create: (ticketData: CreateTicketDTO) => api.post(TICKETS_ENDPOINT, ticketData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Mettre à jour un ticket
    update: (ticketData: UpdateTicketDTO) => api.patch(TICKETS_ENDPOINT, ticketData, {
        headers: { 'Content-Type': 'application/json' }
    }),
    
    // Supprimer un ticket (soft delete)
    delete: (id: string) => api.delete(`${TICKETS_ENDPOINT}/${id}`),
    
    // Scanner un ticket (QR code)
    scanTicket: (code: string) => api.post(`${TICKETS_ENDPOINT}/scan`, { code }),
    
    // Rechercher des tickets
    search: (query: string) => api.get(`${TICKETS_ENDPOINT}/search?q=${query}`),
};