// Utility functions for formatting amounts in FCFA
export const formatFCFA = (amount: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' FCFA';
};

export const parseAmount = (amountString: string): number => {
  return parseInt(amountString.replace(/[^\d]/g, '')) || 0;
};

export const validateTogoPhoneNumber = (phone: string): boolean => {
  // Togo phone numbers start with 7 or 9 and have 8 digits
  const cleanPhone = phone.replace(/\s/g, '');
  return /^[79]\d{7}$/.test(cleanPhone);
};

export const formatTogoPhoneNumber = (phone: string): string => {
  const cleanPhone = phone.replace(/\s/g, '');
  if (cleanPhone.length === 8) {
    return `${cleanPhone.slice(0, 2)} ${cleanPhone.slice(2, 4)} ${cleanPhone.slice(4, 6)} ${cleanPhone.slice(6, 8)}`;
  }
  return phone;
};