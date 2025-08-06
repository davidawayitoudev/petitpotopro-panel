import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Phone, MessageSquare, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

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
  loading: externalLoading = false 
}) => {
  const { toast } = useToast();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<'sms' | 'whatsapp'>('sms');

  React.useEffect(() => {
    // Send OTP automatically when component mounts
    if (!otpSent) {
      sendOTP();
    }
  }, []);

  const sendOTP = async (channel?: 'sms' | 'whatsapp') => {
    const channelToUse = channel || selectedChannel;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-phone-otp', {
        body: {
          phoneNumber,
          channel: channelToUse
        }
      });

      if (error || data?.error) {
        toast({
          variant: "destructive",
          title: "Erreur d'envoi",
          description: data?.error || error.message || `Erreur lors de l'envoi du code via ${channelToUse === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
        });
        return;
      }

      toast({
        title: "Code envoyé",
        description: channelToUse === 'whatsapp' 
          ? "Vérifiez WhatsApp pour recevoir le code de vérification"
          : "Vérifiez vos SMS pour recevoir le code de vérification"
      });

      setOtpSent(true);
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
        description: `Erreur lors de l'envoi du code via ${channelToUse === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
      });
    } finally {
      setLoading(false);
    }
  };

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
      const { data, error } = await supabase.functions.invoke('verify-phone-otp', {
        body: {
          phoneNumber,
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
          title: "Code vérifié",
          description: "Votre numéro de téléphone a été vérifié avec succès"
        });
        
        onVerified(otp);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyOTP();
  };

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