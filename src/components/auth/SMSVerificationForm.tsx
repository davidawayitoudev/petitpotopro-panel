import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Badge } from '@/components/ui/badge';
import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

interface EmailVerificationFormProps {
  email: string;
  onVerified: (otpCode: string) => void;
  onBack: () => void;
  loading?: boolean;
}

export const EmailVerificationForm: React.FC<EmailVerificationFormProps> = ({ 
  email, 
  onVerified, 
  onBack,
  loading: externalLoading = false 
}) => {
  const { toast } = useToast();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [otpExpiryTime, setOtpExpiryTime] = useState<number | null>(null);

  React.useEffect(() => {
    // Send OTP automatically when component mounts
    if (!otpSent) {
      sendOTP();
    }
  }, []);

  React.useEffect(() => {
    // Check every second if OTP has expired
    if (otpExpiryTime) {
      const interval = setInterval(() => {
        const now = Date.now();
        if (now >= otpExpiryTime) {
          setOtpExpiryTime(null);
          setResendCooldown(0);
        } else {
          const remainingSeconds = Math.floor((otpExpiryTime - now) / 1000);
          setResendCooldown(remainingSeconds);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [otpExpiryTime]);

  const sendOTP = async () => {
    setLoading(true);
    try {
      await api.post('/auth/sendOtp', { // Use the correct API endpoint
        email: email, // Use the 'email' prop directly
      });

      toast({
        title: "Code envoyé",
        description: "Vérifiez votre boîte mail pour recevoir le code de vérification"
      });

      setOtpSent(true);
      // Set expiry time to 30 minutes from now
      const expiryTime = Date.now() + 30 * 60 * 1000; // 30 minutes en millisecondes
      setOtpExpiryTime(expiryTime);
      
      // Calculate initial remaining seconds
      const remainingSeconds = 30 * 60; // 30 minutes en secondes
      setResendCooldown(remainingSeconds);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Erreur lors de l'envoi du code par email";
      
      // Gérer le cas où un OTP existe déjà
      if (errorMessage.toLowerCase().includes('otp already exist')) {
        toast({
          title: "Code déjà envoyé",
          description: "Un code est déjà actif. Veuillez vérifier vos messages."
        });
        setOtpSent(true);
        // Set expiry time to 30 minutes from now even for existing OTP
        const expiryTime = Date.now() + 30 * 60 * 1000;
        setOtpExpiryTime(expiryTime);
        const remainingSeconds = 30 * 60;
        setResendCooldown(remainingSeconds);
      } else {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: errorMessage
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 4) {
      toast({
        variant: "destructive",
        title: "Code invalide",
        description: "Le code doit contenir 4 chiffres"
      });
      return;
    }

    setLoading(true);
    try {
      // Utiliser le nouvel endpoint de l'API pour vérifier l'OTP
      // Axios va lever une erreur pour les status non-2xx, qui sera attrapée par le bloc catch.
      await api.post('/auth/verifyOtp', {
        email: email, // The API expects 'email'
        code: otp, // L'API attend probablement 'code'
      });

      // Si l'appel API ne lève pas d'erreur, on considère que c'est un succès.
      toast({
        title: "Code vérifié",
        description: "Votre adresse email a été vérifiée avec succès"
      });
      
      onVerified(otp);

    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Code OTP invalide ou expiré.";
      toast({
        variant: "destructive",
        title: "Erreur de vérification",
        description: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyOTP();
  };

  // Vérifier si l'OTP est expiré (plus de 30 minutes)
  const isOtpExpired = otpExpiryTime ? Date.now() >= otpExpiryTime : false;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <Badge variant="secondary" className="mb-2 flex items-center gap-1">
            <Mail className="w-3 h-3" />
            {email}
          </Badge>
        </div>
        <div>
          <h3 className="text-lg font-semibold">
            Vérification de votre adresse email
          </h3>
          <p className="text-sm text-muted-foreground">
            Nous avons envoyé un code de vérification à votre adresse email.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="otp-input" className="text-center block">Code de vérification</Label>
          <div className="flex justify-center">
            <InputOTP value={otp} onChange={setOtp} maxLength={4}>
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          <p className="text-xs text-center text-muted-foreground">
            {resendCooldown > 0
              ? `Code expire dans ${Math.floor(resendCooldown / 60)}:${String(resendCooldown % 60).padStart(2, '0')}`
              : "Code expiré — veuillez renvoyer un nouveau code"}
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
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={otp.length !== 4 || loading || externalLoading}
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
        
        {/* Bouton Renvoyer le code */}
        <div className="text-center">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={sendOTP}
            disabled={resendCooldown > 0 || loading || externalLoading}
          >
            {resendCooldown > 0
              ? `Renvoyer dans ${resendCooldown}s`
              : "Renvoyer le code"
            }
          </Button>
        </div>
      </div>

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

interface SMSVerificationFormProps {
  phoneNumber: string;
  onVerified: (otpCode: string) => void;
  onBack: () => void;
  loading?: boolean;
}

export const SMSVerificationForm: React.FC<SMSVerificationFormProps> = ({
  phoneNumber,
  onVerified,
  onBack,
  loading: externalLoading = false,
}) => {
  const { toast } = useToast();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);

  React.useEffect(() => {
    if (!otpSent) sendOTP();
  }, []);

  const sendOTP = async () => {
    setLoading(true);
    try {
      await api.post('/auth/sendOtp', { phone: phoneNumber });
      toast({ title: "Code envoyé", description: "Vérifiez vos SMS pour le code de vérification" });
      setOtpSent(true);
      setResendCooldown(60);
      const timer = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) { clearInterval(timer); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Erreur lors de l'envoi du code";
      if (errorMessage.toLowerCase().includes('otp already exist')) {
        toast({ title: "Code déjà envoyé", description: "Un code est déjà actif. Veuillez vérifier vos SMS." });
        setOtpSent(true);
      } else {
        toast({ variant: "destructive", title: "Erreur", description: errorMessage });
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 6) {
      toast({ variant: "destructive", title: "Code invalide", description: "Le code doit contenir 6 chiffres" });
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/verifyOtp', { phone: phoneNumber, code: otp });
      toast({ title: "Code vérifié", description: "Votre numéro a été vérifié avec succès" });
      onVerified(otp);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Code OTP invalide ou expiré.";
      toast({ variant: "destructive", title: "Erreur de vérification", description: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={e => { e.preventDefault(); verifyOTP(); }} className="space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <Badge variant="secondary" className="mb-2">{phoneNumber}</Badge>
        </div>
        <div>
          <h3 className="text-lg font-semibold">Vérification par SMS</h3>
          <p className="text-sm text-muted-foreground">Nous avons envoyé un code de vérification par SMS.</p>
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-center block">Code de vérification</Label>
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
        <p className="text-xs text-center text-muted-foreground">Le code expire dans 30 minutes</p>
      </div>

      <div className="space-y-3">
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onBack} className="flex-1" disabled={loading || externalLoading}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
          <Button type="submit" className="flex-1" disabled={otp.length !== 6 || loading || externalLoading}>
            {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Vérification...</>) : "Vérifier le code"}
          </Button>
        </div>
        <div className="text-center">
          <Button type="button" variant="ghost" size="sm" onClick={sendOTP} disabled={resendCooldown > 0 || loading || externalLoading}>
            {resendCooldown > 0 ? `Renvoyer dans ${resendCooldown}s` : "Renvoyer le code"}
          </Button>
        </div>
      </div>

      <div className="flex justify-center mt-6 pt-4 border-t border-gray-100">
        <div className="w-16 h-16 rounded-lg overflow-hidden shadow-sm bg-white p-1">
          <img src="/images/tensecur.jpg" alt="Tensecur Logo" className="w-full h-full object-contain" />
        </div>
      </div>
    </form>
  );
};