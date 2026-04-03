import axios from 'axios';

// L'URL de base de votre API sur Render
const API_URL = 'https://zemoz-api-oxtf.onrender.com/api/v1';
// const API_URL = 'http://localhost:3333/api/v1';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token d'authentification à chaque requête
api.interceptors.request.use(
  (config) => {
    // Récupérer le token depuis le localStorage
    let token = localStorage.getItem('auth_token');
    
    // POUR TESTS: Si pas de token, utiliser un token de test
    if (!token && import.meta.env.DEV) {
      console.warn('⚠️ Mode DEV : Pas de token trouvé - Essai avec token de test');
      token = localStorage.getItem('test_token') || 'test-token-for-development';
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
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
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const token = localStorage.getItem('auth_token');
    // Détecter si nous utilisons le token de test de développement
    const testTokenMarker = localStorage.getItem('test_token') || 'DEV_TEST_TOKEN';
    const isTestToken = token === testTokenMarker;
    
    // Si 401 et que nous n'avons jamais retrié cette requête
    if (error.response?.status === 401 && !originalRequest._retry) {
      // désactiver complètement le refresh en mode développement pour éviter le spam
      if (import.meta.env.DEV) {
        console.warn('🔒 Mode DEV : on n\'essaie pas de refresh');
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      // ne pas tenter de refresh si token de test ou absence de refresh_token
      const refreshToken = localStorage.getItem('refresh_token');
      if (isTestToken || !refreshToken) {
        if (!isTestToken && !refreshToken) {
          console.warn('⚠️ 401 reçu mais pas de refresh_token — arrêt des tentatives');
        }
        return Promise.reject(error);
      }

      console.warn('❌ Token 401 - Tentative de refresh');
      try {
        const { data } = await api.post('/auth/refresh_token', { refreshToken });
        localStorage.setItem('auth_token', data.accessToken);
        if (data.refreshToken) {
            localStorage.setItem('refresh_token', data.refreshToken);
        }
        api.defaults.headers.common['Authorization'] = 'Bearer ' + data.accessToken;
        return api(originalRequest);
      } catch (refreshError) {
        console.warn('❌ Refresh token échoué');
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