// data/models/Poule.ts
import { Team } from "./Team";
import { Match } from "./Match";

export interface Poule {
  id: string;
  name: string;
  equipes: Team[]; // Maintenant c'est directement Team[], pas string[] | any[]
  matches?: Match[];
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

// Interface pour l'affichage avec propriétés calculées
export interface PouleDisplay extends Poule {
  equipesCount: number;
  matchesCount: number;
  equipeNames: string[]; // Plus besoin de le rendre optionnel
  classement?: ClassementEntry[];
}

export interface ClassementEntry {
  equipeId: string;
  equipeNom: string;
  points: number;
  matchsJoues: number;
  victoires: number;
  nuls: number;
  defaites: number;
  butsPour: number;
  butsContre: number;
  difference: number;
}

// Fonction pour transformer une poule API en format d'affichage
export const transformPouleForDisplay = (poule: Poule): PouleDisplay => {
  return {
    ...poule,
    equipesCount: poule.equipes.length,
    matchesCount: poule.matches?.length || 0,
    equipeNames: poule.equipes.map(equipe => equipe.name || 'Équipe'),
  };
};

// DTO pour la création d'une poule
export interface CreatePouleDTO {
  name: string;
  equipes: string[]; // IDs des équipes
}

// DTO pour la mise à jour d'une poule
export interface UpdatePouleDTO extends Partial<CreatePouleDTO> {
  id: string;
}