import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authService from '@/api/services/adminAuthService';
import { Admin, LoginCredentials, RegisterData } from '@/data/models/admin.auth.type';
import { AdminRole, useAuthStore } from '@/stores/authStore';
import { clearSession, getSessionGeneration, isCurrentSession, SESSION_CLEARED_EVENT, startSession } from '@/session/session';

interface AuthContextType {
  admin: Admin | null;
  role: AdminRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  refreshAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearPersistedAdminSession = (): void => {
  authService.clearLocalAdminSession();
};

export const useAdminAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAdminAuth doit être utilisé dans un AdminAuthProvider');
  }
  return context;
};

export const AdminAuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const role = useAuthStore((state) => state.role);
  const setStoredAccount = useAuthStore((state) => state.setAccount);

  const refreshAdmin = useCallback(async () => {
    const requestGeneration = getSessionGeneration();
    if (!authService.isAuthenticated()) {
      if (isCurrentSession(requestGeneration)) {
        clearPersistedAdminSession();
        setAdmin(null);
      }
      return;
    }

    const account = await authService.getCurrentAdmin();
    if (!isCurrentSession(requestGeneration)) return;
    if (!account || (account.role !== 'SUPER_ADMIN' && account.role !== 'ORGANISATION')) {
      authService.logout();
      setAdmin(null);
      return;
    }
    setStoredAccount(account);
    setAdmin(account);
  }, [setStoredAccount]);

  useEffect(() => {
    const clearAdmin = () => {
      setAdmin(null);
      setIsLoading(false);
    };
    window.addEventListener(SESSION_CLEARED_EVENT, clearAdmin);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, clearAdmin);
  }, []);

  useEffect(() => {
    let mounted = true;
    const requestGeneration = getSessionGeneration();
    const initialize = async () => {
      try {
        if (authService.isAuthenticated()) {
          const account = await authService.getCurrentAdmin();
          if (mounted && isCurrentSession(requestGeneration) && account && (account.role === 'SUPER_ADMIN' || account.role === 'ORGANISATION')) {
            setStoredAccount(account);
            setAdmin(account);
          } else if (mounted && isCurrentSession(requestGeneration)) {
            authService.logout();
            setAdmin(null);
          }
        } else if (isCurrentSession(requestGeneration)) {
          clearPersistedAdminSession();
          if (mounted) setAdmin(null);
        }
      } catch (error) {
        if (isCurrentSession(requestGeneration)) {
          console.error('Impossible de valider la session administrateur:', error);
          authService.logout();
          if (mounted) setAdmin(null);
        }
      } finally {
        if (mounted && isCurrentSession(requestGeneration)) setIsLoading(false);
      }
    };
    void initialize();
    return () => {
      mounted = false;
    };
  }, [setStoredAccount]);

  useEffect(() => {
    if (!admin) return undefined;
    const requestGeneration = getSessionGeneration();
    const interval = window.setInterval(() => {
      if (authService.isTokenExpiringSoon(5)) {
        void authService.refreshToken().catch((error: unknown) => {
          console.error('Le renouvellement du jeton a échoué:', error);
          if (isCurrentSession(requestGeneration)) {
            authService.logout();
            setAdmin(null);
          }
        });
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [admin]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const cleanup = clearSession();
    setAdmin(null);
    setIsLoading(true);
    await cleanup;
    const requestGeneration = getSessionGeneration();
    try {
      await authService.login(credentials);
      if (!isCurrentSession(requestGeneration)) return;
      let verifiedAccount: Admin | null;
      try {
        verifiedAccount = await authService.getCurrentAdmin();
      } catch (error) {
        if (isCurrentSession(requestGeneration)) authService.logout();
        throw error;
      }
      if (!isCurrentSession(requestGeneration)) return;
      if (!verifiedAccount) {
        authService.logout();
        throw new Error('La session n’a pas pu être vérifiée par le serveur.');
      }
      if (verifiedAccount.role !== 'SUPER_ADMIN' && verifiedAccount.role !== 'ORGANISATION') {
        authService.logout();
        throw new Error('Ce compte ne possède aucun rôle de gestion Petitpoto.');
      }
      setStoredAccount(verifiedAccount);
      setAdmin(verifiedAccount);
      startSession();
    } finally {
      if (isCurrentSession(requestGeneration)) setIsLoading(false);
    }
  }, [setStoredAccount]);

  const register = useCallback(async (data: RegisterData) => {
    const cleanup = clearSession();
    setAdmin(null);
    setIsLoading(true);
    await cleanup;
    const requestGeneration = getSessionGeneration();
    try {
      const response = await authService.register(data);
      if (!isCurrentSession(requestGeneration)) return;
      setStoredAccount(response.admin);
      setAdmin(response.admin);
      startSession();
    } finally {
      if (isCurrentSession(requestGeneration)) setIsLoading(false);
    }
  }, [setStoredAccount]);

  const logout = useCallback(() => {
    authService.logout();
    setAdmin(null);
  }, []);

  const refreshToken = useCallback(async () => {
    const requestGeneration = getSessionGeneration();
    try {
      await authService.refreshToken();
    } catch (error) {
      if (isCurrentSession(requestGeneration)) logout();
      throw error;
    }
  }, [logout]);

  const value = useMemo<AuthContextType>(() => ({
    admin,
    role,
    isLoading,
    isAuthenticated: !!admin,
    login,
    register,
    logout,
    refreshToken,
    refreshAdmin,
  }), [admin, role, isLoading, login, register, logout, refreshToken, refreshAdmin]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
