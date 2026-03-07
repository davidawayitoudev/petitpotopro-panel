import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Phone, MessageSquare, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
// import { addAdminLog } from './AdminLogs';

interface SMSVerificationFormProps {
  phoneNumber: string;
  onVerified: (otpCode: string) => void;
  onBack: () => void;
  loading?: boolean;
}

// Stockage des OTP en mémoire (simule une base de données)
const otpStorage: { [key: string]: { otp: string; expiresAt: number } } = {};

// Fonction pour générer un code OTP aléatoire à 6 chiffres
const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Fonction pour nettoyer les OTP expirés
const cleanupExpiredOTP = () => {
  const now = Date.now();
  Object.keys(otpStorage).forEach(key => {
    if (otpStorage[key].expiresAt < now) {
      delete otpStorage[key];
    }
  });
};

export const SMSVerificationForm: React.FC<SMSVerificationFormProps> = ({ 
  phoneNumber, 
  onVerified, 
  onBack,
  loading: externalLoading = false 
}) => {
  const { toast } = useToast();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<'sms' | 'whatsapp'>('sms');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');

  React.useEffect(() => {
    // Send OTP automatically when component mounts
    if (!otpSent) {
      sendOTP();
    }
    
    // Nettoyer les OTP expirés périodiquement
    const cleanup = setInterval(cleanupExpiredOTP, 60000); // Toutes les minutes
    
    return () => clearInterval(cleanup);
  }, []);

  // Simuler l'envoi d'OTP
  const sendOTP = async (channel?: 'sms' | 'whatsapp') => {
    const channelToUse = channel || selectedChannel;
    setLoading(true);
    
    try {
      // Simuler un délai d'envoi
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Nettoyer les OTP expirés
      cleanupExpiredOTP();

      // Générer un OTP
      const newOtp = generateOTP();
      setGeneratedOtp(newOtp);
      
      // Stocker l'OTP avec expiration (5 minutes)
      otpStorage[phoneNumber] = {
        otp: newOtp,
        expiresAt: Date.now() + 5 * 60 * 1000
      };

      // Simuler l'envoi selon le canal choisi
      if (channelToUse === 'whatsapp') {
        console.log(`[WhatsApp] Code OTP pour ${phoneNumber}: ${newOtp}`);
        toast({
          title: "Code envoyé sur WhatsApp",
          description: `Code: ${newOtp} (simulation) - Vérifiez votre WhatsApp`
        });
      } else {
        console.log(`[SMS] Code OTP pour ${phoneNumber}: ${newOtp}`);
        toast({
          title: "Code envoyé par SMS",
          description: `Code: ${newOtp} (simulation) - Vérifiez vos SMS`
        });
      }

      // Ajouter un log admin
      // addAdminLog({
      //   admin_user_id: 'system',
      //   action: 'Envoi code OTP',
      //   details: {
      //     phone: phoneNumber,
      //     channel: channelToUse,
      //     otp: newOtp // En production, on ne loguerait pas l'OTP
      //   }
      // });

      setOtpSent(true);
      setResendCooldown(60);
      
      // Démarrer le compte à rebours
      const timer = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

    } catch (error) {
      console.error('Error sending OTP:', error);
      toast({
        variant: "destructive",
        title: "Erreur d'envoi",
        description: `Erreur lors de l'envoi du code via ${channelToUse === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
      });
    } finally {
      setLoading(false);
    }
  };

  // Vérifier l'OTP
  const verifyOTP = async () => {
    if (otp.length !== 6) {
      toast({
        variant: "destructive",
        title: "Code invalide",
        description: "Le code doit contenir 6 chiffres"
      });
      return;
    }

    setLoading(true);
    try {
      // Simuler un délai de vérification
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Nettoyer les OTP expirés
      cleanupExpiredOTP();

      // Récupérer l'OTP stocké
      const storedOTP = otpStorage[phoneNumber];

      // Vérifier si l'OTP existe et est valide
      if (!storedOTP) {
        toast({
          variant: "destructive",
          title: "Code expiré",
          description: "Le code a expiré. Veuillez demander un nouveau code."
        });
        return;
      }

      if (storedOTP.otp !== otp) {
        toast({
          variant: "destructive",
          title: "Code invalide",
          description: "Le code saisi est incorrect. Veuillez réessayer."
        });
        return;
      }

      // Supprimer l'OTP utilisé
      delete otpStorage[phoneNumber];

      // Ajouter un log admin
      // addAdminLog({
      //   admin_user_id: 'system',
      //   action: 'Vérification OTP réussie',
      //   details: { phone: phoneNumber }
      // });

      toast({
        title: "Code vérifié",
        description: "Votre numéro de téléphone a été vérifié avec succès"
      });
      
      onVerified(otp);

    } catch (error) {
      console.error('Error verifying OTP:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Erreur lors de la vérification du code"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyOTP();
  };

  // Afficher le code de test en développement
  const showTestCode = process.env.NODE_ENV === 'development';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center space-y-4">
        <Badge variant="secondary" className="mb-2">
          <Phone className="w-3 h-3 mr-1" />
          {phoneNumber}
        </Badge>
        <div>
          <h3 className="text-lg font-semibold">
            Vérification par {selectedChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
          </h3>
          <p className="text-sm text-muted-foreground">
            Nous avons envoyé un code de vérification via {selectedChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
          </p>
        </div>

        {/* Afficher le code de test en développement */}
        {showTestCode && otpSent && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-2">
            <p className="text-xs text-yellow-700 font-medium mb-1">🔧 Mode développement</p>
            <p className="text-xs text-yellow-600">
              Code de test: <strong className="text-sm">{generatedOtp}</strong>
            </p>
            <p className="text-xs text-yellow-600 mt-1">
              (Ce code n'est affiché qu'en développement)
            </p>
          </div>
        )}
      </div>

      {!otpSent && (
        <div className="space-y-4">
          <Label className="text-center block">Choisissez votre méthode de vérification</Label>
          <Tabs value={selectedChannel} onValueChange={(value) => setSelectedChannel(value as 'sms' | 'whatsapp')} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="sms" className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                SMS
              </TabsTrigger>
              <TabsTrigger value="whatsapp" className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                WhatsApp
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="otp-input" className="text-center block">Code de vérification</Label>
          <div className="flex justify-center">
            <InputOTP value={otp} onChange={setOtp} maxLength={6}>
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          <p className="text-xs text-center text-muted-foreground">
            Le code expire dans 5 minutes
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="flex-1"
            disabled={loading || externalLoading}
          >
            Retour
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={otp.length !== 6 || loading || externalLoading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Vérification...
              </>
            ) : (
              "Vérifier le code"
            )}
          </Button>
        </div>

        <div className="text-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => sendOTP()}
            disabled={resendCooldown > 0 || loading || externalLoading}
          >
            {resendCooldown > 0 
              ? `Renvoyer dans ${resendCooldown}s`
              : `Renvoyer le code via ${selectedChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
            }
          </Button>
        </div>
      </div>

      {/* Indicateur de mode simulation */}
      {showTestCode && (
        <div className="text-center mt-2">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            Mode simulation - Les codes sont affichés dans la console
          </Badge>
        </div>
      )}

      {/* Logo TJ en bas du formulaire */}
      <div className="flex justify-center mt-6 pt-4 border-t border-gray-100">
        <div className="w-16 h-16 rounded-lg overflow-hidden shadow-sm bg-white p-1">
          <img 
            src="/images/tensecur.jpg" 
            alt="Tensecur Logo" 
            className="w-full h-full object-contain"
          />
        </div>
      </div>
    </form>
  );
};