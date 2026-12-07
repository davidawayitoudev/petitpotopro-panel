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
  hasActiveOwner?: boolean;
  tournois?: Tournoi[];
  membershipRole?: OrganizationRole;
  offer?: OrganizationOffer;
}

export type OrganizationOffer = 'FREE' | 'STANDARD' | 'VIP';

export interface CreateOrganizationDTO {
  name: string;
  slug: string;
  description?: string;
  logo?: File;
}

export interface UpdateOrganizationDTO {
  name: string;
  slug: string;
  description?: string;
  logo?: File;
}

export interface OrganizationMember {
  id: string;
  role: OrganizationRole;
  isActive: boolean;
  createdAt: string;
  account?: {
    id: string;
    email: string;
    firstname?: string;
    lastname?: string;
    phone?: string;
    avatar?: string;
  };
}

export type AssignOrganizationOwnerInput =
  | { email: string }
  | {
      newAccount: {
        firstname: string;
        lastname: string;
        email: string;
        phone?: string;
        password?: string;
      };
    };

export interface AssignOrganizationOwnerResponse {
  organizationId: string;
  member: {
    id: string;
    role: 'OWNER';
    isActive: boolean;
  };
  account: {
    id: string;
    firstname: string;
    lastname: string;
    email: string;
    phone: string | null;
  };
  credentials?: {
    password: string;
  };
}

export type OrganizationRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'STAFF';

export type AddOrganizationMemberInput = {
  email: string;
  role: Exclude<OrganizationRole, 'OWNER'>;
};

export type UpdateOrganizationMemberInput = {
  role: Exclude<OrganizationRole, 'OWNER'>;
};

export interface OrganizationBalance {
  organizationId: string;
  totalBalance: number;
}
