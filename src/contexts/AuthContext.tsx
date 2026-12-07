import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/lib/api'; 
import { clearSession, getSessionGeneration, isCurrentSession, SESSION_CLEARED_EVENT, startSession } from '@/session/session';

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
  updateUser: (updates: Partial<AuthenticatedUser>) => void;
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

  useEffect(() => {
    const clearUser = () => setUser(null);
    window.addEventListener(SESSION_CLEARED_EVENT, clearUser);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, clearUser);
  }, []);

  useEffect(() => {
    setLoading(false);
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    try {
      await clearSession();
      const requestGeneration = getSessionGeneration();
      const { data } = await api.post('/auth/login', {
        email: email,
        password: password,
      });
      if (!isCurrentSession(requestGeneration)) {
        return { error: { message: 'La session a changé pendant la connexion.' } };
      }

      // Attention : on s'adapte aux clés possibles de ton backend (accessToken vs token)
      const token = data.accessToken || data.token;
      // Parfois le backend ne renvoie pas l'objet 'user' mais tout est à la racine de 'data'
      const userData = data.user || data; 

      if (token && userData.id) {
        // 1. Sauvegarde dans le localStorage
        localStorage.setItem('auth_token', token);
        localStorage.setItem('zemoz_user', JSON.stringify(userData));

        setUser(userData);
        startSession();
        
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
    setUser(null);
    void clearSession().catch((error: unknown) => {
      console.error('Erreur lors du nettoyage de la session:', error);
    });
  };

  const updateUser = (updates: Partial<AuthenticatedUser>) => {
    if (!user) return;
    const updatedUser = { ...user, ...updates };
    localStorage.setItem('zemoz_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const value = {
    user,
    loading,
    signOut,
    updateUser,
    signInWithEmail,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};