// data/models/Tournoi.ts
export interface Tournoi {
  id: string;
  name: string;
  editionName?: string;
  edition?: number;
  annee?: Date | string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTournoiDTO {
  name: string;
  editionName?: string;
  edition?: number;
}

export interface UpdateTournoiDTO {
  id: string;
  name?: string;
  editionName?: string;
  edition?: number;
}

export interface TournoiDisplay extends Tournoi {
  editionDisplay: string;
}