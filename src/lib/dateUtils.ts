import { format } from 'date-fns';
import { formatInTimeZone, toZonedTime } from 'date-fns-tz';
import { fr } from 'date-fns/locale';

// Togo timezone (GMT+0 / UTC+0)
const TOGO_TIMEZONE = 'GMT';

/**
 * Formate une date dans le fuseau horaire du Togo
 */
export const formatTogoDate = (date: string | Date, formatStr: string = 'dd/MM/yyyy') => {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    // Check if date is valid
    if (isNaN(dateObj.getTime())) {
      console.warn('Invalid date provided to formatTogoDate:', date);
      return 'Date invalide';
    }
    
    return formatInTimeZone(dateObj, TOGO_TIMEZONE, formatStr, { locale: fr });
  } catch (error) {
    console.error('Error formatting date:', error, 'Date:', date);
    return 'Date invalide';
  }
};

/**
 * Formate une date avec l'heure dans le fuseau horaire du Togo
 */
export const formatTogoDateTime = (date: string | Date, formatStr: string = 'dd/MM/yyyy HH:mm') => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return formatInTimeZone(dateObj, TOGO_TIMEZONE, formatStr, { locale: fr });
};

/**
 * Formate uniquement l'heure dans le fuseau horaire du Togo
 */
export const formatTogoTime = (date: string | Date, formatStr: string = 'HH:mm') => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return formatInTimeZone(dateObj, TOGO_TIMEZONE, formatStr, { locale: fr });
};

/**
 * Convertit une date vers le fuseau horaire du Togo
 */
export const toTogoTime = (date: string | Date) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return toZonedTime(dateObj, TOGO_TIMEZONE);
};

/**
 * Formate une date avec toLocaleDateString pour le Togo
 */
export const formatTogoLocalDate = (date: string | Date) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const togoDate = toZonedTime(dateObj, TOGO_TIMEZONE);
  return togoDate.toLocaleDateString('fr-FR');
};

/**
 * Formate une date avec toLocaleString pour le Togo
 */
export const formatTogoLocalDateTime = (date: string | Date) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const togoDate = toZonedTime(dateObj, TOGO_TIMEZONE);
  return togoDate.toLocaleString('fr-FR');
};

/**
 * Formate une date avec toLocaleTimeString pour le Togo
 */
export const formatTogoLocalTime = (date: string | Date) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const togoDate = toZonedTime(dateObj, TOGO_TIMEZONE);
  return togoDate.toLocaleTimeString('fr-FR');
};