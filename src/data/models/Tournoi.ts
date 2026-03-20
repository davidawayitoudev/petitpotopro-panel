// data/models/Tournoi.ts
export interface Tournoi {
  id: string;
  name: string;
  editionName?: string;
  edition?: number;
  annee?: Date;
  logo?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TournoiDisplay extends Tournoi {
  editionDisplay: string;
  anneeDisplay: string;
  logoUrl?: string;
}

export interface CreateTournoiDTO {
  name: string;
  editionName?: string;
  edition?: number;
  annee?: Date;
  logo?: File;
}

export interface UpdateTournoiDTO extends Partial<CreateTournoiDTO> {
  id: string;
}