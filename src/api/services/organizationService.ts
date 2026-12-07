// api/services/organizationService.ts
import axios from 'axios';
import {
  AddOrganizationMemberInput,
  AssignOrganizationOwnerInput,
  AssignOrganizationOwnerResponse,
  Organization,
  CreateOrganizationDTO,
  OrganizationMember,
  OrganizationBalance,
  OrganizationOffer,
  UpdateOrganizationDTO,
  UpdateOrganizationMemberInput,
} from '@/data/models/Organization';
import { CreateOrganizationTournoiDTO, Tournoi, UpdateTournoiDTO } from '@/data/models/Tournoi';
import { organizationEndpoints } from '../endpoints/organizations';

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (!axios.isAxiosError<{ message?: string | string[] }>(error)) return fallback;
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  return typeof message === 'string' ? message : fallback;
};

class OrganizationService {
  async getAllOrganizations(): Promise<Organization[]> {
    try {
      const response = await organizationEndpoints.getAll();
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur chargement organisations:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement des organisations'));
    }
  }

  async getMyOrganizations(): Promise<Organization[]> {
    try {
      const response = await organizationEndpoints.getMine();
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur chargement mes organisations:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement de vos organisations'));
    }
  }

  async getOrganizationById(id: string): Promise<Organization> {
    try {
      const response = await organizationEndpoints.getById(id);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur chargement organisation:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement de l\'organisation'));
    }
  }

  async createOrganization(data: CreateOrganizationDTO): Promise<Organization> {
    try {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('slug', data.slug);
      if (data.description) formData.append('description', data.description);
      if (data.logo) formData.append('logo', data.logo);
      const response = await organizationEndpoints.create(formData);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur création organisation:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la création de l\'organisation'));
    }
  }

  async updateOrganization(id: string, data: UpdateOrganizationDTO): Promise<Organization> {
    try {
      const formData = new FormData();
      formData.append('name', data.name);
      formData.append('slug', data.slug);
      formData.append('description', data.description ?? '');
      if (data.logo) formData.append('logo', data.logo);
      const response = await organizationEndpoints.update(id, formData);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la modification de l’organisation'));
    }
  }

  async getOrganizationOffer(orgId: string): Promise<{ organizationId: string; offer: OrganizationOffer }> {
    try {
      const response = await organizationEndpoints.getOffer(orgId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement de l’offre'));
    }
  }

  async updateOrganizationOffer(orgId: string, offer: OrganizationOffer): Promise<{ organizationId: string; offer: OrganizationOffer }> {
    try {
      const response = await organizationEndpoints.updateOffer(orgId, offer);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors du changement d’offre'));
    }
  }

  async assignOrganizationOwner(
    orgId: string,
    data: AssignOrganizationOwnerInput,
  ): Promise<AssignOrganizationOwnerResponse> {
    try {
      const response = await organizationEndpoints.assignOwner(orgId, data);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur association du propriétaire:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors de l’association du propriétaire'));
    }
  }

  async getOrganizationMembers(orgId: string): Promise<OrganizationMember[]> {
    try {
      const response = await organizationEndpoints.getMembers(orgId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur chargement membres:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement des membres'));
    }
  }

  async addMember(orgId: string, data: AddOrganizationMemberInput): Promise<OrganizationMember> {
    try {
      const response = await organizationEndpoints.addMember(orgId, data);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de l\'ajout du membre'));
    }
  }

  async updateMember(
    orgId: string,
    memberId: string,
    data: UpdateOrganizationMemberInput,
  ): Promise<OrganizationMember> {
    try {
      const response = await organizationEndpoints.updateMember(orgId, memberId, data);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la modification du membre'));
    }
  }

  async deactivateMember(orgId: string, memberId: string): Promise<void> {
    try {
      await organizationEndpoints.deactivateMember(orgId, memberId);
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la désactivation du membre'));
    }
  }

  async reactivateMember(orgId: string, memberId: string): Promise<OrganizationMember> {
    try {
      const response = await organizationEndpoints.reactivateMember(orgId, memberId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la réactivation du membre'));
    }
  }

  async getOrganizationTournois(orgId: string): Promise<Tournoi[]> {
    try {
      const response = await organizationEndpoints.getTournois(orgId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur chargement tournois de l\'organisation:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement des tournois'));
    }
  }

  async createTournoi(orgId: string, tournoiData: CreateOrganizationTournoiDTO): Promise<Tournoi> {
    try {
      const formData = new FormData();
      formData.append('name', tournoiData.name);
      if (tournoiData.editionName) formData.append('editionName', tournoiData.editionName);
      if (tournoiData.edition !== undefined) formData.append('edition', String(tournoiData.edition));
      if (tournoiData.ticketsEnabled !== undefined) {
        formData.append('ticketsEnabled', String(tournoiData.ticketsEnabled));
      }
      if (tournoiData.bettingEnabled !== undefined) {
        formData.append('bettingEnabled', String(tournoiData.bettingEnabled));
      }
      if (tournoiData.slug) formData.append('slug', tournoiData.slug);
      if (tournoiData.logo) formData.append('logo', tournoiData.logo);
      const response = await organizationEndpoints.createTournoi(orgId, formData);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la création du tournoi'));
    }
  }

  async updateTournoi(orgId: string, tournoiId: string, tournoiData: UpdateTournoiDTO): Promise<Tournoi> {
    try {
      const response = await organizationEndpoints.updateTournoi(orgId, tournoiId, tournoiData);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la mise à jour du tournoi'));
    }
  }

  async updateOrganizationTournoiStatus(
    orgId: string,
    tournoiId: string,
    status: 'ACTIVE' | 'SUSPENDED',
  ): Promise<Tournoi> {
    try {
      const response = await organizationEndpoints.updateTournoiStatus(orgId, tournoiId, status);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors du changement de statut du tournoi'));
    }
  }

  async deleteOrganizationTournoi(orgId: string, tournoiId: string): Promise<void> {
    try {
      await organizationEndpoints.deleteTournoi(orgId, tournoiId);
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la suppression du tournoi'));
    }
  }

  async getOrganizationBalance(orgId: string): Promise<OrganizationBalance> {
    try {
      const response = await organizationEndpoints.getBalance(orgId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement du solde'));
    }
  }
}

export default new OrganizationService();
