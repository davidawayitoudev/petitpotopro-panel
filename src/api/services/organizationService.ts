// api/services/organizationService.ts
import axios from 'axios';
import {
  AddOrganizationMemberInput,
  Organization,
  CreateOrganizationDTO,
  OrganizationMember,
  OrganizationBalance,
  UpdateOrganizationMemberInput,
} from '@/data/models/Organization';
import { CreateTournoiDTO, Tournoi, UpdateTournoiDTO } from '@/data/models/Tournoi';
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
      const response = await organizationEndpoints.create(data);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur création organisation:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors de la création de l\'organisation'));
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

  async getOrganizationTournois(orgId: string): Promise<Tournoi[]> {
    try {
      const response = await organizationEndpoints.getTournois(orgId);
      return response.data.data || response.data;
    } catch (error: unknown) {
      console.error('Erreur chargement tournois de l\'organisation:', error);
      throw new Error(getApiErrorMessage(error, 'Erreur lors du chargement des tournois'));
    }
  }

  async createTournoi(orgId: string, tournoiData: CreateTournoiDTO): Promise<Tournoi> {
    try {
      const response = await organizationEndpoints.createTournoi(orgId, tournoiData);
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
