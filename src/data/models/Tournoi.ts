// data/models/Tournoi.ts
export interface Tournoi {
  id: string;
  name: string;
  slug?: string;
  editionName?: string;
  edition?: number;
  annee?: Date | string;
  logo?: string;
  organizationId?: string;
  organization?: {
    id: string;
    name: string;
    slug?: string;
    logo?: string;
  };
  logoUrl?: string;
  status?: string;
  startDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTournoiDTO {
  name: string;
  editionName: string;
  edition?: number;
  annee?: string;
  logo?: File;
}

export interface CreateOrganizationTournoiDTO {
  name: string;
  editionName?: string;
  edition?: number;
  ticketsEnabled?: boolean;
  bettingEnabled?: boolean;
  slug?: string;
  logo?: File;
}

export interface UpdateTournoiDTO {
  id: string;
  name?: string;
  editionName?: string;
  edition?: number;
  annee?: string;
  organizationId?: string;
  logoUrl?: string;
  status?: string;
}

export interface TournoiDisplay extends Tournoi {
  editionDisplay: string;
}

export interface TournamentMember {
  id: string;
  tournoiId: string;
  accountId: string;
  role: string; // "ADMIN" | "ORGANIZER" | "STAFF" | "REFEREE" | etc.
  status?: string;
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

export interface CreateTournamentMemberDTO {
  accountId: string;
  role: string;
  status?: string;
}

export interface UpdateTournamentMemberDTO {
  role?: string;
  status?: string;
}