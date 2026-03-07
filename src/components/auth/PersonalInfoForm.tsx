import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCircle, AlertCircle, Loader2, User, Mail, Calendar, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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

// Simuler un stockage local des utilisateurs
const mockUserDatabase: Array<{
  phoneNumber: string;
  password: string;
  firstName: string;
  lastName: string;
  age: number;
  email?: string;
}> = [];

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
      console.log('Verified OTP:', verifiedOtp);

      // Simuler un délai d'appel API
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Simulation de vérification OTP
      if (!verifiedOtp || verifiedOtp.length < 4) {
        throw new Error('Code OTP invalide ou manquant');
      }

      // Simuler 10% de chance d'erreur
      if (Math.random() < 0.1) {
        throw new Error('Erreur simulée de création de compte');
      }

      // Vérifier si le numéro existe déjà (simulation)
      const existingUser = mockUserDatabase.find(u => u.phoneNumber === phoneNumber);
      if (existingUser) {
        throw new Error('Un compte avec ce numéro de téléphone existe déjà');
      }

      // Ajouter l'utilisateur à la base de données mockée
      mockUserDatabase.push({
        phoneNumber,
        password,
        firstName: userData.firstName,
        lastName: userData.lastName,
        age: userData.age,
        email: formData.email || undefined
      });

      console.log('User created successfully:', {
        phoneNumber,
        ...userData,
        otpVerified: true
      });

      // Simulation de succès
      toast({
        title: "Compte créé avec succès!",
        description: "Vous pouvez maintenant vous connecter avec votre numéro de téléphone."
      });
      
      onSuccess();
      
    } catch (error) {
      console.error('Account creation error:', error);
      
      let errorMessage = "Une erreur inattendue s'est produite. Veuillez réessayer.";
      
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      toast({
        variant: "destructive",
        title: "Erreur d'inscription",
        description: errorMessage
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