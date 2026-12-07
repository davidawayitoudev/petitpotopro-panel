import axiosInstance from '../config/axios';
import axios from 'axios';
import { 
  LoginCredentials, 
  RegisterData, 
  AuthResponse, 
  Admin,
  RefreshTokenResponse 
} from '../../data/models/admin.auth.type';
import { accountEndpoints } from '../endpoints/accounts';
import { organizationEndpoints } from '../endpoints/organizations';
import { useTournamentStore } from '@/stores/tournamentStore';
import { useAuthStore } from '@/stores/authStore';
import { clearSession, getSessionGeneration, isCurrentSession, startSession } from '@/session/session';
import { registerSessionCleanup } from '@/session/storeResetRegistry';

const normalizeRole = (value: unknown): string => {
  const role = String(value ?? '').toUpperCase();
  if (
    role === 'ORGANIZATION'
    || role === 'ORGANIZER'
    || role === 'ORGANIZATION_ADMIN'
    || role === 'ORGANISATION_ADMIN'
    || role === 'ORG_ADMIN'
  ) return 'ORGANISATION';
  return role;
};

const isAccountBlocked = (account: Record<string, unknown>): boolean =>
  account.isBlocked === true
  || account.blocked === true
  || account.isActivated === false
  || String(account.status ?? '').toLowerCase() === 'blocked';

const resolveAccountRole = async (account: Record<string, unknown>): Promise<string> => {
  const accountRoles = [account.role, account.organizationRole, account.membershipRole, account.platformRole]
    .map(normalizeRole);
  if (accountRoles.includes('SUPER_ADMIN')) return 'SUPER_ADMIN';
  if (accountRoles.includes('ORGANISATION')) return 'ORGANISATION';

  const platformRole = normalizeRole(account.platformRole);
  if (platformRole !== 'USER') return platformRole;

  const response = await organizationEndpoints.getMine();
  const organizations: unknown = response.data?.data ?? response.data;
  if (!Array.isArray(organizations)) {
    throw new Error('La réponse des organisations du compte est invalide.');
  }

  const hasOrganizationAdminMembership = organizations.some((organization: unknown) => {
    if (!organization || typeof organization !== 'object') return false;
    const membership = organization as Record<string, unknown>;
    const membershipRole = normalizeRole(
      membership.membershipRole ?? membership.organizationRole ?? membership.role,
    );
    return ['ADMIN', 'OWNER', 'ORGANISATION', 'ORGANIZER'].includes(membershipRole);
  });

  return hasOrganizationAdminMembership ? 'ORGANISATION' : 'USER';
};

class AdminAuthService {
  private readonly baseUrl = '/account/auth';
  private readonly TOKEN_KEY = 'accessToken';
  private readonly REFRESH_TOKEN_KEY = 'refreshToken';
  private readonly ADMIN_KEY = 'admin';
  private readonly ADMIN_ID_KEY = 'adminId';
  private refreshTimeout?: NodeJS.Timeout;

  clearScheduledRefresh(): void {
    if (this.refreshTimeout) clearTimeout(this.refreshTimeout);
    this.refreshTimeout = undefined;
  }

  clearLocalAdminSession(): void {
    this.clearScheduledRefresh();
    delete axiosInstance.defaults.headers.common.Authorization;
    useAuthStore.getState().reset();
    useAuthStore.persist.clearStorage();
    useTournamentStore.getState().reset();
    useTournamentStore.persist.clearStorage();
    [
      this.TOKEN_KEY,
      this.REFRESH_TOKEN_KEY,
      this.ADMIN_KEY,
      this.ADMIN_ID_KEY,
      'admin_active_tournoi_id',
      'admin_active_org_id',
    ].forEach((key) => localStorage.removeItem(key));
  }

  /**
   * Connexion admin / compte
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const requestGeneration = getSessionGeneration();
    try {
      console.log('🔐 Tentative de login:', credentials.email);
      // Supporte les nouvelles routes /account/auth/login avec fallback automatique si nécessaire
      const payload = {
        identifier: credentials.email,
        email: credentials.email,
        password: credentials.password,
      };

      const response = await accountEndpoints.login(payload);
      if (!isCurrentSession(requestGeneration)) {
        throw new Error('La session a changé pendant la connexion.');
      }
      const data = response.data?.data ?? response.data;

      const accessToken = data.accessToken || data.token;
      const refreshToken = data.refreshToken || data.refresh_token;
      const rawAccount = data.account || data.admin || data.user || {};

      const adminObj: Admin = {
        id: rawAccount.id,
        email: rawAccount.email,
        nom: rawAccount.nom || `${rawAccount.firstname || ''} ${rawAccount.lastname || ''}`.trim() || rawAccount.email,
        role: normalizeRole(rawAccount.platformRole || rawAccount.role),
        organizationId: rawAccount.organizationId || rawAccount.organization?.id,
        isBlocked: isAccountBlocked(rawAccount),
        avatar: rawAccount.avatar,
        createdAt: rawAccount.createdAt,
      };

      if (!accessToken) {
        throw new Error('La réponse du serveur ne contient aucun jeton de connexion.');
      }
      if (adminObj.isBlocked) {
        throw { message: 'Ce compte est bloqué. Contactez un administrateur.', status: 403 };
      }

      if (accessToken) {
        this.setTokens(accessToken, refreshToken || '');
        this.setAdmin(adminObj);
        if (adminObj.id) {
          this.setAdminId(adminObj.id);
        }

        // Planifier le rafraîchissement automatique du token
        this.scheduleTokenRefresh(accessToken);
      }

      console.log('✅ Login réussi pour:', adminObj.email);
      return {
        accessToken,
        refreshToken,
        admin: adminObj,
      };
    } catch (error: unknown) {
      console.error('❌ Erreur login:', error);
      if (error && typeof error === 'object' && 'status' in error) {
        throw error;
      }
      if (axios.isAxiosError(error) && error.response) {
        throw {
          message: error.response.data?.message || 'Erreur de connexion',
          status: error.response.status,
          data: error.response.data
        };
      } else if (axios.isAxiosError(error) && error.request) {
        throw {
          message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
          status: 503
        };
      } else {
        throw {
          message: error instanceof Error ? error.message : 'Une erreur est survenue',
          status: 500
        };
      }
    }
  }

  /**
   * Rafraîchir le token
   */
  async refreshToken(): Promise<RefreshTokenResponse> {
    const requestGeneration = getSessionGeneration();
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      console.log('🔄 Rafraîchissement du token via /account/auth/refresh_token...');
      const response = await accountEndpoints.refreshToken({
        refresh_token: refreshToken,
      });
      if (!isCurrentSession(requestGeneration)) {
        throw new Error('La session a changé pendant le renouvellement du jeton.');
      }

      const data = response.data;
      const newAccessToken = data.accessToken || data.token;
      const newRefreshToken = data.refreshToken || data.refresh_token || refreshToken;
      if (!newAccessToken) {
        throw new Error('La réponse de renouvellement ne contient aucun jeton.');
      }

      this.setAccessToken(newAccessToken);
      if (newRefreshToken) {
        this.setRefreshToken(newRefreshToken);
      }

      // Replanifier le prochain rafraîchissement
      this.scheduleTokenRefresh(newAccessToken);
      startSession();

      console.log('✅ Token rafraîchi avec succès');
      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      console.error('❌ Erreur de rafraîchissement du token:', error);
      if (isCurrentSession(requestGeneration)) this.logout();
      throw error;
    }
  }

  /**
   * Récupérer le compte / admin courant via /accounts/me
   */
  async getCurrentAdmin(): Promise<Admin | null> {
    const requestGeneration = getSessionGeneration();
    try {
      const token = this.getAccessToken();
      if (!token) {
        return null;
      }

      console.log('👤 Récupération compte connecté via /accounts/me...');
      const response = await accountEndpoints.getMe();
      if (!isCurrentSession(requestGeneration)) return null;

      if (response.data) {
        const raw = response.data?.data ?? response.data;
        const account = raw.account || raw.admin || raw.user || raw;
        const adminObj: Admin = {
          id: account.id,
          email: account.email,
          nom: account.nom || `${account.firstname || ''} ${account.lastname || ''}`.trim() || account.email,
          role: await resolveAccountRole(account),
          organizationId: account.organizationId || account.organization?.id,
          isBlocked: isAccountBlocked(account),
          avatar: account.avatar,
          createdAt: account.createdAt,
        };

        if (adminObj.isBlocked) {
          this.logout();
          return null;
        }
        this.setAdmin(adminObj);
        if (adminObj.id) {
          this.setAdminId(adminObj.id);
        }
        console.log('✅ Admin / Compte récupéré:', adminObj.email);
        return adminObj;
      }

      return null;
    } catch (error) {
      console.error('❌ Erreur récupération compte:', error);
      if (isCurrentSession(requestGeneration) && axios.isAxiosError(error) && error.response?.status === 401) {
        this.logout();
        return null;
      }
      throw error;
    }
  }

  /**
   * Planifier le rafraîchissement automatique du token
   */
  private scheduleTokenRefresh(token: string): void {
    try {
      // Nettoyer l'ancien timeout
      this.clearScheduledRefresh();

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
          if (this.getAccessToken() !== token) return;
          console.log('🔄 Rafraîchissement automatique du token...');
          void this.refreshToken().catch((error: unknown) => {
            console.error('Échec du renouvellement automatique du jeton:', error);
          });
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
    this.clearScheduledRefresh();
    void clearSession().catch((error: unknown) => {
      console.error('Erreur lors du nettoyage de la session:', error);
    });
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
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response) {
        throw {
          message: error.response.data?.message || "Erreur lors de l'inscription",
          status: error.response.status,
          data: error.response.data
        };
      } else if (axios.isAxiosError(error) && error.request) {
        throw {
          message: 'Impossible de contacter le serveur. Vérifiez votre connexion.',
          status: 503
        };
      } else {
        throw {
          message: error instanceof Error ? error.message : 'Une erreur est survenue',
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

const adminAuthService = new AdminAuthService();
registerSessionCleanup(() => adminAuthService.clearScheduledRefresh());

export default adminAuthService;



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