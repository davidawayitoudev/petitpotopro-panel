import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Badge } from '@/components/ui/badge';
import { Phone, MessageSquare, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  sanitizePhoneNumber, 
  validateTogoPhoneNumber, 
  validateOTPCode,
  checkClientRateLimit 
} from '@/utils/inputValidation';

interface PhoneAuthProps {
  onSuccess: (phoneNumber: string) => void;
}

interface OTPResponse {
  success: boolean;
  message: string;
  verified?: boolean;
  user?: any;
  error?: string;
}

export const PhoneAuth: React.FC<PhoneAuthProps> = ({ onSuccess }) => {
  const { toast } = useToast();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [channel, setChannel] = useState<'sms' | 'whatsapp'>('sms');

  const formatPhoneNumber = (value: string) => {
    const sanitized = sanitizePhoneNumber(value);
    const digits = sanitized.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  };

  const validateTogoPhone = (phone: string) => {
    const digits = phone.replace(/\s/g, '');
    return /^[79][0-9]{7}$/.test(digits);
  };

  const getFullPhoneNumber = () => {
    const digits = phoneNumber.replace(/\s/g, '');
    return `+228${digits}`;
  };

  const sendOTP = async () => {
    const fullPhoneNumber = getFullPhoneNumber();
    
    if (!validateTogoPhoneNumber(fullPhoneNumber)) {
      toast({
        variant: "destructive",
        title: "Numéro invalide",
        description: "Le numéro doit commencer par 7 ou 9 et contenir 8 chiffres."
      });
      return;
    }

    // Check client-side rate limiting
    if (!checkClientRateLimit(`otp_request_${fullPhoneNumber}`, 3, 15 * 60 * 1000)) {
      toast({
        variant: "destructive",
        title: "Trop de tentatives",
        description: "Veuillez attendre 15 minutes avant de redemander un code."
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-phone-otp', {
        body: {
          phoneNumber: getFullPhoneNumber(),
          channel
        }
      });

      if (error || data?.error) {
        toast({
          variant: "destructive",
          title: "Erreur d'envoi",
          description: data?.error || error.message || "Erreur lors de l'envoi du code"
        });
        return;
      }

      toast({
        title: "Code envoyé",
        description: data.message || `Code envoyé par ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
      });

      setStep('otp');
      setResendCooldown(60);
      
      // Start cooldown timer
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
        title: "Erreur",
        description: "Erreur lors de l'envoi du code"
      });
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!validateOTPCode(otp)) {
      toast({
        variant: "destructive",
        title: "Code invalide",
        description: "Le code doit contenir 6 chiffres"
      });
      return;
    }

    // Check client-side rate limiting for verification
    const fullPhoneNumber = getFullPhoneNumber();
    if (!checkClientRateLimit(`otp_verify_${fullPhoneNumber}`, 5, 15 * 60 * 1000)) {
      toast({
        variant: "destructive",
        title: "Trop de tentatives",
        description: "Veuillez attendre 15 minutes avant de réessayer."
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-phone-otp', {
        body: {
          phoneNumber: getFullPhoneNumber(),
          otp
        }
      });

      if (error || data?.error) {
        toast({
          variant: "destructive",
          title: "Erreur de vérification",
          description: data?.error || error.message || "Code OTP invalide"
        });
        return;
      }

      if (data.success) {
        toast({
          title: "Numéro vérifié!",
          description: "Maintenant complétez vos informations personnelles."
        });
        onSuccess(getFullPhoneNumber());
      }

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

  const handlePhoneChange = (value: string) => {
    setPhoneNumber(formatPhoneNumber(value));
  };

  const isPhoneValid = validateTogoPhone(phoneNumber);

  if (step === 'phone') {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="phone-signup">Numéro de téléphone (Togo)</Label>
          <div className="relative">
            <Input
              id="phone-signup"
              type="tel"
              value={phoneNumber}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="90 08 75 74"
              className="pr-10"
              maxLength={11}
              required
            />
            <div className="absolute right-3 top-3">
              {isPhoneValid ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : phoneNumber.length > 0 ? (
                <AlertCircle className="w-4 h-4 text-red-500" />
              ) : null}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Format: commence par 7 ou 9, 8 chiffres au total
          </p>
        </div>

        <div className="space-y-2">
          <Label>Méthode d'envoi</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={channel === 'sms' ? 'default' : 'outline'}
              onClick={() => setChannel('sms')}
              className="flex-1"
            >
              <Phone className="w-4 h-4 mr-2" />
              SMS
            </Button>
            <Button
              type="button"
              variant={channel === 'whatsapp' ? 'default' : 'outline'}
              onClick={() => setChannel('whatsapp')}
              className="flex-1"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
          </div>
        </div>

        <Button
          onClick={sendOTP}
          className="w-full"
          disabled={!isPhoneValid || loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Envoi en cours...
            </>
          ) : (
            `Envoyer le code par ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center space-y-2">
        <Badge variant="secondary" className="mb-2">
          <Phone className="w-3 h-3 mr-1" />
          {getFullPhoneNumber()}
        </Badge>
        <p className="text-sm text-muted-foreground">
          Code de vérification envoyé par {channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="otp-input">Code de vérification</Label>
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

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setStep('phone')}
          className="flex-1"
          disabled={loading}
        >
          Retour
        </Button>
        <Button
          onClick={verifyOTP}
          className="flex-1"
          disabled={otp.length !== 6 || loading}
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
          onClick={sendOTP}
          disabled={resendCooldown > 0 || loading}
        >
          {resendCooldown > 0 
            ? `Renvoyer dans ${resendCooldown}s`
            : "Renvoyer le code"
          }
        </Button>
      </div>
    </div>
  );
};