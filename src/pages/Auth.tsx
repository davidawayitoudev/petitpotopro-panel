import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, EyeOff, Phone, Mail, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  age: string;
  address: string;
  phoneNumber: string;
  username: string;
  acceptTerms: boolean;
}

interface ValidationState {
  [key: string]: boolean | null;
}

const Auth = () => {
  const { user, signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState('');
  
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    age: '',
    address: '',
    phoneNumber: '',
    username: '',
    acceptTerms: false
  });
  
  const [validation, setValidation] = useState<ValidationState>({
    email: null,
    password: null,
    confirmPassword: null,
    firstName: null,
    lastName: null,
    age: null,
    address: null,
    phoneNumber: null,
    username: null
  });

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePhone = (phone: string) => /^[79][0-9]{7}$/.test(phone.replace(/\s/g, ''));
  const validateAge = (age: string) => {
    const ageNum = parseInt(age);
    return !isNaN(ageNum) && ageNum >= 18;
  };

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
  };

  // Debounced username check
  const checkUsernameExists = useCallback(async (username: string) => {
    if (!username || username.trim().length === 0) {
      setUsernameError('');
      return false;
    }

    setCheckingUsername(true);
    setUsernameError('');
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', username.trim())
        .maybeSingle();
      
      if (error) {
        console.error('Error checking username:', error);
        setUsernameError('Erreur lors de la vérification du nom d\'utilisateur');
        return false;
      }
      
      const exists = !!data;
      if (exists) {
        setUsernameError('Ce nom d\'utilisateur est déjà pris');
        setValidation(prev => ({ ...prev, username: false }));
      } else {
        setUsernameError('');
        setValidation(prev => ({ ...prev, username: true }));
      }
      
      return exists;
    } catch (error) {
      console.error('Error checking username existence:', error);
      setUsernameError('Erreur lors de la vérification du nom d\'utilisateur');
      return false;
    } finally {
      setCheckingUsername(false);
    }
  }, []);

  // Debounce username checking
  useEffect(() => {
    if (formData.username && !isLogin) {
      const timeout = setTimeout(() => {
        checkUsernameExists(formData.username);
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [formData.username, isLogin, checkUsernameExists]);

  // Redirect if already authenticated - after all hooks
  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleInputChange = (field: string, value: string) => {
    let processedValue = value;
    if (field === 'phoneNumber') {
      processedValue = formatPhoneNumber(value);
    }
    
    setFormData(prev => ({
      ...prev,
      [field]: processedValue
    }));

    // Real-time validation
    let isValid = false;
    switch (field) {
      case 'email':
        isValid = validateEmail(value);
        break;
      case 'password':
        isValid = value.length >= 6;
        break;
      case 'confirmPassword':
        isValid = value === formData.password;
        break;
      case 'firstName':
      case 'lastName':
      case 'address':
        isValid = value.trim().length > 0;
        break;
      case 'username':
        isValid = value.trim().length > 0;
        // Don't set validation here for username, let the async check handle it
        if (field === 'username') return;
        break;
      case 'age':
        isValid = validateAge(value);
        break;
      case 'phoneNumber':
        isValid = validatePhone(processedValue);
        break;
    }
    
    setValidation(prev => ({
      ...prev,
      [field]: isValid
    }));
  };

  const handleStepProgression = async () => {
    if (!isStep1Valid) return;
    setStep(2);
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      toast({
        variant: "destructive",
        title: "Erreur de connexion",
        description: error.message
      });
    }
    setLoading(false);
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signInWithEmail(formData.email, formData.password);
    if (error) {
      toast({
        variant: "destructive",
        title: "Erreur de connexion",
        description: "Email ou mot de passe incorrect"
      });
    }
    setLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Final validation before submission
    if (!isStep2Valid) {
      toast({
        variant: "destructive",
        title: "Formulaire incomplet",
        description: "Veuillez remplir tous les champs requis correctement."
      });
      setLoading(false);
      return;
    }

    // Double-check username availability
    const usernameExists = await checkUsernameExists(formData.username);
    if (usernameExists) {
      setLoading(false);
      return;
    }

    const userData = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      age: parseInt(formData.age),
      address: formData.address.trim(),
      phoneNumber: formData.phoneNumber.replace(/\s/g, ''),
      username: formData.username.trim()
    };

    try {
      const { error } = await signUpWithEmail(formData.email, formData.password, userData);
      
      if (error) {
        let errorMessage = error.message;
        
        if (error.message.includes('User already registered')) {
          errorMessage = "Cette adresse email est déjà associée à un compte existant.";
        } else if (error.message.includes('duplicate key')) {
          errorMessage = "Ce nom d'utilisateur est déjà pris. Veuillez en choisir un autre.";
        } else if (error.message.includes('Password should be at least 6 characters')) {
          errorMessage = "Le mot de passe doit contenir au moins 6 caractères.";
        }
        
        toast({
          variant: "destructive",
          title: "Erreur d'inscription",
          description: errorMessage
        });
      } else {
        toast({
          title: "Compte créé avec succès!",
          description: `Vous recevrez un e-mail pour confirmer votre inscription sur '${formData.email}'`
        });
        
        // Reset form
        setFormData({
          email: '',
          password: '',
          confirmPassword: '',
          firstName: '',
          lastName: '',
          age: '',
          address: '',
          phoneNumber: '',
          username: '',
          acceptTerms: false
        });
        setStep(1);
        setIsLogin(true);
      }
    } catch (error) {
      console.error('Signup error:', error);
      toast({
        variant: "destructive",
        title: "Erreur d'inscription",
        description: "Une erreur inattendue s'est produite. Veuillez réessayer."
      });
    } finally {
      setLoading(false);
    }
  };

  const isStep1Valid = formData.email && formData.password && (isLogin || (formData.confirmPassword && validation.email && validation.password && validation.confirmPassword));
  
  const isStep2Valid = !isLogin && 
    validation.firstName && 
    validation.lastName && 
    validation.age && 
    validation.address && 
    validation.phoneNumber && 
    validation.username === true && 
    !usernameError && 
    formData.acceptTerms;

  const getValidationIcon = (field: string) => {
    if (field === 'username' && checkingUsername) {
      return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
    }
    if (validation[field] === true) return <CheckCircle className="w-4 h-4 text-green-500" />;
    if (validation[field] === false) return <AlertCircle className="w-4 h-4 text-red-500" />;
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-secondary/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center relative">
          <CardTitle className="text-2xl font-bold text-primary">Zemoz</CardTitle>
          <CardDescription>
            {isLogin ? "Connectez-vous pour parier" : "Créez votre compte"}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Continue without login */}
          <Button onClick={() => navigate('/')} className="w-full" variant="outline">
            Continuer sans se connecter
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Ou</span>
            </div>
          </div>

          {/* Email/Phone Auth */}
          <Tabs value={isLogin ? "login" : "signup"} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login" onClick={() => setIsLogin(true)}>
                Connexion
              </TabsTrigger>
              <TabsTrigger value="signup" onClick={() => setIsLogin(false)}>
                Inscription
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-4">
              <form onSubmit={handleEmailSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Input 
                      id="email" 
                      type="email" 
                      value={formData.email} 
                      onChange={e => handleInputChange('email', e.target.value)} 
                      placeholder="votre@email.com" 
                      className="pr-10" 
                      required 
                    />
                    <div className="absolute right-3 top-3">
                      {getValidationIcon('email')}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe</Label>
                  <div className="relative">
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      value={formData.password} 
                      onChange={e => handleInputChange('password', e.target.value)} 
                      placeholder="Votre mot de passe" 
                      className="pr-10" 
                      required 
                    />
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      className="absolute right-0 top-0 h-full px-3" 
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Connexion..." : "Se connecter"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4">
              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email</Label>
                    <div className="relative">
                      <Input 
                        id="signup-email" 
                        type="email" 
                        value={formData.email} 
                        onChange={e => handleInputChange('email', e.target.value)} 
                        placeholder="votre@email.com" 
                        className="pr-10" 
                        required 
                      />
                      <div className="absolute right-3 top-3">
                        {getValidationIcon('email')}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Mot de passe (min. 6 caractères)</Label>
                    <div className="relative">
                      <Input 
                        id="signup-password" 
                        type={showPassword ? "text" : "password"} 
                        value={formData.password} 
                        onChange={e => handleInputChange('password', e.target.value)} 
                        placeholder="Votre mot de passe" 
                        className="pr-10" 
                        required 
                      />
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="absolute right-0 top-0 h-full px-3" 
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
                    <div className="relative">
                      <Input 
                        id="confirm-password" 
                        type={showConfirmPassword ? "text" : "password"} 
                        value={formData.confirmPassword} 
                        onChange={e => handleInputChange('confirmPassword', e.target.value)} 
                        placeholder="Confirmez votre mot de passe" 
                        className="pr-10" 
                        required 
                      />
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="absolute right-0 top-0 h-full px-3" 
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                    {formData.confirmPassword && !validation.confirmPassword && (
                      <p className="text-sm text-red-500">Les mots de passe ne correspondent pas</p>
                    )}
                  </div>

                  <Button 
                    onClick={handleStepProgression} 
                    className="w-full" 
                    disabled={!isStep1Valid || loading}
                  >
                    {loading ? "Vérification..." : "Continuer"}
                  </Button>
                </div>
              )}

              {step === 2 && (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">Prénom</Label>
                      <div className="relative">
                        <Input 
                          id="firstName" 
                          value={formData.firstName} 
                          onChange={e => handleInputChange('firstName', e.target.value)} 
                          placeholder="Votre prénom" 
                          className="pr-10" 
                          required 
                        />
                        <div className="absolute right-3 top-3">
                          {getValidationIcon('firstName')}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="lastName">Nom</Label>
                      <div className="relative">
                        <Input 
                          id="lastName" 
                          value={formData.lastName} 
                          onChange={e => handleInputChange('lastName', e.target.value)} 
                          placeholder="Votre nom" 
                          className="pr-10" 
                          required 
                        />
                        <div className="absolute right-3 top-3">
                          {getValidationIcon('lastName')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="age">Âge (18 ans minimum)</Label>
                    <div className="relative">
                      <Input 
                        id="age" 
                        type="number" 
                        value={formData.age} 
                        onChange={e => handleInputChange('age', e.target.value)} 
                        placeholder="Votre âge" 
                        className="pr-10" 
                        min="18" 
                        required 
                      />
                      <div className="absolute right-3 top-3">
                        {getValidationIcon('age')}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Adresse</Label>
                    <div className="relative">
                      <Input 
                        id="address" 
                        value={formData.address} 
                        onChange={e => handleInputChange('address', e.target.value)} 
                        placeholder="Votre adresse" 
                        className="pr-10" 
                        required 
                      />
                      <div className="absolute right-3 top-3">
                        {getValidationIcon('address')}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="username">Nom d'utilisateur</Label>
                    <div className="relative">
                      <Input 
                        id="username" 
                        value={formData.username} 
                        onChange={e => handleInputChange('username', e.target.value)} 
                        placeholder="Votre nom d'utilisateur" 
                        className="pr-10" 
                        required 
                      />
                      <div className="absolute right-3 top-3">
                        {getValidationIcon('username')}
                      </div>
                    </div>
                    {usernameError && (
                      <p className="text-sm text-red-500">{usernameError}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Numéro de téléphone (Togo)</Label>
                    <div className="relative">
                      <Input 
                        id="phone" 
                        type="tel" 
                        value={formData.phoneNumber} 
                        onChange={e => handleInputChange('phoneNumber', e.target.value)} 
                        placeholder="90 08 75 74" 
                        className="pr-10" 
                        required 
                      />
                      <div className="absolute right-3 top-3">
                        {getValidationIcon('phoneNumber')}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Format: commence par 7 ou 9, 8 chiffres au total
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="terms" 
                      checked={formData.acceptTerms} 
                      onCheckedChange={(checked) => setFormData(prev => ({
                        ...prev,
                        acceptTerms: checked as boolean
                      }))} 
                    />
                    <Label htmlFor="terms" className="text-sm">
                      J'accepte les{' '}
                      <Link to="/terms" className="text-primary hover:underline">
                        Conditions Générales d'Utilisation
                      </Link>
                    </Label>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setStep(1)} 
                      className="flex-1"
                    >
                      Retour
                    </Button>
                    <Button 
                      type="submit" 
                      className="flex-1" 
                      disabled={!isStep2Valid || loading}
                    >
                      {loading ? "Création..." : "Créer le compte"}
                    </Button>
                  </div>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;