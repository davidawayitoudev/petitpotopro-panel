// Utility functions for FCFA currency formatting

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' FCFA';
};

export const formatCurrencyInput = (value: string): string => {
  // Remove non-numeric characters except spaces
  const numericValue = value.replace(/[^\d]/g, '');
  if (!numericValue) return '';
  
  const number = parseInt(numericValue);
  return formatCurrency(number);
};

export const parseCurrencyInput = (value: string): number => {
  // Extract numeric value from formatted string
  const numericValue = value.replace(/[^\d]/g, '');
  return numericValue ? parseInt(numericValue) : 0;
};