import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Phone, Lock, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface LoginFormProps {
  onSuccess?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess }) => {
  const { signInWithPhone } = useAuth();
  const { toast } = useToast();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  };

  const validateTogoPhone = (phone: string) => {
    const digits = phone.replace(/\s/g, '');
    return /^[79][0-9]{7}$/.test(digits);
  };

  const handlePhoneChange = (value: string) => {
    setPhoneNumber(formatPhoneNumber(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateTogoPhone(phoneNumber)) {
      toast({
        variant: "destructive",
        title: "Numéro invalide",
        description: "Le numéro doit commencer par 7 ou 9 et contenir 8 chiffres."
      });
      return;
    }

    if (password.length < 6) {
      toast({
        variant: "destructive",
        title: "Mot de passe invalide",
        description: "Le mot de passe doit contenir au moins 6 caractères."
      });
      return;
    }

    setLoading(true);
    
    // Clean phone number
    const cleanPhone = phoneNumber.replace(/\s/g, '');
    
    // Try multiple phone number formats that might be in the database
    const phoneFormats = [
      `+228${cleanPhone}`,      // +22897475769
      `228${cleanPhone}`,       // 22897475769 (format in DB)
      cleanPhone                // 97475769 (just the local number)
    ];
    
    console.log('Trying phone formats:', phoneFormats);
    
    let loginSuccessful = false;
    let lastError = null;
    
    // Try each format until one works
    for (const phoneFormat of phoneFormats) {
      try {
        console.log('Attempting login with phone format:', phoneFormat);
        const { error } = await signInWithPhone(phoneFormat, password);
        
        if (!error) {
          loginSuccessful = true;
          break;
        } else {
          lastError = error;
          console.log('Login failed with format', phoneFormat, ':', error);
        }
      } catch (err) {
        console.log('Exception with format', phoneFormat, ':', err);
        lastError = err;
      }
    }
    
    if (loginSuccessful) {
      toast({
        title: "Connexion réussie",
        description: "Bienvenue sur Zemoz!"
      });
      onSuccess?.();
    } else {
      // All formats failed
      let errorMessage = "Numéro de téléphone ou mot de passe incorrect";
      
      if (lastError?.message.includes('Invalid login credentials')) {
        errorMessage = "Numéro de téléphone ou mot de passe incorrect";
      } else if (lastError?.message.includes('User not found')) {
        errorMessage = "Numéro non reconnu, veuillez créer un compte";
      }
      
      toast({
        variant: "destructive",
        title: "Erreur de connexion",
        description: errorMessage
      });
    }
    
    setLoading(false);
  };

  const isFormValid = validateTogoPhone(phoneNumber) && password.length >= 6;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold">Connexion</h3>
        <p className="text-sm text-muted-foreground">
          Connectez-vous avec votre numéro de téléphone
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-phone">Numéro de téléphone</Label>
          <div className="relative">
            <div className="absolute left-3 top-3 flex items-center">
              <Phone className="w-4 h-4 text-muted-foreground mr-2" />
              <span className="text-sm text-muted-foreground">+228</span>
            </div>
            <Input
              id="login-phone"
              type="tel"
              value={phoneNumber}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="90 08 75 74"
              className="pl-20"
              maxLength={11}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="login-password">Mot de passe</Label>
          <div className="relative">
            <div className="absolute left-3 top-3">
              <Lock className="w-4 h-4 text-muted-foreground" />
            </div>
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Votre mot de passe"
              className="pl-10 pr-10"
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      <Button 
        type="submit" 
        className="w-full" 
        disabled={!isFormValid || loading}
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Connexion en cours...
          </>
        ) : (
          "Se connecter"
        )}
      </Button>
    </form>
  );
};