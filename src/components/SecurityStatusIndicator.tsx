import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';

interface SecurityStatus {
  isSecure: boolean;
  warnings: string[];
  lastCheck: Date;
}

// Configuration des règles de sécurité
const SECURITY_RULES = {
  sessionTimeout: 30 * 60 * 1000, // 30 minutes
  maxLoginAttempts: 5,
  requireEmailVerification: true,
  checkBrowserFingerprint: true,
  checkVPN: false, // Optionnel, peut être activé
  checkSuspiciousIP: false // Optionnel
};

// Stockage des tentatives de connexion (simulé)
const loginAttempts: { [key: string]: number } = {};

// Fonction pour vérifier si l'utilisateur utilise un navigateur récent
const checkBrowserSecurity = (): { secure: boolean; warning?: string } => {
  try {
    const ua = navigator.userAgent;
    const browserName = getBrowserName(ua);
    const browserVersion = getBrowserVersion(ua);
    
    // Liste des navigateurs non sécurisés ou trop anciens
    const insecureBrowsers = ['MSIE', 'Trident', 'Edge/12', 'Edge/13', 'Edge/14', 'Edge/15', 'Edge/16'];
    const isInsecure = insecureBrowsers.some(b => ua.includes(b));
    
    if (isInsecure) {
      return { 
        secure: false, 
        warning: 'Navigateur non sécurisé ou obsolète. Veuillez mettre à jour votre navigateur.'
      };
    }
    
    return { secure: true };
  } catch (error) {
    console.error('Error checking browser security:', error);
    return { secure: true }; // Par défaut, on considère comme sécurisé
  }
};

// Fonction utilitaire pour obtenir le nom du navigateur
const getBrowserName = (ua: string): string => {
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Safari')) return 'Safari';
  if (ua.includes('Edge')) return 'Edge';
  return 'Unknown';
};

// Fonction utilitaire pour obtenir la version du navigateur
const getBrowserVersion = (ua: string): string => {
  const matches = ua.match(/(firefox|chrome|safari|edge)\/?\s*(\d+)/i);
  return matches ? matches[2] : '0';
};

// Vérifier si la connexion est sécurisée (HTTPS ou localhost)
const checkConnectionSecurity = (): { secure: boolean; warning?: string } => {
  const isLocalhost = window.location.hostname === 'localhost' || 
                      window.location.hostname === '127.0.0.1';
  
  if (!isLocalhost && window.location.protocol !== 'https:') {
    return {
      secure: false,
      warning: 'Connexion non sécurisée. Utilisez HTTPS pour une meilleure sécurité.'
    };
  }
  
  return { secure: true };
};

// Vérifier les paramètres de sécurité du navigateur
const checkBrowserSettings = (): { secure: boolean; warning?: string } => {
  const warnings: string[] = [];
  
  // Vérifier si les cookies sont activés
  if (!navigator.cookieEnabled) {
    warnings.push('Les cookies sont désactivés. Certaines fonctionnalités pourraient ne pas fonctionner correctement.');
  }
  
  // Vérifier si le stockage local est disponible
  try {
    localStorage.setItem('test', 'test');
    localStorage.removeItem('test');
  } catch (e) {
    warnings.push('Le stockage local n\'est pas disponible. Les préférences ne pourront pas être sauvegardées.');
  }
  
  return {
    secure: warnings.length === 0,
    warning: warnings.length > 0 ? warnings.join(' ') : undefined
  };
};

// Simuler la vérification de l'empreinte du navigateur
const checkBrowserFingerprint = (): { secure: boolean; warning?: string } => {
  try {
    // Créer une empreinte simple basée sur les caractéristiques du navigateur
    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      screen.colorDepth,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      navigator.hardwareConcurrency || 'unknown'
    ].join('||');
    
    // Stocker l'empreinte
    const storedFingerprint = localStorage.getItem('browser_fingerprint');
    
    if (!storedFingerprint) {
      localStorage.setItem('browser_fingerprint', fingerprint);
    } else if (storedFingerprint !== fingerprint) {
      return {
        secure: false,
        warning: 'Changement détecté dans la configuration du navigateur. Veuillez vous reconnecter.'
      };
    }
    
    return { secure: true };
  } catch (error) {
    console.error('Error checking browser fingerprint:', error);
    return { secure: true };
  }
};

// Vérifier les tentatives de connexion
const checkLoginAttempts = (userId: string): { secure: boolean; warning?: string } => {
  const attempts = loginAttempts[userId] || 0;
  
  if (attempts >= SECURITY_RULES.maxLoginAttempts) {
    return {
      secure: false,
      warning: `Trop de tentatives de connexion. Compte temporairement verrouillé.`
    };
  }
  
  return { secure: true };
};

// Simuler la vérification de session
const checkSessionTimeout = (): { secure: boolean; warning?: string } => {
  const lastActivity = localStorage.getItem('last_activity');
  
  if (lastActivity) {
    const timeSinceLastActivity = Date.now() - parseInt(lastActivity);
    
    if (timeSinceLastActivity > SECURITY_RULES.sessionTimeout) {
      return {
        secure: false,
        warning: 'Session expirée. Veuillez vous reconnecter.'
      };
    }
  }
  
  // Mettre à jour l'activité
  localStorage.setItem('last_activity', Date.now().toString());
  
  return { secure: true };
};

// Simuler la vérification de l'IP (pour la démo)
const checkSuspiciousIP = async (): Promise<{ secure: boolean; warning?: string }> => {
  // Simuler une vérification d'IP (dans une vraie app, on utiliserait une API)
  return { secure: true };
};

export function SecurityStatusIndicator() {
  const [status, setStatus] = useState<SecurityStatus>({
    isSecure: true,
    warnings: [],
    lastCheck: new Date()
  });
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      checkSecurityStatus();
      
      // Vérifier périodiquement l'état de sécurité
      const interval = setInterval(checkSecurityStatus, 60000); // Toutes les minutes
      
      return () => clearInterval(interval);
    }
  }, [user]);

  const checkSecurityStatus = async () => {
    const warnings: string[] = [];
    
    try {
      // 1. Vérifier la connexion (HTTPS)
      const connectionCheck = checkConnectionSecurity();
      if (!connectionCheck.secure && connectionCheck.warning) {
        warnings.push(connectionCheck.warning);
      }
      
      // 2. Vérifier la sécurité du navigateur
      const browserCheck = checkBrowserSecurity();
      if (!browserCheck.secure && browserCheck.warning) {
        warnings.push(browserCheck.warning);
      }
      
      // 3. Vérifier les paramètres du navigateur
      const settingsCheck = checkBrowserSettings();
      if (!settingsCheck.secure && settingsCheck.warning) {
        warnings.push(settingsCheck.warning);
      }
      
      // 4. Vérifier la session
      const sessionCheck = checkSessionTimeout();
      if (!sessionCheck.secure && sessionCheck.warning) {
        warnings.push(sessionCheck.warning);
      }
      
      // 5. Vérifier l'empreinte du navigateur (si activé)
      if (SECURITY_RULES.checkBrowserFingerprint && user) {
        const fingerprintCheck = checkBrowserFingerprint();
        if (!fingerprintCheck.secure && fingerprintCheck.warning) {
          warnings.push(fingerprintCheck.warning);
        }
      }
      
      // 6. Vérifier les tentatives de connexion
      if (user) {
        const attemptsCheck = checkLoginAttempts(user.id);
        if (!attemptsCheck.secure && attemptsCheck.warning) {
          warnings.push(attemptsCheck.warning);
        }
      }
      
      // 7. Vérifier l'IP suspecte (si activé)
      if (SECURITY_RULES.checkSuspiciousIP) {
        const ipCheck = await checkSuspiciousIP();
        if (!ipCheck.secure && ipCheck.warning) {
          warnings.push(ipCheck.warning);
        }
      }
      
      // 8. Vérifier si l'email est vérifié
      if (SECURITY_RULES.requireEmailVerification && user) {
        warnings.push('Votre adresse email n\'a pas été vérifiée.');
      }
      
    } catch (error) {
      console.error('Security check failed:', error);
    } finally {
      setStatus({
        isSecure: warnings.length === 0,
        warnings,
        lastCheck: new Date()
      });
    }
  };

  if (!user) return null;

  const SecurityIcon = status.isSecure ? ShieldCheck : ShieldAlert;
  const iconColor = status.isSecure ? 'text-green-600' : 'text-red-600';
  const badgeVariant = status.isSecure ? 'default' : 'destructive';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <SecurityIcon className={`h-4 w-4 ${iconColor}`} />
        <Badge variant={badgeVariant}>
          {status.isSecure ? 'Sécurisé' : 'Attention'}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Dernière vérification: {status.lastCheck.toLocaleTimeString()}
        </span>
      </div>
      
      {status.warnings.length > 0 && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {status.warnings.map((warning, index) => (
                <li key={index} className="text-sm">{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {status.isSecure && (
        <Alert variant="default" className="bg-green-50 border-green-200">
          <ShieldCheck className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">
            Toutes les vérifications de sécurité sont OK. Votre connexion est sécurisée.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}