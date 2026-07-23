// Input validation and sanitization utilities for enhanced security

export const sanitizeString = (input: string): string => {
  if (typeof input !== 'string') return '';
  
  // Remove potentially dangerous characters and trim
  return input
    .replace(/[<>'"&]/g, '') // Remove HTML/script characters
    .replace(/[^\w\s\-@.+]/g, '') // Allow only alphanumeric, spaces, hyphens, @ and periods
    .trim()
    .slice(0, 255); // Limit length
};

export const sanitizePhoneNumber = (phone: string): string => {
  if (typeof phone !== 'string') return '';
  
  // Only allow digits, spaces, + and hyphens
  return phone
    .replace(/[^\d\s+\-]/g, '')
    .trim()
    .slice(0, 20);
};

export const sanitizeAmounts = (amount: string | number): any => {
  }
  

export const sanitizeAmount = (amount: string | number): number => {
  if (typeof amount === 'number') {
    return Math.max(0, Math.floor(Math.abs(amount)));
  }
  
  if (typeof amount !== 'string') return 0;
  
  // Extract only digits
  const cleanAmount = amount.replace(/[^\d]/g, '');
  const numAmount = parseInt(cleanAmount) || 0;
  
  // Limit to reasonable betting amounts (max 1M FCFA)
  return Math.min(1000000, Math.max(0, numAmount));
};

export const validateTogoPhoneNumber = (phone: string): boolean => {
  const cleanPhone = sanitizePhoneNumber(phone);
  // Togo phone numbers: +228 followed by 8 digits starting with 7 or 9
  return /^\+?228[79]\d{7}$/.test(cleanPhone.replace(/\s/g, ''));
};

export const validateEmail = (email: string): boolean => {
  const cleanEmail = sanitizeString(email);
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(cleanEmail);
};

export const validateBetPrediction = (prediction: string): boolean => {
  return ['1', 'X', '2'].includes(prediction);
};

export const validateOTPCode = (otp: string): boolean => {
  return /^\d{6}$/.test(otp);
};

export const sanitizeUserInput = (data: Record<string, any>): Record<string, any> => {
  const sanitized: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(data)) {
    switch (key) {
      case 'phoneNumber':
      case 'phone':
        sanitized[key] = sanitizePhoneNumber(value);
        break;
      case 'amount':
        sanitized[key] = sanitizeAmount(value);
        break;
      case 'firstName':
      case 'lastName':
      case 'username':
      case 'address':
        sanitized[key] = sanitizeString(value);
        break;
      case 'age':
        sanitized[key] = Math.max(13, Math.min(120, parseInt(value) || 18));
        break;
      case 'prediction':
        sanitized[key] = validateBetPrediction(value) ? value : '';
        break;
      case 'otp':
        sanitized[key] = validateOTPCode(value) ? value : '';
        break;
      default:
        if (typeof value === 'string') {
          sanitized[key] = sanitizeString(value);
        } else {
          sanitized[key] = value;
        }
    }
  }
  
  return sanitized;
};

// Rate limiting helper for client-side
export const checkClientRateLimit = (
  key: string, 
  maxAttempts: number = 5, 
  windowMs: number = 15 * 60 * 1000
): boolean => {
  const now = Date.now();
  const storageKey = `rate_limit_${key}`;
  
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) {
      localStorage.setItem(storageKey, JSON.stringify({
        attempts: 1,
        firstAttempt: now
      }));
      return true;
    }
    
    const data = JSON.parse(stored);
    
    // Reset if window has passed
    if (now - data.firstAttempt > windowMs) {
      localStorage.setItem(storageKey, JSON.stringify({
        attempts: 1,
        firstAttempt: now
      }));
      return true;
    }
    
    // Check if limit exceeded
    if (data.attempts >= maxAttempts) {
      return false;
    }
    
    // Increment attempts
    localStorage.setItem(storageKey, JSON.stringify({
      ...data,
      attempts: data.attempts + 1
    }));
    
    return true;
  } catch {
    return true; // Allow on error
  }
};