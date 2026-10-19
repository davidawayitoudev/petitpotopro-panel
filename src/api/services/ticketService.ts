// api/services/ticketService.ts
import { 
    Ticket, TicketDisplay, transformTicketForDisplay, 
    CreateTicketDTO, UpdateTicketDTO,
    TicketType, TicketDuration, TicketState 
} from '@/data/models/Ticket';
import axios from 'axios';
import { ticketEndpoints } from '../endpoints/tickets';
import { fetchAllPaginatedItems, mapPaginatedResponse, PaginatedResponse, PaginationQuery } from '@/data/models/Pagination';

class TicketService {
    async getTicketsPage(query: PaginationQuery): Promise<PaginatedResponse<TicketDisplay>> {
        try {
            const response = await ticketEndpoints.getAll(query);
            return mapPaginatedResponse(
                response.data,
                transformTicketForDisplay,
            );
        } catch (error) {
            console.error('Erreur chargement paginé des tickets:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des tickets');
            }
            throw error;
        }
    }

    // ============================================
    // GESTION DES TICKETS
    // ============================================
    
    // Récupérer tous les tickets
    async getAllTickets(): Promise<TicketDisplay[]> {
        try {
            return await fetchAllPaginatedItems(
                async (query) => (await ticketEndpoints.getAll(query)).data,
                transformTicketForDisplay,
            );
        } catch (error) {
            console.error('Erreur détaillée:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement des tickets');
            }
            throw error;
        }
    }

    // Créer un ticket
    async createTicket(data: CreateTicketDTO): Promise<Ticket> {
        try {
            console.log('Creating ticket with data:', data);

            const response = await ticketEndpoints.create(data);
            console.log('Create response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur création ticket:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la création');
            }
            throw error;
        }
    }

    // Mettre à jour un ticket
    async updateTicket(data: UpdateTicketDTO): Promise<Ticket> {
        try {
            console.log('Updating ticket with data:', data);

            const response = await ticketEndpoints.update(data);
            console.log('Update response:', response.data);
            
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur modification ticket:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la modification');
            }
            throw error;
        }
    }

    // Supprimer un ticket (soft delete)
    async deleteTicket(id: string): Promise<void> {
        try {
            console.log('Deleting ticket:', id);
            const response = await ticketEndpoints.delete(id);
            console.log('Delete response:', response.data);
        } catch (error) {
            console.error('Erreur suppression ticket:', error);
            if (axios.isAxiosError(error)) {
                console.error('Status:', error.response?.status);
                console.error('Data:', error.response?.data);
                throw new Error(error.response?.data?.message || 'Erreur lors de la suppression');
            }
            throw error;
        }
    }

    // Récupérer un ticket par ID
    async getTicketById(id: string): Promise<TicketDisplay> {
        try {
            const response = await ticketEndpoints.getById(id);
            const ticket = response.data.data || response.data;
            return transformTicketForDisplay(ticket);
        } catch (error) {
            console.error('Erreur chargement ticket:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Erreur lors du chargement du ticket');
            }
            throw error;
        }
    }

    // Récupérer les tickets d'un utilisateur
    async getUserTickets(userId: string): Promise<TicketDisplay[]> {
        try {
            const response = await ticketEndpoints.getUserTickets(userId);
            const tickets = response.data.data || response.data;
            return tickets.map((ticket: Ticket) => transformTicketForDisplay(ticket));
        } catch (error) {
            console.error('Erreur chargement tickets utilisateur:', error);
            throw error;
        }
    }

    // Scanner un ticket
    async scanTicket(code: string): Promise<{ ticket: Ticket; message: string }> {
        try {
            const response = await ticketEndpoints.scanTicket(code);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur scan ticket:', error);
            if (axios.isAxiosError(error)) {
                throw new Error(error.response?.data?.message || 'Ticket invalide');
            }
            throw error;
        }
    }

    // Valider un ticket
    async validateTicket(id: string): Promise<Ticket> {
        try {
            const response = await ticketEndpoints.validateTicket(id);
            return response.data.data || response.data;
        } catch (error) {
            console.error('Erreur validation ticket:', error);
            throw error;
        }
    }

    // Rechercher des tickets
    async searchTickets(query: string): Promise<TicketDisplay[]> {
        try {
            const response = await ticketEndpoints.search(query);
            const tickets = response.data.data || response.data;
            return tickets.map((ticket: Ticket) => transformTicketForDisplay(ticket));
        } catch (error) {
            console.error('Erreur recherche tickets:', error);
            throw error;
        }
    }

    // ============================================
    // STATISTIQUES
    // ============================================

    // Calculer les statistiques globales des tickets
    calculateGlobalStats(tickets: TicketDisplay[]) {
        const totalTickets = tickets.length;
        
        // Tickets par type
        const standardTickets = tickets.filter(t => t.type === TicketType.STANDARD).length;
        const vipTickets = tickets.filter(t => t.type === TicketType.VIP).length;
        
        // Tickets par durée
        const simpleTickets = tickets.filter(t => t.duree === TicketDuration.SIMPLE).length;
        const phasePouleTickets = tickets.filter(t => t.duree === TicketDuration.PHASE_POULE).length;
        const tournoiCompletTickets = tickets.filter(t => t.duree === TicketDuration.TOURNOI_COMPLET).length;
        
        // Tickets par état
        const valideTickets = tickets.filter(t => t.etat === TicketState.VALIDE).length;
        const utiliseTickets = tickets.filter(t => t.etat === TicketState.UTILISER).length;
        const supprimeTickets = tickets.filter(t => t.etat === TicketState.SUPPRIMER).length;
        
        // Montants
        const totalAmount = tickets.reduce((sum, t) => sum + t.amount, 0);
        const averageAmount = totalTickets > 0 ? totalAmount / totalTickets : 0;
        
        // Ticket le plus cher
        const mostExpensiveTicket = tickets.reduce((most, current) => 
            !most || current.amount > most.amount ? current : most
        , null as TicketDisplay | null);

        return {
            totalTickets,
            standardTickets,
            vipTickets,
            simpleTickets,
            phasePouleTickets,
            tournoiCompletTickets,
            valideTickets,
            utiliseTickets,
            supprimeTickets,
            totalAmount,
            averageAmount: averageAmount.toFixed(2),
            mostExpensiveTicket,
            standardPercentage: totalTickets > 0 ? ((standardTickets / totalTickets) * 100).toFixed(1) : "0",
            vipPercentage: totalTickets > 0 ? ((vipTickets / totalTickets) * 100).toFixed(1) : "0"
        };
    }

    // Valider les données avant envoi
    validateTicketData(data: Partial<CreateTicketDTO>): string[] {
        const errors: string[] = [];
        
        if (!data.type) {
            errors.push('Le type de ticket est requis');
        }
        
        if (!data.duree) {
            errors.push('La durée du ticket est requise');
        }
        
        if (!data.etat) {
            errors.push('L\'état du ticket est requis');
        }
        
        if (!data.user) {
            errors.push('L\'utilisateur est requis');
        }
        
        if (!data.amount || data.amount <= 0) {
            errors.push('Le montant doit être supérieur à 0');
        }
        
        if (!data.date) {
            errors.push('La date d\'achat est requise');
        }
        
        return errors;
    }
}

export default new TicketService();