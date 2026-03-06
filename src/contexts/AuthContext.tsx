import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/lib/api'; 


interface AuthenticatedUser {
  id: string;
  firstname?: string;
  lastname?: string;
  email?: string;
  phone: string;
  solde?: number;
  isActivated?: boolean;
  
}

interface AuthContextType {
  user: AuthenticatedUser | null;
  loading: boolean;
  signOut: () => void;
  signInWithPhone: (phone: string, password: string) => Promise<{ error: any }>;
  // Les autres méthodes (Google, Email, SignUp) devront aussi être adaptées
  // signInWithGoogle: () => Promise<{ error: any }>;
  // signInWithEmail: (email: string, password: string) => Promise<{ error: any }>;
  // signUpWithEmail: (email: string, password: string, userData: any) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Au chargement de l'app, vérifier si un token existe
  useEffect(() => {
    const loadUserFromToken = async () => {
      const token = localStorage.getItem('auth_token');
      if (token) {
        // // bypass en dev si on utilise le token de test
        // if (import.meta.env.DEV && token === 'DEV_TEST_TOKEN') {
        //   console.log('🔧 DEV token détecté, on saute l\'appel API');
        //   setUser({
        //     id: 'dev',
        //     phone: '0000000000',
        //     email: 'admin@test.com',
        //     firstname: 'Dev',
        //     lastname: 'Admin'
        //   } as any);
        //   setLoading(false);
        //   return;
        // }

        try {
         
          const { data } = await api.get('/users/token.signin');

         
          const { accessToken, ...userData } = data;

          
          localStorage.setItem('auth_token', accessToken);
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

          // Mettre à jour l'état de l'utilisateur
          setUser(userData);
        } catch (error) {
          console.error("Failed to fetch user profile with token", error);
          // Le token est peut-être invalide, on le supprime
          localStorage.removeItem('auth_token');
          localStorage.removeItem('refresh_token');
        }
      }
      setLoading(false);
    };

    loadUserFromToken();
  }, []);

  const signInWithPhone = async (phone: string, password: string) => {
    try {
      const { data } = await api.post('/auth/login', {
        phone: phone,
        password: password,
      });

      if (data.accessToken && data.user) {
        localStorage.setItem('auth_token', data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem('refresh_token', data.refreshToken);
        }

        // Mettre à jour l'état de l'utilisateur
        setUser(data.user);
        
        // Mettre à jour le header par défaut d'axios pour les futurs appels
        api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;

        return { error: null };
      } else {
        return { error: { message: "Réponse de l'API invalide" } };
      }
    } catch (error: any) {
      console.error('Error in signInWithPhone:', error);
      const errorMessage = error.response?.data?.message || 'Numéro de téléphone ou mot de passe incorrect';
      return { error: { message: errorMessage } };
    }
  };

  const signOut = () => {
    // Déconnexion côté client : supprimer les tokens et l'état utilisateur
    setUser(null);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('refresh_token');
    // Supprimer le header d'autorisation pour les futurs appels
    delete api.defaults.headers.common['Authorization'];
    // Rediriger vers la page de connexion
    window.location.href = '/auth';
  };

  const value = {
    user,
    loading,
    signOut,
    signInWithPhone,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};