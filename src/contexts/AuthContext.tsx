import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/lib/api'; 

export interface AuthenticatedUser {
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
  signInWithEmail: (email: string, password: string) => Promise<{ error: any }>;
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
  // 1. LECTURE INITIALE SYNCHRONE DU LOCALSTORAGE
  const [user, setUser] = useState<AuthenticatedUser | null>(() => {
    try {
      const storedUser = localStorage.getItem('zemoz_user');
      const storedToken = localStorage.getItem('auth_token');
      
      if (storedUser && storedToken) {
        // Si on a un token, on l'injecte direct dans l'API Axios
        api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
        return JSON.parse(storedUser);
      }
    } catch (error) {
      console.error("Erreur de parsing du localStorage au démarrage", error);
      // Nettoyage en cas de corruption
      localStorage.removeItem('zemoz_user');
      localStorage.removeItem('auth_token');
    }
    return null;
  });

  const [loading, setLoading] = useState(true);

  // 2. FIN DU CHARGEMENT (La persistance est déjà gérée au dessus)
  useEffect(() => {
    // On enlève l'appel API qui causait sûrement la déconnexion intempestive.
    // On fait juste confiance au localStorage. Si le token est expiré plus tard, 
    // c'est l'intercepteur API qui devra gérer ça (Erreur 401 -> Déconnexion).
    setLoading(false);
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    try {
      const { data } = await api.post('/auth/login', {
        email: email,
        password: password,
      });

      // Attention : on s'adapte aux clés possibles de ton backend (accessToken vs token)
      const token = data.accessToken || data.token;
      // Parfois le backend ne renvoie pas l'objet 'user' mais tout est à la racine de 'data'
      const userData = data.user || data; 

      if (token && userData.id) {
        // 1. Sauvegarde dans le localStorage
        localStorage.setItem('auth_token', token);
        localStorage.setItem('zemoz_user', JSON.stringify(userData));

        // 2. Injection dans l'API Axios
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

        // 3. Mise à jour de l'état React
        setUser(userData);
        
        return { error: null };
      } else {
        return { error: { message: "Format de réponse du serveur invalide (Token ou User manquant)" } };
      }
    } catch (error: any) {
      console.error('Erreur de connexion:', error);
      const errorMessage = error.response?.data?.message || 'Numéro de téléphone ou mot de passe incorrect';
      // On s'assure de renvoyer une erreur lisible même si c'est un tableau
      return { error: { message: Array.isArray(errorMessage) ? errorMessage[0] : errorMessage } };
    }
  };

  const signOut = () => {
    // 1. Vider l'état React
    setUser(null);
    
    // 2. Vider le LocalStorage
    localStorage.removeItem('auth_token');
    localStorage.removeItem('zemoz_user');
    
    // 3. Retirer le Header Axios
    delete api.defaults.headers.common['Authorization'];
    
    // 4. Redirection (utilise window.location pour forcer un rechargement propre)
    window.location.href = '/auth';
  };

  const value = {
    user,
    loading,
    signOut,
    signInWithEmail,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};