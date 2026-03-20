// contexts/AdminAuthContext.tsx
import React, { createContext, useState, useContext, useEffect, ReactNode, useCallback } from 'react';
import authService from '../api/services/adminAuthService';
import { Admin, LoginCredentials, RegisterData } from '../data/models/admin.auth.type';

interface AuthContextType {
  admin: Admin | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  refreshAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAdminAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth doit être utilisé dans un AdminAuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AdminAuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fonction pour rafraîchir les données admin
  const refreshAdmin = useCallback(async () => {
    try {
      if (authService.isAuthenticated()) {
        console.log('🔄 Rafraîchissement des données admin...');
        const adminData = await authService.getCurrentAdmin();
        
        if (adminData) {
          console.log('✅ Admin rafraîchi:', adminData.email);
          setAdmin(adminData);
        } else {
          // Fallback au localStorage
          const cachedAdmin = authService.getAdmin();
          setAdmin(cachedAdmin);
        }
      } else {
        console.warn('⚠️ Non authentifié, suppression des données');
        setAdmin(null);
      }
    } catch (error) {
      console.error('❌ Erreur refreshAdmin:', error);
      // En cas d'erreur, garder les données du cache
      const cachedAdmin = authService.getAdmin();
      setAdmin(cachedAdmin);
    }
  }, []);

  // Vérification périodique de l'expiration du token
  useEffect(() => {
    const checkTokenExpiration = setInterval(() => {
      if (admin && authService.isTokenExpiringSoon(5)) {
        console.log('⚠️ Token va bientôt expirer, rafraîchissement...');
        authService.refreshToken().catch(console.error);
      }
    }, 60000); // Vérifier toutes les minutes

    return () => clearInterval(checkTokenExpiration);
  }, [admin]);

  useEffect(() => {
    // Vérifier l'authentification au chargement
    const initAuth = async () => {
      try {
        setIsLoading(true);
        
        if (authService.isAuthenticated()) {
          await refreshAdmin();
        } else {
          setAdmin(null);
        }
      } catch (error) {
        console.error("❌ Erreur d'initialisation de l'authentification:", error);
        setAdmin(null);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [refreshAdmin]);

  const login = async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      console.log('🔐 Login avec:', credentials.email);
      
      const response = await authService.login(credentials);
      console.log('✅ Login OK, admin:', response.admin);
      
      setAdmin(response.admin);
      
      // Rafraîchir immédiatement pour être sûr
      await refreshAdmin();
      
    } catch (error) {
      console.error('❌ Erreur login:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterData) => {
    setIsLoading(true);
    try {
      const response = await authService.register(data);
      setAdmin(response.admin);
    } catch (error) {
      console.error('Erreur register:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    console.log('🚪 Déconnexion');
    authService.logout();
    setAdmin(null);
  };

  const refreshToken = async () => {
    try {
      await authService.refreshToken();
    } catch (error) {
      console.error('Erreur de rafraîchissement du token:', error);
      logout();
    }
  };

  const value = {
    admin,
    isLoading,
    isAuthenticated: !!admin,
    login,
    register,
    logout,
    refreshToken,
    refreshAdmin
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};


// import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
// import authService from '../api/services/adminAuthService';
// import { Admin, LoginCredentials, RegisterData } from '../data/models/admin.auth.type';

// interface AuthContextType {
//   admin: Admin | null;
//   isLoading: boolean;
//   isAuthenticated: boolean;
//   login: (credentials: LoginCredentials) => Promise<void>;
//   register: (data: RegisterData) => Promise<void>;
//   logout: () => void;
//   refreshToken: () => Promise<void>;
// }

// const AuthContext = createContext<AuthContextType | undefined>(undefined);

// export const useAdminAuth = () => {
//   const context = useContext(AuthContext);
//   if (context === undefined) {
//     throw new Error('useAuth doit être utilisé dans un AuthProvider');
//   }
//   return context;
// };

// interface AuthProviderProps {
//   children: ReactNode;
// }

// export const AdminAuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
//   const [admin, setAdmin] = useState<Admin | null>(null);
//   const [isLoading, setIsLoading] = useState(true);

//   useEffect(() => {
//     // Vérifier l'authentification au chargement
//     const initAuth = async () => {
//       try {
//         if (authService.isAuthenticated()) {
//           const adminData = authService.getAdmin();
//           setAdmin(adminData);
//         }
//       } catch (error) {
//         console.error('Erreur d\'initialisation de l\'authentification:', error);
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     initAuth();
//   }, []);

//   const login = async (credentials: LoginCredentials) => {
//     setIsLoading(true);
//     try {
//       const response = await authService.login(credentials);
//       setAdmin(response.admin);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const register = async (data: RegisterData) => {
//     setIsLoading(true);
//     try {
//       const response = await authService.register(data);
//       setAdmin(response.admin);
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const logout = () => {
//     authService.logout();
//     setAdmin(null);
//   };

//   const refreshToken = async () => {
//     try {
//       await authService.refreshToken();
//     } catch (error) {
//       console.error('Erreur de rafraîchissement du token:', error);
//       logout();
//     }
//   };

//   const value = {
//     admin,
//     isLoading,
//     isAuthenticated: !!admin,
//     login,
//     register,
//     logout,
//     refreshToken
//   };

//   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
// };