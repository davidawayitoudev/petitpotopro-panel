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
  photoUrl?: string;
  team: {
    id: string;
    name: string;
    logo?: string;
  } | null;
  inscriptions?: PlayerTeamRegistration[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface PlayerTeamRegistration {
  id: string;
  buts?: number;
  passes?: number;
  numeroMaillot?: number;
  poste?: string;
  player?: Partial<Player>;
  team?: {
    id: string;
    name?: string;
    logo?: string;
    tournoi?: { id: string; name?: string } | null;
  } | null;
}

export interface PlayerCareerStats {
  buts: number;
  passes: number;
  teamCount: number;
}

export const getPlayerCareerStats = (
  player: Pick<Player, 'inscriptions' | 'buts' | 'passes' | 'team'>,
): PlayerCareerStats => {
  const registrations = player.inscriptions ?? [];
  return {
    buts: registrations.length
      ? registrations.reduce((sum, registration) => sum + Number(registration.buts ?? 0), 0)
      : Number(player.buts ?? 0),
    passes: registrations.length
      ? registrations.reduce((sum, registration) => sum + Number(registration.passes ?? 0), 0)
      : Number(player.passes ?? 0),
    teamCount: new Set(
      registrations
        .map((registration) => registration.team?.id)
        .filter((teamId): teamId is string => Boolean(teamId)),
    ).size || (!player.inscriptions && player.team?.id ? 1 : 0),
  };
};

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

export interface CreateTournamentPlayerInput {
  name: string;
  age?: number;
  phone?: string;
  numeroMaillot?: number;
  poste?: string;
  statut?: string;
}
