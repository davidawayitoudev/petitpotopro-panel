import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';
import { PhonePasswordForm } from '@/components/auth/PhonePasswordForm';
import { SMSVerificationForm } from '@/components/auth/SMSVerificationForm';
import { PersonalInfoForm } from '@/components/auth/PersonalInfoForm';
import { LoginForm } from '@/components/auth/LoginForm';

type AuthStep = 'login' | 'signup-phone' | 'signup-verification' | 'signup-info';

interface SignupData {
  phoneNumber: string;
  password: string;
  verifiedOtp?: string;
}

const Auth = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState<AuthStep>('login');
  const [signupData, setSignupData] = useState<SignupData>({
    phoneNumber: '',
    password: ''
  });

  // Redirect if already authenticated
  if (user) {
    return <Navigate to="/" replace />;
  }

  // Step navigation handlers
  const handlePhonePasswordNext = (phoneNumber: string, password: string) => {
    setSignupData({ phoneNumber, password });
    setCurrentStep('signup-verification');
  };

  const handleSMSVerified = (otpCode: string) => {
    setSignupData(prev => ({ ...prev, verifiedOtp: otpCode }));
    setCurrentStep('signup-info');
  };

  const handleSignupSuccess = () => {
    // Reset state and go to login
    setSignupData({ phoneNumber: '', password: '' });
    setCurrentStep('login');
  };

  const handleBackToPhonePassword = () => {
    setCurrentStep('signup-phone');
  };

  const handleBackToVerification = () => {
    setCurrentStep('signup-verification');
  };

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 'login':
        return <LoginForm onSuccess={() => navigate('/')} />;
      
      case 'signup-phone':
        return (
          <PhonePasswordForm 
            onNext={handlePhonePasswordNext}
          />
        );
      
      case 'signup-verification':
        return (
          <SMSVerificationForm
            phoneNumber={signupData.phoneNumber}
            onVerified={handleSMSVerified}
            onBack={handleBackToPhonePassword}
          />
        );
      
      case 'signup-info':
        return (
          <PersonalInfoForm
            phoneNumber={signupData.phoneNumber}
            password={signupData.password}
            verifiedOtp={signupData.verifiedOtp || ''}
            onSuccess={handleSignupSuccess}
            onBack={handleBackToVerification}
          />
        );
      
      default:
        return <LoginForm onSuccess={() => navigate('/')} />;
    }
  };

  // Get step title and description
  const getStepInfo = () => {
    switch (currentStep) {
      case 'login':
        return {
          title: "Connexion à Zemoz",
          description: "Connectez-vous pour accéder à vos paris"
        };
      case 'signup-phone':
        return {
          title: "Créer un compte",
          description: "Étape 1/3 : Numéro et mot de passe"
        };
      case 'signup-verification':
        return {
          title: "Vérification SMS",
          description: "Étape 2/3 : Confirmez votre numéro"
        };
      case 'signup-info':
        return {
          title: "Informations personnelles",
          description: "Étape 3/3 : Complétez votre profil"
        };
      default:
        return {
          title: "Connexion à Zemoz",
          description: "Connectez-vous pour accéder à vos paris"
        };
    }
  };

  const stepInfo = getStepInfo();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between mb-2">
            <CardTitle className="text-2xl font-bold">Zemoz</CardTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/')}
              className="text-muted-foreground hover:text-foreground"
            >
              <Home className="w-4 h-4 mr-2" />
              Accueil
            </Button>
          </div>
          <CardDescription className="text-center">
            {stepInfo.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {currentStep === 'login' ? (
            <Tabs value="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Connexion</TabsTrigger>
                <TabsTrigger 
                  value="signup" 
                  onClick={() => setCurrentStep('signup-phone')}
                >
                  Créer un compte
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-4">
                {renderStepContent()}
              </TabsContent>
            </Tabs>
          ) : (
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold">{stepInfo.title}</h3>
              </div>
              {renderStepContent()}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;