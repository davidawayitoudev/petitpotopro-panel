// data/models/Admin.ts
export interface Admin {
    id: string;
    nom: string;
    email: string;
    password: string;
    transactions?: any[];
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
}

// Interface pour l'affichage avec propriétés calculées
export interface AdminDisplay extends Admin {
    nomComplet: string;
    initiales: string;
    transactionsCount: number;
    emailMasked: string;
}

// Fonction pour transformer un admin API en format d'affichage
export const transformAdminForDisplay = (admin: Admin): AdminDisplay => {
    const getInitiales = (nom: string): string => {
        return nom
            .split(' ')
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase()
            .substring(0, 2);
    };

    const maskEmail = (email: string): string => {
        const [localPart, domain] = email.split('@');
        if (localPart.length <= 2) return email;
        const maskedLocal = localPart.charAt(0) + '***' + localPart.charAt(localPart.length - 1);
        return `${maskedLocal}@${domain}`;
    };

    return {
        ...admin,
        nomComplet: admin.nom,
        initiales: getInitiales(admin.nom),
        transactionsCount: admin.transactions?.length || 0,
        emailMasked: maskEmail(admin.email),
    };
};

// DTO pour la création d'un admin
export interface CreateAdminDTO {
    nom?: string;
    email: string;
    password: string;
}

// DTO pour la mise à jour d'un admin
export interface UpdateAdminDTO {
    id: string;
    nom?: string;
    email?: string;
    password?: string;
}

// DTO pour la connexion admin
export interface AdminLoginDTO {
    email: string;
    password: string;
}


export interface ChangeAdminPasswordDTO {
  id: string;
  oldPassword?: string;
  newPassword: string;
}