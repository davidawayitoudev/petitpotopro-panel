// data/models/Transaction.ts
export enum TransactionType {
    DEPOT = 'DEPOT',
    RETRAIT = 'RETRAIT'
}

export interface Transaction {
    id: string;
    amount: number;
    frais: number;
    type: TransactionType;
    admin: string | { id?: string; nom?: string; firstname?: string; lastname?: string; name?: string; email?: string } | null;
    adminId?: string;
    phone: string;
    user?: string | { id?: string; firstname?: string; lastname?: string; nomComplet?: string; phone?: string; email?: string } | null;
    userId?: string;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string | null;
}

// Interface pour l'affichage avec propriétés calculées
export interface TransactionDisplay extends Transaction {
    montantTotal: number;
    typeLabel: string;
    typeColor: string;
    dateFormatted: string;
    adminName: string;
    adminEmail: string;
    userFullName: string;
    userPhone: string;
    userEmail?: string;
}

// Fonction pour transformer une transaction API en format d'affichage
export const transformTransactionForDisplay = (transaction: Transaction): TransactionDisplay => {
    const getTypeLabel = (type: TransactionType): string => {
        const labels: Record<TransactionType, string> = {
            [TransactionType.DEPOT]: 'Dépôt',
            [TransactionType.RETRAIT]: 'Retrait'
        };
        return labels[type] || type;
    };

    const getTypeColor = (type: TransactionType): string => {
        const colors: Record<TransactionType, string> = {
            [TransactionType.DEPOT]: 'bg-green-100 text-green-600 border-green-200',
            [TransactionType.RETRAIT]: 'bg-red-100 text-red-600 border-red-200'
        };
        return colors[type] || 'bg-gray-100 text-gray-600 border-gray-200';
    };

    const formatDate = (date?: string): string => {
        if (!date) return 'Date inconnue';
        return new Date(date).toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Extraire les infos de l'admin
    let adminName = 'Admin inconnu';
    let adminEmail = '';
    if (transaction.admin && typeof transaction.admin === 'object') {
        adminName = transaction.admin.nom
            || [transaction.admin.firstname, transaction.admin.lastname].filter(Boolean).join(' ').trim()
            || transaction.admin.name
            || 'Admin inconnu';
        adminEmail = transaction.admin.email || '';
    }

    // Extraire les infos de l'utilisateur
    let userFullName = '';
    let userPhone = '';
    let userEmail = '';
    if (transaction.user && typeof transaction.user === 'object') {
        userFullName = transaction.user.nomComplet
            || `${transaction.user.firstname || ''} ${transaction.user.lastname || ''}`.trim()
            || 'Utilisateur inconnu';
        userPhone = transaction.user.phone || '';
        userEmail = transaction.user.email || '';
    } else if (transaction.user && typeof transaction.user === 'string') {
        userFullName = 'Utilisateur inconnu';
    }

    return {
        ...transaction,
        montantTotal: transaction.amount + (transaction.frais || 0),
        typeLabel: getTypeLabel(transaction.type),
        typeColor: getTypeColor(transaction.type),
        dateFormatted: formatDate(transaction.createdAt),
        adminName,
        adminEmail,
        userFullName,
        userPhone,
        userEmail,
    };
};

// DTO pour la création d'une transaction (correspond exactement à l'API)
export interface CreateTransactionDTO {
    amount: number;
    frais: number;
    pass: string;
    type: TransactionType;
    admin: string; // UUID de l'admin
    phone: string;
    user?: string; // UUID de l'user (optionnel)
}

// DTO pour la mise à jour d'une transaction
export interface UpdateTransactionDTO extends Partial<Omit<CreateTransactionDTO, 'pass'>> {
    id: string;
    pass?: string; // Optionnel pour la mise à jour
}

// // data/models/Transaction.ts
// export enum TransactionType {
//     DEPOT = 'DEPOT',
//     RETRAIT = 'RETRAIT'
// }

// export interface Transaction {
//     id: string;
//     amount: number;
//     frais: number;
//     type: TransactionType;
//     admin: string; // UUID de l'admin
//     phone: string;
//     user?: string; // UUID de l'user (optionnel car on a le phone)
//     createdAt?: string;
//     updatedAt?: string;
//     deletedAt?: string | null;
// }

// // Interface pour l'affichage avec propriétés calculées
// export interface TransactionDisplay extends Transaction {
//     montantTotal: number;
//     typeLabel: string;
//     typeColor: string;
//     dateFormatted: string;
//     adminName?: string;
//     userName?: string;
// }

// // Fonction pour transformer une transaction API en format d'affichage
// export const transformTransactionForDisplay = (transaction: Transaction): TransactionDisplay => {
//     const getTypeLabel = (type: TransactionType): string => {
//         const labels: Record<TransactionType, string> = {
//             [TransactionType.DEPOT]: 'Dépôt',
//             [TransactionType.RETRAIT]: 'Retrait'
//         };
//         return labels[type] || type;
//     };

//     const getTypeColor = (type: TransactionType): string => {
//         const colors: Record<TransactionType, string> = {
//             [TransactionType.DEPOT]: 'bg-green-100 text-green-600 border-green-200',
//             [TransactionType.RETRAIT]: 'bg-red-100 text-red-600 border-red-200'
//         };
//         return colors[type] || 'bg-gray-100 text-gray-600 border-gray-200';
//     };

//     const formatDate = (date?: string): string => {
//         if (!date) return 'Date inconnue';
//         return new Date(date).toLocaleDateString('fr-FR', {
//             day: '2-digit',
//             month: '2-digit',
//             year: 'numeric',
//             hour: '2-digit',
//             minute: '2-digit'
//         });
//     };

//     return {
//         ...transaction,
//         montantTotal: transaction.amount + (transaction.frais || 0),
//         typeLabel: getTypeLabel(transaction.type),
//         typeColor: getTypeColor(transaction.type),
//         dateFormatted: formatDate(transaction.createdAt),
//     };
// };

// // DTO pour la création d'une transaction (correspond exactement à l'API)
// export interface CreateTransactionDTO {
//     amount: number;
//     frais: number;
//     pass: string;
//     type: TransactionType;
//     admin: string; // UUID de l'admin
//     phone: string;
//     user?: string; // UUID de l'user (optionnel)
// }

// // DTO pour la mise à jour d'une transaction
// export interface UpdateTransactionDTO extends Partial<Omit<CreateTransactionDTO, 'pass'>> {
//     id: string;
//     pass?: string; // Optionnel pour la mise à jour
// }