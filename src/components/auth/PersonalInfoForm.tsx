import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCircle, AlertCircle, Loader2, User, Phone, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast'; // Importer notre nouveau client API
import { api } from '@/lib/api'; // Importer notre nouveau client API
interface PersonalInfoFormProps {
  email: string; // L'email vérifié de l'étape précédente
  password: string;
  onSuccess: () => void;
  onBack: () => void;
}

interface FormData {
  firstName: string;
  lastName: string;
  age: string;
  email: string;
  phone: string; // Nouveau champ optionnel
  acceptTerms: boolean;
}

interface ValidationState {
  [key: string]: boolean | null;
}
export const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({
  email: verifiedEmail, // Renommé pour éviter la confusion avec le champ email du formulaire
  password,
  onSuccess,
  onBack
}) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    age: '',
    email: verifiedEmail, // L'email est pré-rempli et obligatoire
    phone: '', // Le téléphone est optionnel
    acceptTerms: false
  });

  const [validation, setValidation] = useState<ValidationState>({
    firstName: null,
    lastName: null,
    age: null,
    phone: null,
  });

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateTogoPhone = (phone: string) => {
    const digits = phone.replace(/\s/g, '');
    return /^[79][0-9]{7}$/.test(digits);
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
      case 'phone':
        isValid = validateTogoPhone(value);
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

    // Le payload doit correspondre à votre DTO `UserRegisterDTO`
    const userData = {
      firstname: formData.firstName.trim(),
      lastname: formData.lastName.trim(),
      email: verifiedEmail,
      phone: `+228${formData.phone.replace(/\s/g, '')}`,
      password: password,
      confirmPass: password,
      sex: 'MALE',
      country: 'Togo',
      avatar: '',
    };

    try {
      console.log('Creating account with data:', userData);
      
      // L'OTP a déjà été vérifié à l'étape précédente avec /auth/verifyOtp
      const { data } = await api.post('/users/register', userData);

      console.log('Response from /users/register:', { data });

      if (data && data.id) { // Une réponse réussie contient un utilisateur avec un ID
        toast({
          title: "Compte créé avec succès!",
          description: "Vous pouvez maintenant vous connecter avec votre numéro de téléphone."
        });
        onSuccess();
      } else {
        toast({
          variant: "destructive",
          title: "Erreur de création",
          description: data?.message || "Erreur lors de la création du compte."
        });
      }
    } catch (error: any) {
      console.error('Account creation error:', error);
      
      let errorMessage = "Une erreur inattendue s'est produite. Veuillez réessayer.";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      const serverMessage = error.response?.data?.message || "Une erreur inattendue s'est produite.";
      const displayMessage = error.response?.status === 409
        ? "Ce numéro de téléphone ou cet email est déjà associé à un compte. Veuillez vous connecter."
        : serverMessage;
      toast({
        variant: "destructive",
        title: "Erreur d'inscription",
        description: displayMessage,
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
    validation.phone === true &&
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
          <Label htmlFor="phone">Numéro de téléphone *</Label>
          <div className="relative">
            <div className="absolute left-3 top-3 flex items-center">
              <Phone className="w-4 h-4 text-muted-foreground mr-2" />
              <span className="text-sm text-muted-foreground">+228</span>
            </div>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              placeholder="90 08 75 74"
              className="pl-20 pr-10"
              maxLength={11}
              required
            />
            <div className="absolute right-3 top-3">
              {getValidationIcon('phone')}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Numéro togolais commençant par 7 ou 9 (8 chiffres)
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
              onClick={() => {
                // Simulation d'ouverture des conditions
                alert('Conditions générales d\'utilisation (simulation)');
              }}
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