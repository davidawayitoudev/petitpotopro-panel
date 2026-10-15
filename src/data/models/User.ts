// data/models/User.ts
export enum SexEnum {
    MALE = 'MALE',
    FEMALE = 'FEMALE',
    OTHER = 'OTHER'
}

export interface User {
    id: string;
    firstname: string;
    lastname: string;
    email?: string;
    phone: string;
    solde: number;
    sex?: SexEnum;
    country?: string;
    isActivated: boolean;
    isBlocked?: boolean;
    role?: string;
    organizationId?: string;
    organization?: { id: string; name?: string };
    status?: string;
    password: string;
    askForReset: boolean;
    avatar?: string;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
}

// Interface pour l'affichage avec propriétés calculées
export interface UserDisplay extends User {
    nomComplet: string;
    initiales: string;
    avatarUrl: string;
    soldeFormatted: string;
    statusLabel: string;
    statusColor: string;
}

// Fonction pour transformer un utilisateur API en format d'affichage
export const transformUserForDisplay = (user: User): UserDisplay => {
    const blocked = user.isBlocked === true || user.status?.toLowerCase() === 'blocked';
    const getInitiales = (firstname: string, lastname: string): string => {
        return `${firstname.charAt(0)}${lastname.charAt(0)}`.toUpperCase();
    };

    const formatSolde = (solde: number): string => {
        return solde.toLocaleString('fr-FR') + ' FCFA';
    };

    const getStatusLabel = (isActivated: boolean, askForReset: boolean, isBlocked?: boolean): string => {
        if (isBlocked) return 'Bloqué';
        if (!isActivated) return 'Inactif';
        if (askForReset) return 'Reset demandé';
        return 'Actif';
    };

    const getStatusColor = (isActivated: boolean, askForReset: boolean, isBlocked?: boolean): string => {
        if (isBlocked) return 'bg-red-100 text-red-700 border-red-200';
        if (!isActivated) return 'bg-gray-100 text-gray-600 border-gray-200';
        if (askForReset) return 'bg-yellow-100 text-yellow-600 border-yellow-200';
        return 'bg-green-100 text-green-600 border-green-200';
    };

    return {
        ...user,
        nomComplet: `${user.firstname} ${user.lastname}`,
        initiales: getInitiales(user.firstname, user.lastname),
        avatarUrl: user.avatar ? `/uploads/files/${user.avatar}` : '/default-avatar.png',
        soldeFormatted: formatSolde(user.solde || 0),
        isBlocked: blocked,
        organizationId: user.organizationId ?? user.organization?.id,
        statusLabel: getStatusLabel(user.isActivated, user.askForReset, blocked),
        statusColor: getStatusColor(user.isActivated, user.askForReset, blocked),
    };
};

// DTO pour la création d'un utilisateur (inscription)
export interface RegisterUserDTO {
    firstname: string;
    lastname: string;
    phone: string;
    password: string;
    confirmPass: string;
    email?: string;
    sex?: SexEnum;
    country?: string;
    avatar?: File;
}

// DTO pour la création d'un utilisateur par admin
export interface CreateUserDTO {
    firstname: string;
    lastname: string;
    phone: string;
    email?: string;
    sex?: SexEnum;
    country?: string;
    password?: string;
    avatar?: File;
}

// DTO pour la mise à jour d'un utilisateur
export interface UpdateUserDTO {
    id: string;
    firstname?: string;
    lastname?: string;
    phone?: string;
    email?: string;
    sex?: SexEnum;
    country?: string;
    avatar?: File;
}

// DTO pour la connexion
export interface LoginDTO {
    phone: string;
    password: string;
}

// DTO pour la demande de réinitialisation
export interface ForgotPasswordDTO {
    email?: string;
}

// DTO pour la réinitialisation avec OTP
export interface ResetPasswordDTO {
    email?: string;
    phone?: string;
    password: string;
    otpCode: string;
}

// DTO pour le changement de mot de passe
export interface ChangePasswordDTO {
    id: string;
    oldpass: string;
    newpass: string;
    confirm: string;
}

// DTO pour la réinitialisation (admin)
export interface ReinitialisePasswordDTO {
    email: string;
    password: string;
    confirm: string;
}