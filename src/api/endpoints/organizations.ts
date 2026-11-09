// api/endpoints/organizations.ts
import api from '../config/axios';
import {
  AddOrganizationMemberInput,
  CreateOrganizationDTO,
  UpdateOrganizationMemberInput,
} from '@/data/models/Organization';
import { CreateTournoiDTO, UpdateTournoiDTO } from '@/data/models/Tournoi';

const ORG_ENDPOINT = '/organizations';

export const organizationEndpoints = {
  // Liste toutes les organisations
  getAll: () => api.get(ORG_ENDPOINT),

  // Liste les organisations de l'utilisateur connecté
  getMine: () => api.get(`${ORG_ENDPOINT}/mine`),

  // Détails d'une organisation
  getById: (id: string) => api.get(`${ORG_ENDPOINT}/${id}`),

  // Créer une organisation
  create: (data: CreateOrganizationDTO) => api.post(ORG_ENDPOINT, data),

  // Membres d'une organisation
  getMembers: (orgId: string) => api.get(`${ORG_ENDPOINT}/${orgId}/members`),

  // Ajouter un membre à l'organisation
  addMember: (orgId: string, memberData: AddOrganizationMemberInput) =>
    api.post(`${ORG_ENDPOINT}/${orgId}/members`, memberData),
  updateMember: (orgId: string, memberId: string, data: UpdateOrganizationMemberInput) =>
    api.patch(`${ORG_ENDPOINT}/${orgId}/members/${memberId}`, data),
  deactivateMember: (orgId: string, memberId: string) =>
    api.delete(`${ORG_ENDPOINT}/${orgId}/members/${memberId}`),

  // Tournois rattachés à une organisation
  getTournois: (orgId: string) => api.get(`${ORG_ENDPOINT}/${orgId}/tournois`),
  // Créer un tournoi pour une organisation
  createTournoi: (orgId: string, tournoiData: CreateTournoiDTO) =>
    api.post(`${ORG_ENDPOINT}/${orgId}/tournois`, tournoiData),

  // Modifier un tournoi dans une organisation
  updateTournoi: (orgId: string, tournoiId: string, tournoiData: UpdateTournoiDTO) =>
    api.patch(`${ORG_ENDPOINT}/${orgId}/tournois/${tournoiId}`, tournoiData),
  updateTournoiStatus: (orgId: string, tournoiId: string, status: 'ACTIVE' | 'SUSPENDED') =>
    api.patch(`${ORG_ENDPOINT}/${orgId}/tournois/${tournoiId}/status`, { status }),
  deleteTournoi: (orgId: string, tournoiId: string) =>
    api.delete(`${ORG_ENDPOINT}/${orgId}/tournois/${tournoiId}`),

  // Solde de l'organisation
  getBalance: (orgId: string) => api.get(`${ORG_ENDPOINT}/${orgId}/balance`),
};
