import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

// ⚠️ DEV MODE: Initialiser un token de test pour les tests sans authentification
if (import.meta.env.DEV) {
  const existingToken = localStorage.getItem('auth_token');
  if (!existingToken) {
    // Utiliser un marqueur simple pour reconnaître le token de test
    const testToken = 'DEV_TEST_TOKEN';
    localStorage.setItem('auth_token', testToken);
    localStorage.setItem('refresh_token', testToken);
    // Stocker aussi dans test_token pour l'intercepteur de requête
    localStorage.setItem('test_token', testToken);
    console.log('✅ Token de test initialisé pour le développement');
  }
}

createRoot(document.getElementById("root")!).render(<App />);
