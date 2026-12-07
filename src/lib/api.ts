import axios from 'axios';
import { clearSession, getSessionGeneration, isCurrentSession, startSession } from '@/session/session';
import { registerSessionCleanup } from '@/session/storeResetRegistry';

const API_URL = import.meta.env.DEV
  ? '/api/v1'
  : import.meta.env.VITE_API_URL || 'https://petitpoto-pro.onrender.com/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const requestGenerations = new WeakMap<object, number>();

registerSessionCleanup(() => {
  delete api.defaults.headers.common.Authorization;
});

// Intercepteur pour ajouter le token d'authentification à chaque requête
api.interceptors.request.use(
  (config) => {
    requestGenerations.set(config, getSessionGeneration());
    // Récupérer le token depuis le localStorage
    let token = localStorage.getItem('auth_token');
    
    // POUR TESTS: Si pas de token, utiliser un token de test
    const isAuthRequest = /\/auth\/(login|register)|\/refresh_token/i.test(config.url ?? '');
    if (!token && import.meta.env.DEV && !isAuthRequest) {
      console.warn('⚠️ Mode DEV : Pas de token trouvé - Essai avec token de test');
      token = localStorage.getItem('test_token') || 'test-token-for-development';
    }
    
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

// Optionnel mais recommandé : Gérer le rafraîchissement du token
// Votre API a un endpoint /auth/refresh_token, ce qui est parfait.
api.interceptors.response.use(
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
    const token = localStorage.getItem('auth_token');
    // Détecter si nous utilisons le token de test de développement
    const testTokenMarker = localStorage.getItem('test_token') || 'DEV_TEST_TOKEN';
    const isTestToken = token === testTokenMarker;
    
    // Si 401 et que nous n'avons jamais retrié cette requête
    const isAuthRequest = /\/auth\/(login|register)|\/refresh_token/i.test(originalRequest?.url ?? '');
    if (error.response?.status === 401 && !isAuthRequest && !originalRequest._retry) {
      // désactiver complètement le refresh en mode développement pour éviter le spam
      if (import.meta.env.DEV) {
        console.warn('🔒 Mode DEV : on n\'essaie pas de refresh');
        if (token && !isTestToken) await clearSession();
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      // ne pas tenter de refresh si token de test ou absence de refresh_token
      const refreshToken = localStorage.getItem('refresh_token');
      if (isTestToken || !refreshToken) {
        if (token && !isTestToken) await clearSession();
        return Promise.reject(error);
      }

      console.warn('❌ Token 401 - Tentative de refresh');
      try {
        const { data } = await api.post('/auth/refresh_token', { refreshToken });
        if (!isCurrentSession(requestGeneration)) {
          return Promise.reject(new Error('La session a changé pendant le renouvellement du jeton.'));
        }
        if (typeof data.accessToken !== 'string' || !data.accessToken) {
          throw new Error('La réponse de renouvellement ne contient aucun jeton.');
        }
        localStorage.setItem('auth_token', data.accessToken);
        if (data.refreshToken) {
            localStorage.setItem('refresh_token', data.refreshToken);
        }
        api.defaults.headers.common['Authorization'] = 'Bearer ' + data.accessToken;
        startSession();
        return api(originalRequest);
      } catch (refreshError) {
        console.warn('❌ Refresh token échoué');
        if (isCurrentSession(requestGeneration) && token) await clearSession();
        return Promise.reject(refreshError);
      }
    }
    
    if (error.response?.status === 401 && isTestToken) {
      console.error('🔴 401 Unauthorized avec token de test. Le backend n\'accepte pas ce token.');
    }
    return Promise.reject(error);
  }
);


export default api;