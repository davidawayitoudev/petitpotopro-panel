import { Player } from "./Player";

// data/models/Team.ts
export interface Team {
  id: string;
  name: string;
  coach: string;
  commune: string;
  points: number;
  matchJoues: number;
  butMarques: number;
  butConcedes: number;
  logo: string;
  players?: Player[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

// Interface pour l'affichage avec propriétés calculées
export interface TeamDisplay extends Team {
  difference: number;
  logoUrl: string;
  form?: string[];
  players?: Player[];
  victoires?: number;
}

// Fonction pour transformer une équipe API en format d'affichage
export const transformTeamForDisplay = (team: any): TeamDisplay => {
  return {
    ...team,
    // Mapper deleted_at (API snake_case) vers deletedAt (TypeScript camelCase)
    deletedAt: team.deleted_at || team.deletedAt || null,
    difference: team.butMarques - team.butConcedes,
    logoUrl: team.logo ? `/uploads/files/${team.logo}` : '/default-team-logo.png',
    form: generateRandomForm(), // À remplacer par les vraies données quand disponibles
  };
};

// Fonction utilitaire pour générer une forme aléatoire (temporaire)
const generateRandomForm = (): string[] => {
  const results = ['V', 'N', 'D'];
  return Array.from({ length: 5 }, () => results[Math.floor(Math.random() * results.length)]);
};


export interface CreateTeamPlayerInput {
  name: string;
}

export interface CreateTeamDTO {
  name: string;
  coach?: string;
  commune?: string;
  joueurs?: CreateTeamPlayerInput[];
  points?: number;
  matchJoues?: number;
  butMarques?: number;
  butConcedes?: number;
  logo?: File;
}

export interface UpdateTeamDTO extends Partial<CreateTeamDTO> {
  id: string;
}