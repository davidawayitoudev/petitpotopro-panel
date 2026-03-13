// api/services/adminAuthService.ts
import axiosInstance from '../config/axios';
import { 
  LoginCredentials, 
  RegisterData, 
  AuthResponse, 
  Admin,
  RefreshTokenResponse 
} from '../../data/models/admin.auth.type';
import { adminEndpoints } from '../endpoints/admins';

class AdminAuthService {
  private readonly baseUrl = '/admins';
  private readonly TOKEN_KEY = 'accessToken';
  private readonly REFRESH_TOKEN_KEY = 'refreshToken';
  private readonly ADMIN_KEY = 'admin';
  private readonly ADMIN_ID_KEY = 'adminId';
  private refreshTimeout?: NodeJS.Timeout;

  /**
   * Connexion admin
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      console.log('🔐 Tentative de login:', credentials.email);
      const response = await axiosInstance.post<AuthResponse>(`${this.baseUrl}/login`, credentials);
      
      if (response.data.accessToken) {
        this.setTokens(response.data.accessToken, response.data.refreshToken);
        this.setAdmin(response.data.admin);
        this.setAdminId(response.data.admin.id);
        
        // Planifier le rafraîchissement automatique du token
        this.scheduleTokenRefresh(response.data.accessToken);
      }
      
      console.log('✅ Login réussi pour:', response.data.admin?.email);
      return response.data;
    } catch (error: any) {
      console.error('❌ Erreur login:', error);
      // Amélioration de la gestion d'erreur
      if (error.response) {
        throw {
          message: error.response.data?.message || 'Erreur de connexion',
          status: error.response.status,
          data: error.response.data
        };
      } else if (error.request) {
        throw {
          message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
          status: 503
        };
      } else {
        throw {
          message: error.message || 'Une erreur est survenue',
          status: 500
        };
      }
    }
  }

  /**
   * Rafraîchir le token
   */
  async refreshToken(): Promise<RefreshTokenResponse> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      console.log('🔄 Rafraîchissement du token...');
      const response = await axiosInstance.post<RefreshTokenResponse>(`${this.baseUrl}/refresh_token`, {
        refreshToken
      });
      
      if (response.data.accessToken) {
        this.setAccessToken(response.data.accessToken);
        if (response.data.refreshToken) {
          this.setRefreshToken(response.data.refreshToken);
        }
        
        // Replanifier le prochain rafraîchissement
        this.scheduleTokenRefresh(response.data.accessToken);
      }
      
      console.log('✅ Token rafraîchi avec succès');
      return response.data;
    } catch (error) {
      console.error('❌ Erreur de rafraîchissement du token:', error);
      this.logout();
      throw error;
    }
  }

  /**
   * Récupérer l'admin courant via son ID
   */
  async getCurrentAdmin(): Promise<Admin | null> {
    try {
      const adminId = this.getAdminId();
      if (!adminId) {
        console.warn('⚠️ Pas d\'ID admin trouvé');
        return this.getAdmin(); // Fallback au localStorage
      }

      const token = this.getAccessToken();
      if (!token) {
        return null;
      }

      console.log('👤 Récupération admin ID:', adminId);
      
      // Utiliser l'endpoint getById avec l'ID stocké
      const response = await adminEndpoints.getById(adminId);
      
      if (response.data) {
        // Mettre à jour le localStorage avec les données fraîches
        this.setAdmin(response.data);
        console.log('✅ Admin récupéré:', response.data.email);
        return response.data;
      }
      
      return this.getAdmin(); // Fallback
    } catch (error) {
      console.error('❌ Erreur récupération admin:', error);
      // En cas d'erreur, retourner les données du cache
      return this.getAdmin();
    }
  }

  /**
   * Planifier le rafraîchissement automatique du token
   */
  private scheduleTokenRefresh(token: string): void {
    try {
      // Nettoyer l'ancien timeout
      if (this.refreshTimeout) {
        clearTimeout(this.refreshTimeout);
      }

      // Décoder le token pour connaître sa date d'expiration
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000; // Convertir en millisecondes
      const now = Date.now();
      const timeUntilExpiry = exp - now;
      
      // Rafraîchir 1 minute avant expiration (ou au moins dans 5 min si le token est très court)
      const refreshTime = Math.max(timeUntilExpiry - 60000, 300000); // Au moins 5 min
      
      console.log(`⏰ Prochain rafraîchissement dans ${Math.round(refreshTime / 1000 / 60)} minutes`);
      
      if (refreshTime > 0) {
        this.refreshTimeout = setTimeout(() => {
          console.log('🔄 Rafraîchissement automatique du token...');
          this.refreshToken();
        }, refreshTime);
      }
    } catch (error) {
      console.error('❌ Erreur planification rafraîchissement:', error);
    }
  }

  /**
   * Vérifier si le token va bientôt expirer
   */
  isTokenExpiringSoon(minutes = 5): boolean {
    const token = this.getAccessToken();
    if (!token) return true;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000;
      const timeUntilExpiry = exp - Date.now();
      return timeUntilExpiry < minutes * 60 * 1000;
    } catch {
      return true;
    }
  }

  /**
   * Déconnexion
   */
  logout(): void {
    console.log('🚪 Déconnexion - Nettoyage complet');
    
    // Nettoyer le timeout de rafraîchissement
    if (this.refreshTimeout) {
      clearTimeout(this.refreshTimeout);
    }
    
    // Supprimer toutes les données
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.ADMIN_KEY);
    localStorage.removeItem(this.ADMIN_ID_KEY);
    
    window.location.href = '/admin/login';
  }

  /**
   * Vérifier si l'utilisateur est authentifié
   */
  isAuthenticated(): boolean {
    const token = this.getAccessToken();
    if (!token) return false;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp * 1000;
      const isValid = Date.now() < exp;
      
      if (!isValid) {
        console.warn('⚠️ Token expiré');
      }
      
      return isValid;
    } catch {
      return false;
    }
  }

  /**
   * Getters et setters pour les tokens
   */
  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(this.TOKEN_KEY, accessToken);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
  }

  setAccessToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  setRefreshToken(token: string): void {
    localStorage.setItem(this.REFRESH_TOKEN_KEY, token);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  /**
   * Gestion de l'ID admin
   */
  setAdminId(id: string): void {
    localStorage.setItem(this.ADMIN_ID_KEY, id);
  }

  getAdminId(): string | null {
    return localStorage.getItem(this.ADMIN_ID_KEY);
  }

  /**
   * Gestion de l'admin
   */
  setAdmin(admin: Admin): void {
    localStorage.setItem(this.ADMIN_KEY, JSON.stringify(admin));
    if (admin.id) {
      this.setAdminId(admin.id);
    }
  }

  getAdmin(): Admin | null {
    const adminStr = localStorage.getItem(this.ADMIN_KEY);
    if (adminStr) {
      try {
        return JSON.parse(adminStr);
      } catch {
        return null;
      }
    }
    return null;
  }

  /**
   * Inscription admin
   */
  async register(data: RegisterData): Promise<AuthResponse> {
    try {
      const response = await axiosInstance.post<AuthResponse>(`${this.baseUrl}/register`, data);
      
      if (response.data.accessToken) {
        this.setTokens(response.data.accessToken, response.data.refreshToken);
        this.setAdmin(response.data.admin);
      }
      
      return response.data;
    } catch (error: any) {
      if (error.response) {
        throw {
          message: error.response.data?.message || "Erreur lors de l'inscription",
          status: error.response.status,
          data: error.response.data
        };
      } else if (error.request) {
        throw {
          message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
          status: 503
        };
      } else {
        throw {
          message: error.message || 'Une erreur est survenue',
          status: 500
        };
      }
    }
  }

  updateAdmin(admin: Partial<Admin>): void {
    const currentAdmin = this.getAdmin();
    if (currentAdmin) {
      this.setAdmin({ ...currentAdmin, ...admin });
    }
  }
}

export default new AdminAuthService();



// import axiosInstance from '../config/axios';
// import { 
//   LoginCredentials, 
//   RegisterData, 
//   AuthResponse, 
//   Admin,
//   RefreshTokenResponse 
// } from '../../data/models/admin.auth.type';

// class AdminAuthService {
//   private readonly baseUrl = '/admins';
//   private readonly TOKEN_KEY = 'accessToken';
//   private readonly REFRESH_TOKEN_KEY = 'refreshToken';
//   private readonly ADMIN_KEY = 'admin';

//   /**
//    * Connexion admin
//    */
//   async login(credentials: LoginCredentials): Promise<AuthResponse> {
//     try {
//       const response = await axiosInstance.post<AuthResponse>(`${this.baseUrl}/login`, credentials);
      
//       if (response.data.accessToken) {
//         this.setTokens(response.data.accessToken, response.data.refreshToken);
//         this.setAdmin(response.data.admin);
//       }
      
//       return response.data;
//     } catch (error: any) {
//       // Amélioration de la gestion d'erreur
//       if (error.response) {
//         // Erreur de réponse du serveur
//         throw {
//           message: error.response.data?.message || 'Erreur de connexion',
//           status: error.response.status,
//           data: error.response.data
//         };
//       } else if (error.request) {
//         // Pas de réponse du serveur
//         throw {
//           message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
//           status: 503
//         };
//       } else {
//         // Erreur de configuration
//         throw {
//           message: error.message || 'Une erreur est survenue',
//           status: 500
//         };
//       }
//     }
//   }

//   /**
//    * Inscription admin
//    */
//   async register(data: RegisterData): Promise<AuthResponse> {
//     try {
//       const response = await axiosInstance.post<AuthResponse>(`${this.baseUrl}/register`, data);
      
//       if (response.data.accessToken) {
//         this.setTokens(response.data.accessToken, response.data.refreshToken);
//         this.setAdmin(response.data.admin);
//       }
      
//       return response.data;
//     } catch (error: any) {
//       if (error.response) {
//         throw {
//           message: error.response.data?.message || "Erreur lors de l'inscription",
//           status: error.response.status,
//           data: error.response.data
//         };
//       } else if (error.request) {
//         throw {
//           message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
//           status: 503
//         };
//       } else {
//         throw {
//           message: error.message || 'Une erreur est survenue',
//           status: 500
//         };
//       }
//     }
//   }

//   /**
//    * Rafraîchir le token
//    */
//   async refreshToken(): Promise<RefreshTokenResponse> {
//     try {
//       const refreshToken = this.getRefreshToken();
//       if (!refreshToken) {
//         throw new Error('No refresh token available');
//       }

//       const response = await axiosInstance.post<RefreshTokenResponse>(`${this.baseUrl}/refresh_token`, {
//         refreshToken
//       });
      
//       if (response.data.accessToken) {
//         this.setAccessToken(response.data.accessToken);
//         if (response.data.refreshToken) {
//           this.setRefreshToken(response.data.refreshToken);
//         }
//       }
      
//       return response.data;
//     } catch (error) {
//       console.error('Erreur de rafraîchissement du token:', error);
//       this.logout();
//       throw error;
//     }
//   }

//   /**
//    * Déconnexion
//    */
//   logout(): void {
//     localStorage.removeItem(this.TOKEN_KEY);
//     localStorage.removeItem(this.REFRESH_TOKEN_KEY);
//     localStorage.removeItem(this.ADMIN_KEY);
//     window.location.href = '/admin/login';
//   }

//   /**
//    * Vérifier si l'utilisateur est authentifié
//    */
//   isAuthenticated(): boolean {
//     const token = this.getAccessToken();
//     if (!token) return false;
    
//     try {
//       const payload = JSON.parse(atob(token.split('.')[1]));
//       const exp = payload.exp * 1000;
//       return Date.now() < exp;
//     } catch {
//       return false;
//     }
//   }

//   /**
//    * Getters et setters pour les tokens
//    */
//   setTokens(accessToken: string, refreshToken: string): void {
//     localStorage.setItem(this.TOKEN_KEY, accessToken);
//     localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
//   }

//   setAccessToken(token: string): void {
//     localStorage.setItem(this.TOKEN_KEY, token);
//   }

//   setRefreshToken(token: string): void {
//     localStorage.setItem(this.REFRESH_TOKEN_KEY, token);
//   }

//   getAccessToken(): string | null {
//     return localStorage.getItem(this.TOKEN_KEY);
//   }

//   getRefreshToken(): string | null {
//     return localStorage.getItem(this.REFRESH_TOKEN_KEY);
//   }

//   /**
//    * Gestion de l'admin
//    */
//   setAdmin(admin: Admin): void {
//     localStorage.setItem(this.ADMIN_KEY, JSON.stringify(admin));
//   }

//   getAdmin(): Admin | null {
//     const adminStr = localStorage.getItem(this.ADMIN_KEY);
//     if (adminStr) {
//       try {
//         return JSON.parse(adminStr);
//       } catch {
//         return null;
//       }
//     }
//     return null;
//   }

//   updateAdmin(admin: Partial<Admin>): void {
//     const currentAdmin = this.getAdmin();
//     if (currentAdmin) {
//       this.setAdmin({ ...currentAdmin, ...admin });
//     }
//   }
// }

// export default new AdminAuthService();