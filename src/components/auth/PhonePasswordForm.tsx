import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Phone, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

interface PhonePasswordFormProps {
  onNext: (phoneNumber: string, password: string) => void;
}

// Base de données mockée des utilisateurs existants
const mockExistingUsers = [
  { phone: '+22890123456', username: 'Koffi A.' },
  { phone: '+22891234567', username: 'Komlan D.' },
  { phone: '+22892345678', username: 'Mawuko S.' },
  { phone: '+22893456789', username: 'Sénam H.' },
];

export const PhonePasswordForm: React.FC<PhonePasswordFormProps> = ({ onNext }) => {
  const { toast } = useToast();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    if (password !== confirmPassword) {
      toast({
        variant: "destructive",
        title: "Mots de passe différents",
        description: "Les mots de passe ne correspondent pas."
      });
      return;
    }

    setLoading(true);

    try {
      // Simuler un délai réseau
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Simuler 10% de chance d'erreur réseau
      if (Math.random() < 0.1) {
        throw new Error('Erreur réseau simulée');
      }

      const cleanPhone = phoneNumber.replace(/\s/g, '');
      const fullPhoneNumber = `+228${cleanPhone}`; // En supposant que l'API attend le préfixe +228
      
      console.log('Checking for existing account with phone:', fullPhoneNumber);
      
      // Utiliser le nouvel endpoint de l'API pour rechercher un utilisateur par téléphone
      try {
        const { data: existingUser } = await api.get('/users/search', {
          params: { phone: fullPhoneNumber }
        });

        // Si la requête réussit, cela signifie qu'un utilisateur a été trouvé
        if (existingUser && existingUser.id) {
          console.log('Existing user found:', existingUser);
          toast({
            variant: "destructive",
            title: "Compte existant",
            description: `Un compte est déjà enregistré avec ce numéro. Veuillez vous connecter ou contacter le support.`
          });
          setLoading(false);
          return;
        }
      } catch (searchError: any) {
        // Une erreur 404 Not Found est le résultat attendu si l'utilisateur n'existe pas.
        // Nous pouvons l'ignorer en toute sécurité et continuer.
        if (searchError.response?.status !== 404) {
          // Pour toute autre erreur (500, erreur réseau, etc.), nous devons nous arrêter et informer l'utilisateur.
          console.error('Error checking for existing user:', searchError);
          toast({ variant: "destructive", title: "Erreur de vérification", description: "Impossible de vérifier le numéro. Veuillez réessayer." });
          setLoading(false);
          return;
        }
      }

      console.log('No existing user found, proceeding with registration');
      
      // Simuler un délai avant de passer à l'étape suivante
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Si aucun compte existant, continuer vers la vérification SMS
      onNext(fullPhoneNumber, password);
      
    } catch (error) {
      console.error('Error during phone check:', error);
      
      let errorMessage = "Une erreur inattendue s'est produite. Veuillez réessayer.";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast({
        variant: "destructive",
        title: "Erreur",
        description: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  const isPhoneValid = validateTogoPhone(phoneNumber);
  const isPasswordValid = password.length >= 6;
  const isConfirmPasswordValid = confirmPassword === password && confirmPassword.length > 0;
  const isFormValid = isPhoneValid && isPasswordValid && isConfirmPasswordValid;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="phone">Numéro de téléphone (Togo) *</Label>
          <div className="relative">
            <div className="absolute left-3 top-3 flex items-center">
              <Phone className="w-4 h-4 text-muted-foreground mr-2" />
              <span className="text-sm text-muted-foreground">+228</span>
            </div>
            <Input
              id="phone"
              type="tel"
              value={phoneNumber}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="90 08 75 74"
              className="pl-20 pr-10"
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
          <Label htmlFor="password">Mot de passe *</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 caractères"
              className="pr-10"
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
          <div className="flex items-center gap-2">
            {isPasswordValid ? (
              <CheckCircle className="w-4 h-4 text-green-500" />
            ) : password.length > 0 ? (
              <AlertCircle className="w-4 h-4 text-red-500" />
            ) : null}
            <p className="text-xs text-muted-foreground">
              Le mot de passe doit contenir au moins 6 caractères
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmation du mot de passe *</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirmez votre mot de passe"
              className="pr-10"
              required
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {isConfirmPasswordValid ? (
              <CheckCircle className="w-4 h-4 text-green-500" />
            ) : confirmPassword.length > 0 ? (
              <AlertCircle className="w-4 h-4 text-red-500" />
            ) : null}
            <p className="text-xs text-muted-foreground">
              Les mots de passe doivent être identiques
            </p>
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
            Vérification en cours...
          </>
        ) : (
          "Continuer vers la vérification SMS"
        )}
      </Button>
      
      {/* Logo TJ en bas du formulaire */}
      <div className="flex justify-center mt-6 pt-4 border-t border-gray-100">
        <div className="w-16 h-16 rounded-lg overflow-hidden shadow-sm bg-white p-1">
          <img 
            src="/images/tensecur.jpg" 
            alt="Tensecur Logo" 
            className="w-full h-full object-contain"
            onError={(e) => {
              // Fallback si l'image n'existe pas
              e.currentTarget.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>';
            }}
          />
        </div>
      </div>
    </form>
  );
};