import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCircle, AlertCircle, Loader2, User, Mail, Calendar, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface PersonalInfoFormProps {
  phoneNumber: string;
  password: string;
  verifiedOtp: string;
  onSuccess: () => void;
  onBack: () => void;
}

interface FormData {
  firstName: string;
  lastName: string;
  age: string;
  email: string;
  acceptTerms: boolean;
}

interface ValidationState {
  [key: string]: boolean | null;
}

export const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({
  phoneNumber,
  password,
  verifiedOtp,
  onSuccess,
  onBack
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    age: '',
    email: '',
    acceptTerms: false
  });

  const [validation, setValidation] = useState<ValidationState>({
    firstName: null,
    lastName: null,
    age: null,
    email: null
  });

  const validateEmail = (email: string) => {
    if (!email) return true; // Email is optional
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateAge = (age: string) => {
    const ageNum = parseInt(age);
    return !isNaN(ageNum) && ageNum >= 18;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Real-time validation
    let isValid = false;
    switch (field) {
      case 'firstName':
      case 'lastName':
        isValid = value.trim().length > 0;
        break;
      case 'age':
        isValid = validateAge(value);
        break;
      case 'email':
        isValid = validateEmail(value);
        break;
    }
    
    setValidation(prev => ({ ...prev, [field]: isValid }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFormValid) {
      toast({
        variant: "destructive",
        title: "Formulaire incomplet",
        description: "Veuillez remplir tous les champs requis correctement."
      });
      return;
    }

    setLoading(true);

    const userData = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      username: formData.firstName.trim() + '_' + formData.lastName.trim(), // Generate username
      age: parseInt(formData.age),
      address: formData.email.trim() || 'Non spécifiée', // Use email as address for now
      password
    };

    try {
      console.log('Creating account with phone number:', phoneNumber);
      console.log('User data:', userData);
      
      const { data, error } = await supabase.functions.invoke('verify-phone-otp', {
        body: {
          phoneNumber,
          otp: verifiedOtp, // Use the actual verified OTP code
          userData
        }
      });

      console.log('Response from verify-phone-otp:', { data, error });

      if (error) {
        console.error('Supabase function error:', error);
        toast({
          variant: "destructive",
          title: "Erreur de création",
          description: error.message || "Erreur lors de la création du compte"
        });
      } else if (data?.error) {
        console.error('Function returned error:', data.error);
        toast({
          variant: "destructive",
          title: "Erreur de création",
          description: data.error || "Erreur lors de la création du compte"
        });
      } else if (data?.success) {
        toast({
          title: "Compte créé avec succès!",
          description: "Vous pouvez maintenant vous connecter avec votre numéro de téléphone."
        });
        onSuccess();
      } else {
        console.error('Unexpected response format:', data);
        toast({
          variant: "destructive",
          title: "Erreur de création",
          description: "Format de réponse inattendu"
        });
      }
    } catch (error) {
      console.error('Account creation error:', error);
      toast({
        variant: "destructive",
        title: "Erreur d'inscription",
        description: "Une erreur inattendue s'est produite. Veuillez réessayer."
      });
    } finally {
      setLoading(false);
    }
  };

  const getValidationIcon = (field: string) => {
    const isValid = validation[field];
    const hasValue = formData[field as keyof FormData];
    
    if (isValid === true) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (isValid === false && hasValue) {
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
    return null;
  };

  const isFormValid = 
    validation.firstName === true &&
    validation.lastName === true &&
    validation.age === true &&
    validation.email !== false && // null (empty) or true (valid email)
    formData.acceptTerms;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold">Informations personnelles</h3>
        <p className="text-sm text-muted-foreground">
          Complétez votre profil pour finaliser la création de votre compte
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">Prénom *</Label>
            <div className="relative">
              <div className="absolute left-3 top-3">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
              <Input
                id="firstName"
                type="text"
                value={formData.firstName}
                onChange={(e) => handleInputChange('firstName', e.target.value)}
                placeholder="Votre prénom"
                className="pl-10 pr-10"
                required
              />
              <div className="absolute right-3 top-3">
                {getValidationIcon('firstName')}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName">Nom *</Label>
            <div className="relative">
              <div className="absolute left-3 top-3">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
              <Input
                id="lastName"
                type="text"
                value={formData.lastName}
                onChange={(e) => handleInputChange('lastName', e.target.value)}
                placeholder="Votre nom"
                className="pl-10 pr-10"
                required
              />
              <div className="absolute right-3 top-3">
                {getValidationIcon('lastName')}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="age">Âge *</Label>
          <div className="relative">
            <div className="absolute left-3 top-3">
              <Calendar className="w-4 h-4 text-muted-foreground" />
            </div>
            <Input
              id="age"
              type="number"
              value={formData.age}
              onChange={(e) => handleInputChange('age', e.target.value)}
              placeholder="Votre âge (minimum 18 ans)"
              className="pl-10 pr-10"
              min="18"
              required
            />
            <div className="absolute right-3 top-3">
              {getValidationIcon('age')}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Vous devez avoir au moins 18 ans pour créer un compte
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email (optionnel)</Label>
          <div className="relative">
            <div className="absolute left-3 top-3">
              <Mail className="w-4 h-4 text-muted-foreground" />
            </div>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              placeholder="votre.email@exemple.com"
              className="pl-10 pr-10"
            />
            <div className="absolute right-3 top-3">
              {getValidationIcon('email')}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            L'email est optionnel mais recommandé pour la récupération de compte
          </p>
        </div>

        <div className="flex items-center space-x-2 p-4 bg-muted/50 rounded-lg">
          <Checkbox
            id="terms"
            checked={formData.acceptTerms}
            onCheckedChange={(checked) => 
              setFormData(prev => ({ ...prev, acceptTerms: checked as boolean }))
            }
            required
          />
          <Label htmlFor="terms" className="text-sm leading-relaxed cursor-pointer">
            J'ai lu et j'accepte les{' '}
            <button
              type="button"
              className="text-primary underline hover:no-underline"
              onClick={() => window.open('/terms', '_blank')}
            >
              conditions générales d'utilisation
            </button>
            {' *'}
          </Label>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="flex-1"
          disabled={loading}
        >
          Retour
        </Button>
        <Button
          type="submit"
          className="flex-1"
          disabled={!isFormValid || loading}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Création en cours...
            </>
          ) : (
            "Créer mon compte"
          )}
        </Button>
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