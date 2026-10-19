// data/models/Admin.ts
export interface Admin {
    id: string;
    nom: string;
    email: string;
    password: string;
    transactions?: unknown[];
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
    const nom = typeof admin.nom === 'string' ? admin.nom.trim() : '';
    const email = typeof admin.email === 'string' ? admin.email.trim() : '';

    const getInitiales = (name: string): string => {
        return name
            .split(' ')
            .filter(Boolean)
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase()
            .substring(0, 2) || 'AD';
    };

    const maskEmail = (address: string): string => {
        const [localPart, domain] = address.split('@');
        if (!localPart || !domain || localPart.length <= 2) return address || '—';
        const maskedLocal = localPart.charAt(0) + '***' + localPart.charAt(localPart.length - 1);
        return `${maskedLocal}@${domain}`;
    };

    return {
        ...admin,
        nom: nom || 'Administrateur',
        email,
        nomComplet: nom || 'Administrateur',
        initiales: getInitiales(nom),
        transactionsCount: admin.transactions?.length || 0,
        emailMasked: maskEmail(email),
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