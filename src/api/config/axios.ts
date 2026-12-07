import axios from 'axios';
import authService from '../services/adminAuthService';
import { getSessionGeneration, isCurrentSession } from '@/session/session';
import { registerSessionCleanup } from '@/session/storeResetRegistry';

const baseURL = import.meta.env.DEV
  ? '/api/v1'
  : import.meta.env.VITE_API_URL || 'https://petitpoto-pro.onrender.com/api/v1';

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
const requestGenerations = new WeakMap<object, number>();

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

registerSessionCleanup(() => {
  delete axiosInstance.defaults.headers.common.Authorization;
  processQueue(new Error('La session a été réinitialisée.'), null);
  isRefreshing = false;
});

// Intercepteur pour ajouter le token d'authentification
axiosInstance.interceptors.request.use(
  (config) => {
    requestGenerations.set(config, getSessionGeneration());
    const token = authService.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs de réponse et le refresh token
axiosInstance.interceptors.response.use(
  (response) => {
    const generation = requestGenerations.get(response.config);
    if (generation === undefined || !isCurrentSession(generation)) {
      return Promise.reject(new Error('La réponse appartient à une session expirée.'));
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const requestGeneration = originalRequest && requestGenerations.get(originalRequest);
    if (requestGeneration === undefined || !isCurrentSession(requestGeneration)) {
      return Promise.reject(error);
    }
    const requestUrl = String(originalRequest?.url ?? '');
    const isDashboardStatsRequest = /\/accounts?\/(superadmin|organisation)\/stats(?:\?|$)/i.test(requestUrl);
    if (error.response?.status === 403 && !isDashboardStatsRequest) {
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
      if (authService.getAccessToken()) authService.logout();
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
      if (!isCurrentSession(requestGeneration)) {
        return Promise.reject(new Error('La session a changé pendant le renouvellement du jeton.'));
      }
      const { accessToken } = response;
      
      axiosInstance.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      
      processQueue(null, accessToken);
      return axiosInstance(originalRequest);
    } catch (refreshError) {
      if (isCurrentSession(requestGeneration)) {
        processQueue(refreshError, null);
        authService.logout();
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default axiosInstance;