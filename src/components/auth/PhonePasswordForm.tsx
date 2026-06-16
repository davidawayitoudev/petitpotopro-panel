import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Mail, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface EmailPasswordFormProps {
  onNext: (email: string, password: string) => void;
}

export const PhonePasswordForm: React.FC<EmailPasswordFormProps> = ({ onNext }) => {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateEmail(email)) {
      toast({
        variant: "destructive",
        title: "Email invalide",
        description: "Veuillez entrer une adresse email valide."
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
      onNext(email, password);
    } finally {
      setLoading(false);
    }
  };

  const isEmailValid = validateEmail(email);
  const isPasswordValid = password.length >= 6;
  const isConfirmPasswordValid = confirmPassword === password && confirmPassword.length > 0;
  const isFormValid = isEmailValid && isPasswordValid && isConfirmPasswordValid;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Adresse Email *</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.com"
              className="pl-10 pr-10"
              required
            />
            <div className="absolute right-3 top-3">
              {isEmailValid ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : email.length > 0 ? (
                <AlertCircle className="w-4 h-4 text-red-500" />
              ) : null}
            </div>
          </div>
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
            "Continuer vers la vérification"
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