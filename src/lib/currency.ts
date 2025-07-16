// Utilitaire pour formater les montants en FCFA
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' FCFA';
};

// Utilitaire pour parser les montants depuis les inputs
export const parseCurrency = (value: string): number => {
  return parseInt(value.replace(/[^\d]/g, '')) || 0;
};