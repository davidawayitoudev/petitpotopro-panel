// data/models/Organization.ts
import { Tournoi } from './Tournoi';

export interface Organization {
  id: string;
  name: string;
  slug?: string;
  logo?: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  status?: string;
  isSuspended?: boolean;
  createdAt: string;
  updatedAt: string;
  membersCount?: number;
  tournoisCount?: number;
  tournois?: Tournoi[];
  membershipRole?: OrganizationRole;
}

export interface CreateOrganizationDTO {
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
}

export interface UpdateOrganizationDTO {
  name?: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  status?: string;
}

export interface OrganizationMember {
  id: string;
  organizationId: string;
  accountId: string;
  role: OrganizationRole;
  createdAt: string;
  updatedAt: string;
  account?: {
    id: string;
    email: string;
    nom?: string;
    firstname?: string;
    lastname?: string;
    phone?: string;
    avatar?: string;
  };
}

export type OrganizationRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';

export type AddOrganizationMemberInput = {
  accountId: string;
  role: Exclude<OrganizationRole, 'OWNER'>;
};

export interface OrganizationAccountTreasury {
  tresorerie: number | string;
  expositionOuverte: number | string;
  disponible: number | string;
}
