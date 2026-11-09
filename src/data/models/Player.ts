// data/models/Player.ts
export interface Player {
  id: string;
  name: string;
  firstname?: string;
  lastname?: string;
  licenceNo?: string;
  age: number;
  phone: string;
  buts: number;
  passes: number;
  avatar?: string;
  team: {
    id: string;
    name: string;
    logo?: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

// Interface pour l'affichage
export interface PlayerDisplay extends Player {
  fullName: string;
  totalContributions: number;
  teamName: string;
  avatarUrl?: string;
}

// Fonction pour transformer un joueur API en format d'affichage
export const transformPlayerForDisplay = (player: Player): PlayerDisplay => {
  const safeName = player?.name || 'Joueur';
  return {
    ...player,
    name: safeName,
    fullName: safeName,
    totalContributions: (player?.buts || 0) + (player?.passes || 0),
    teamName: player?.team?.name || 'Sans équipe',
    avatarUrl: player?.avatar ? `/uploads/${player.avatar}` : undefined,
  };
};

// DTO pour la création (correspond au PlayerAccoutDTO)
export interface CreatePlayerDTO {
  name: string;
  age?: number;
  phone?: string;
  buts?: number;
  passes?: number;
  team: string; // ID de l'équipe
  avatar?: File;
}

// DTO pour la mise à jour
export interface UpdatePlayerDTO extends Partial<CreatePlayerDTO> {
  id: string;
}