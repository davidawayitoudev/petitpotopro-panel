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
import { PhoneAuth } from '@/components/PhoneAuth';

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

interface PhoneFormData {
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  age: string;
  address: string;
  username: string;
  acceptTerms: boolean;
}

interface ValidationState {
  [key: string]: boolean | null;
}

const Auth = () => {
  const { user, signInWithGoogle, signInWithEmail, signInWithPhone, signUpWithEmail } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [authMode, setAuthMode] = useState<'login' | 'email-signup' | 'phone-signup'>('login');
  const [loginType, setLoginType] = useState<'email' | 'phone'>('email');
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

  const [phoneFormData, setPhoneFormData] = useState<PhoneFormData>({
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    age: '',
    address: '',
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

  const [verifiedPhoneNumber, setVerifiedPhoneNumber] = useState('');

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

  // Debounce username checking for email signup
  useEffect(() => {
    if (formData.username && authMode === 'email-signup') {
      const timeout = setTimeout(() => {
        checkUsernameExists(formData.username);
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [formData.username, authMode, checkUsernameExists]);

  // Debounce username checking for phone signup
  useEffect(() => {
    if (phoneFormData.username && authMode === 'phone-signup') {
      const timeout = setTimeout(() => {
        checkUsernameExists(phoneFormData.username);
      }, 500);
      
      return () => clearTimeout(timeout);
    }
  }, [phoneFormData.username, authMode, checkUsernameExists]);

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
    if (authMode === 'email-signup' && !isStep1Valid) return;
    if (authMode === 'phone-signup' && !isPhoneStep1Valid) return;
    setStep(2);
  };

  const handlePhoneInputChange = (field: string, value: string) => {
    let processedValue = value;
    if (field === 'phoneNumber') {
      processedValue = formatPhoneNumber(value);
    }
    
    setPhoneFormData(prev => ({
      ...prev,
      [field]: processedValue
    }));

    // Real-time validation for phone form
    let isValid = false;
    switch (field) {
      case 'password':
        isValid = value.length >= 6;
        break;
      case 'confirmPassword':
        isValid = value === phoneFormData.password;
        break;
      case 'firstName':
      case 'lastName':
      case 'address':
        isValid = value.trim().length > 0;
        break;
      case 'username':
        isValid = value.trim().length > 0;
        if (field === 'username') return; // Let async check handle it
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

  const handlePhoneVerificationSuccess = (phoneNumber: string) => {
    setVerifiedPhoneNumber(phoneNumber);
    setStep(2); // Move to personal info step
  };

  const handlePhoneSignUpSuccess = () => {
    // Reset forms
    setPhoneFormData({
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
      age: '',
      address: '',
      username: '',
      acceptTerms: false
    });
    setVerifiedPhoneNumber('');
    setStep(1);
    setAuthMode('login');
    
    // Navigate to login
    navigate('/auth');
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

  const handlePhoneSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // Format phone number for Togo (+228)
    const fullPhoneNumber = `+228${formData.phoneNumber.replace(/\s/g, '')}`;
    
    const { error } = await signInWithPhone(fullPhoneNumber, formData.password);
    if (error) {
      toast({
        variant: "destructive",
        title: "Erreur de connexion",
        description: "Numéro de téléphone ou mot de passe incorrect"
      });
    }
    setLoading(false);
  };

  const handlePhoneSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Final validation before submission
    if (!isPhoneStep2Valid) {
      toast({
        variant: "destructive",
        title: "Formulaire incomplet",
        description: "Veuillez remplir tous les champs requis correctement."
      });
      setLoading(false);
      return;
    }

    // Double-check username availability
    const usernameExists = await checkUsernameExists(phoneFormData.username);
    if (usernameExists) {
      setLoading(false);
      return;
    }

    const userData = {
      firstName: phoneFormData.firstName.trim(),
      lastName: phoneFormData.lastName.trim(),
      age: parseInt(phoneFormData.age),
      address: phoneFormData.address.trim(),
      phoneNumber: verifiedPhoneNumber,
      username: phoneFormData.username.trim(),
      password: phoneFormData.password
    };

    try {
      console.log('Creating account with phone number:', verifiedPhoneNumber);
      console.log('User data:', userData);
      
      const { data, error } = await supabase.functions.invoke('verify-phone-otp', {
        body: {
          phoneNumber: verifiedPhoneNumber,
          otp: 'verified', // Phone already verified in step 1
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
        handlePhoneSignUpSuccess();
      } else {
        console.error('Unexpected response format:', data);
        toast({
          variant: "destructive",
          title: "Erreur de création",
          description: "Format de réponse inattendu"
        });
      }
    } catch (error) {
      console.error('Phone signup error:', error);
      toast({
        variant: "destructive",
        title: "Erreur d'inscription",
        description: "Une erreur inattendue s'est produite. Veuillez réessayer."
      });
    } finally {
      setLoading(false);
    }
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
        setAuthMode('login');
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

  const isStep1Valid = formData.email && formData.password && (authMode === 'login' || (formData.confirmPassword && validation.email && validation.password && validation.confirmPassword));
  
  const isPhoneStep1Valid = phoneFormData.password && phoneFormData.password.length >= 6;
  
  const isStep2Valid = authMode === 'email-signup' && 
    validation.firstName && 
    validation.lastName && 
    validation.age && 
    validation.address && 
    validation.phoneNumber && 
    validation.username === true && 
    !usernameError && 
    formData.acceptTerms;

  const isPhoneStep2Valid = authMode === 'phone-signup' &&
    validation.firstName && 
    validation.lastName && 
    validation.age && 
    validation.address && 
    validation.password &&
    validation.confirmPassword &&
    validation.username === true && 
    !usernameError && 
    phoneFormData.acceptTerms;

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
            {authMode === 'login' ? "Connectez-vous pour parier" : "Créez votre compte"}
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
          <Tabs value={authMode} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="login" onClick={() => setAuthMode('login')}>
                Connexion
              </TabsTrigger>
              <TabsTrigger value="email-signup" onClick={() => setAuthMode('email-signup')}>
                <Mail className="w-4 h-4 mr-1" />
                Email
              </TabsTrigger>
              <TabsTrigger value="phone-signup" onClick={() => setAuthMode('phone-signup')}>
                <Phone className="w-4 h-4 mr-1" />
                Téléphone
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-4">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={loginType === 'email' ? 'default' : 'outline'}
                    onClick={() => setLoginType('email')}
                    className="flex-1"
                  >
                    <Mail className="w-4 h-4 mr-2" />
                    Email
                  </Button>
                  <Button
                    type="button"
                    variant={loginType === 'phone' ? 'default' : 'outline'}
                    onClick={() => setLoginType('phone')}
                    className="flex-1"
                  >
                    <Phone className="w-4 h-4 mr-2" />
                    Téléphone
                  </Button>
                </div>

                {loginType === 'email' && (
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
                      {loading ? "Connexion..." : "Se connecter avec email"}
                    </Button>
                  </form>
                )}

                {loginType === 'phone' && (
                  <form onSubmit={handlePhoneSignIn} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-phone">Numéro de téléphone (Togo)</Label>
                      <div className="relative">
                        <Input 
                          id="login-phone" 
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

                    <div className="space-y-2">
                      <Label htmlFor="phone-password">Mot de passe</Label>
                      <div className="relative">
                        <Input 
                          id="phone-password" 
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
                      {loading ? "Connexion..." : "Se connecter avec téléphone"}
                    </Button>
                  </form>
                )}
              </div>
            </TabsContent>

            <TabsContent value="email-signup" className="space-y-4">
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

            <TabsContent value="phone-signup" className="space-y-4">
              {step === 1 && (
                <PhoneAuth 
                  onSuccess={handlePhoneVerificationSuccess}
                />
              )}
              
              {step === 2 && (
                <form onSubmit={handlePhoneSignUp} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone-firstname">Prénom *</Label>
                      <div className="relative">
                        <Input
                          id="phone-firstname"
                          type="text"
                          value={phoneFormData.firstName}
                          onChange={(e) => handlePhoneInputChange('firstName', e.target.value)}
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
                      <Label htmlFor="phone-lastname">Nom *</Label>
                      <div className="relative">
                        <Input
                          id="phone-lastname"
                          type="text"
                          value={phoneFormData.lastName}
                          onChange={(e) => handlePhoneInputChange('lastName', e.target.value)}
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
                    <Label htmlFor="phone-username">Nom d'utilisateur *</Label>
                    <div className="relative">
                      <Input
                        id="phone-username"
                        type="text"
                        value={phoneFormData.username}
                        onChange={(e) => handlePhoneInputChange('username', e.target.value)}
                        placeholder="Choisissez un nom d'utilisateur"
                        className="pr-10"
                        required
                      />
                      <div className="absolute right-3 top-3">
                        {getValidationIcon('username')}
                      </div>
                    </div>
                    {usernameError && (
                      <p className="text-xs text-red-500">{usernameError}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone-age">Âge *</Label>
                      <div className="relative">
                        <Input
                          id="phone-age"
                          type="number"
                          value={phoneFormData.age}
                          onChange={(e) => handlePhoneInputChange('age', e.target.value)}
                          placeholder="18"
                          min="18"
                          className="pr-10"
                          required
                        />
                        <div className="absolute right-3 top-3">
                          {getValidationIcon('age')}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Vous devez avoir au moins 18 ans
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone-address">Adresse *</Label>
                      <div className="relative">
                        <Input
                          id="phone-address"
                          type="text"
                          value={phoneFormData.address}
                          onChange={(e) => handlePhoneInputChange('address', e.target.value)}
                          placeholder="Votre adresse"
                          className="pr-10"
                          required
                        />
                        <div className="absolute right-3 top-3">
                          {getValidationIcon('address')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone-password">Mot de passe *</Label>
                    <div className="relative">
                      <Input
                        id="phone-password"
                        type={showPassword ? 'text' : 'password'}
                        value={phoneFormData.password}
                        onChange={(e) => handlePhoneInputChange('password', e.target.value)}
                        placeholder="Au moins 6 caractères"
                        className="pr-20"
                        required
                      />
                      <div className="absolute right-3 top-3 flex items-center gap-2">
                        {getValidationIcon('password')}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowPassword(!showPassword)}
                          className="h-6 w-6 p-0"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Le mot de passe doit contenir au moins 6 caractères
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone-confirm-password">Confirmer le mot de passe *</Label>
                    <div className="relative">
                      <Input
                        id="phone-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={phoneFormData.confirmPassword}
                        onChange={(e) => handlePhoneInputChange('confirmPassword', e.target.value)}
                        placeholder="Confirmez votre mot de passe"
                        className="pr-20"
                        required
                      />
                      <div className="absolute right-3 top-3 flex items-center gap-2">
                        {getValidationIcon('confirmPassword')}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="h-6 w-6 p-0"
                        >
                          {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                    {phoneFormData.confirmPassword && !validation.confirmPassword && (
                      <p className="text-xs text-red-500">Les mots de passe ne correspondent pas</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="phone-terms"
                      checked={phoneFormData.acceptTerms}
                      onCheckedChange={(checked) => setPhoneFormData(prev => ({ ...prev, acceptTerms: !!checked }))}
                    />
                    <Label htmlFor="phone-terms" className="text-sm">
                      J'accepte les{' '}
                      <Link to="/terms" className="text-primary hover:underline">
                        conditions d'utilisation
                      </Link>
                    </Label>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setStep(1)}
                      className="flex-1"
                      disabled={loading}
                    >
                      Retour
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={!isPhoneStep2Valid || loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Création...
                        </>
                      ) : (
                        'Créer le compte'
                      )}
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