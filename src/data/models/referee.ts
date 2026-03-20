import { RoleArbitre } from "../enum/role-arbitre";

export interface Referee {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  role: RoleArbitre;
  matchs?: any[]; // Pour stocker les matchs de l'arbitre
  deleteDate: string | null;
}

// Interface pour l'affichage avec propriétés calculées
export interface RefereeDisplay extends Referee {
  nomComplet: string;
  initiales: string;
  avatarUrl: string;
  matchsCount: number;
  roleLabel: string;
}

// Fonction pour transformer un arbitre API en format d'affichage
export const transformRefereeForDisplay = (referee: Referee): RefereeDisplay => {
  // Fonction pour obtenir le libellé du rôle en français
  const getRoleLabel = (role: RoleArbitre): string => {
    const roleLabels: Record<RoleArbitre, string> = {
      [RoleArbitre.PRINCIPAL]: 'Principal',
      [RoleArbitre.VAR]: 'VAR',
      [RoleArbitre.TOUCHE]: 'TOUCHE',
    };
    return roleLabels[role] || role;
  };

  // Calculer les initiales à partir du nom
  const getInitiales = (name: string): string => {
    return name
      .split(' ')
      .map(part => part.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return {
    ...referee,
    nomComplet: referee.name,
    initiales: getInitiales(referee.name),
    avatarUrl: referee.avatar,
    matchsCount: referee.matchs?.length || 0,
    roleLabel: getRoleLabel(referee.role),
  };
};

// DTO pour la création d'un arbitre
export interface CreateRefereeDTO {
  name: string;
  phone: string;
  role?: RoleArbitre;
  avatar?: File;
}

// DTO pour la mise à jour d'un arbitre
export interface UpdateRefereeDTO extends Partial<CreateRefereeDTO> {
  id: string;
}