import axios from 'axios';
import authService from '../services/adminAuthService';

// const baseURL = import.meta.env.VITE_API_URL || 'https://zemoz-api-oxtf.onrender.com/api/v1';
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3333/api/v1';

const axiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Variable pour éviter les boucles infinies de refresh
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const isAdminPage = (): boolean =>
  (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login')
  || window.location.pathname === '/welcome';

const redirectAdminSession = (destination: '/login' | '/403'): void => {
  authService.logout();
  if (isAdminPage()) window.location.assign(destination);
};

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Intercepteur pour ajouter le token d'authentification
axiosInstance.interceptors.request.use(
  (config) => {
    const token = authService.getAccessToken()
      || localStorage.getItem('auth_token')
      || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs de réponse et le refresh token
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = String(originalRequest?.url ?? '');
    const isDashboardStatsRequest = /\/accounts?\/(superadmin|organisation)\/stats(?:\?|$)/i.test(requestUrl);
    if (error.response?.status === 403 && isAdminPage() && !isDashboardStatsRequest) {
      window.location.assign('/403');
      return Promise.reject(error);
    }

    // Gestion du timeout
    if (error.code === 'ECONNABORTED') {
      console.error('Timeout - Le serveur ne répond pas');
      return Promise.reject({
        message: 'La requête a pris trop de temps. Veuillez réessayer.',
        status: 408
      });
    }

    // Si l'erreur n'est pas 401 ou si la requête a déjà été retentée
    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    // Ne pas tenter de refresh sur les routes d'auth
    const url = originalRequest.url || '';
    if (url.includes('/admins/login') || 
        url.includes('/admins/register') ||
        url.includes('/account/auth/login') ||
        url.includes('/account/auth/register') ||
        url.includes('/refresh_token')) {
      return Promise.reject(error);
    }

    // Si aucun refresh token disponible, ne pas tenter de rafraîchir (rejeter directement sans recharger la page)
    const refreshToken = authService.getRefreshToken();
    if (!refreshToken) {
      if (authService.getAccessToken()) redirectAdminSession('/login');
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Si un refresh est déjà en cours, mettre en file d'attente
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(originalRequest);
        })
        .catch(err => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const response = await authService.refreshToken();
      const { accessToken } = response;
      
      axiosInstance.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      
      processQueue(null, accessToken);
      return axiosInstance(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      redirectAdminSession('/login');
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default axiosInstance;