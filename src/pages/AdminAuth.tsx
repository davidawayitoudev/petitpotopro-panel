import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export const AdminAuth = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState('Admin Test');
  const [email, setEmail] = useState('admin@test.com');
  const [password, setPassword] = useState('admin123456');
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

     //En dev on bypass l'API pour simplifier
     if (import.meta.env.DEV) {
       console.log('🔧 DEV mode – stub admin auth');
       const token = 'DEV_TEST_TOKEN';
       localStorage.setItem('auth_token', token);
       localStorage.setItem('refresh_token', token);
       // on peut aussi définir un utilisateur factice si besoin
       setTimeout(() => navigate('/admin'), 100);
       setIsLoading(false);
       return;
     }

    try {
      if (mode === 'register') {
        console.log('📝 Tentative de création d\'admin avec payload:', { nom: name, "email de Admin": email, password });
        
        // Créer l'admin avec les bons noms de champs
        const payload: any = {
          nom: name,
          password
        };
        payload["email de Admin"] = email;
        
        const { data } = await api.post('/admins', payload);
        
        console.log('✅ Admin créé:', data);
        toast({
          title: "Succès",
          description: "Compte admin créé! Connectez-vous maintenant",
        });
        setMode('login');
      } else {
        console.log('🔐 Tentative de connexion admin...');
        const loginPayload: any = {
          password
        };
        loginPayload["email de Admin"] = email;
        
        const { data } = await api.post('/admins/login', loginPayload);
        
        console.log('✅ Réponse login:', data);
        
        // Stocker les tokens
        if (data.accessToken) {
          localStorage.setItem('auth_token', data.accessToken);
          console.log('✅ auth_token stocké');
        }
        if (data.refreshToken) {
          localStorage.setItem('refresh_token', data.refreshToken);
          console.log('✅ refresh_token stocké');
        }
        
        toast({
          title: "Connecté",
          description: "Redirection vers l'admin...",
        });
        
        // Rediriger vers l'admin après un court délai
        setTimeout(() => navigate('/admin'), 500);
      }
    } catch (error: any) {
      console.error('❌ Erreur complète:', {
        status: error.response?.status,
        message: error.response?.data?.message,
        error: error.response?.data?.error,
        data: error.response?.data,
        msg: error.message
      });
      toast({
        title: "Erreur",
        description: error.response?.data?.message || error.response?.data?.error || error.message || 'Erreur lors de l\'authentification',
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">
            {mode === 'login' ? 'Connexion Admin' : 'Créer un Admin'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="text-sm font-medium">Nom</label>
                <Input 
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Admin Test"
                  disabled={isLoading}
                />
              </div>
            )}
            
            <div>
              <label className="text-sm font-medium">Email</label>
              <Input 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@test.com"
                disabled={isLoading}
              />
            </div>
            
            <div>
              <label className="text-sm font-medium">Mot de passe</label>
              <Input 
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isLoading}
              />
            </div>

            <Button 
              type="submit" 
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? 'Chargement...' : (mode === 'login' ? 'Se connecter' : 'Créer compte')}
            </Button>

            <Button 
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              disabled={isLoading}
            >
              {mode === 'login' 
                ? 'Créer un compte admin' 
                : 'J\'ai déjà un compte'
              }
            </Button>

            <div className="text-xs text-muted-foreground space-y-1 mt-4 p-3 bg-slate-50 rounded">
              <p>🔧 <strong>Mode test pour admin</strong></p>
              <p>Nom: {name}</p>
              <p>Email: {email}</p>
              <p>MDP: {password}</p>
              <p className="mt-2">1. Créez un compte admin (remplissez Nom, Email, MDP)</p>
              <p>2. Connectez-vous (Email + MDP)</p>
              <p>3. Accédez à /admin</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAuth;
