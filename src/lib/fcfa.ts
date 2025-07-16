// Utility for formatting FCFA amounts
export const formatFCFA = (amount: number | string): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) return '0 FCFA';
  
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(numAmount) + ' FCFA';
};

// Parse FCFA string back to number
export const parseFCFA = (fcfaString: string): number => {
  return parseInt(fcfaString.replace(/[^\d]/g, '')) || 0;
};

// Format input for display
export const formatFCFAInput = (value: string): string => {
  const cleanValue = value.replace(/[^\d]/g, '');
  return cleanValue ? formatFCFA(parseInt(cleanValue)) : '';
};