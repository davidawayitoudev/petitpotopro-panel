import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface SecurityStatus {
  isSecure: boolean;
  warnings: string[];
  lastCheck: Date;
}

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
    }
  }, [user]);

  const checkSecurityStatus = async () => {
    const warnings: string[] = [];
    
    try {
      // Check if user has secure session
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        warnings.push('Session expirée - veuillez vous reconnecter');
      }

      // Disable domain check for development environments
      // const hostname = window.location.hostname;
      // const isSecureDomain = hostname === 'updates.petitpoto.pro' ||
      //                       hostname === 'petitpoto.pro' ||
      //                       hostname === 'localhost' ||
      //                       hostname.includes('lovableproject.com') ||
      //                       hostname.includes('lovable.app') ||
      //                       hostname.includes('lovable.dev') ||
      //                       hostname.includes('sandbox.lovable.dev');
      
      // if (!isSecureDomain) {
      //   warnings.push('Accès depuis un domaine non sécurisé');
      // }

      // Check for HTTPS - disabled for development
      // if (window.location.protocol !== 'https:' && hostname !== 'localhost') {
      //   warnings.push('Connexion non sécurisée (HTTP)');
      // }

      setStatus({
        isSecure: warnings.length === 0,
        warnings,
        lastCheck: new Date()
      });
    } catch (error) {
      console.error('Security check failed:', error);
      setStatus({
        isSecure: false,
        warnings: ['Erreur lors de la vérification de sécurité'],
        lastCheck: new Date()
      });
    }
  };

  if (!user) return null;

  const SecurityIcon = status.isSecure ? ShieldCheck : ShieldAlert;
  const iconColor = status.isSecure ? 'text-success' : 'text-destructive';
  const badgeVariant = status.isSecure ? 'default' : 'destructive';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <SecurityIcon className={`h-4 w-4 ${iconColor}`} />
        <Badge variant={badgeVariant}>
          {status.isSecure ? 'Sécurisé' : 'Attention'}
        </Badge>
      </div>
      
      {status.warnings.length > 0 && (
        <Alert variant="destructive">
          <ShieldAlert className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {status.warnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}