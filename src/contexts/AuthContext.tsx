import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

// Types
interface User {
  id: string;
  email?: string;
  phone?: string;
  user_metadata?: {
    first_name?: string;
    last_name?: string;
    age?: number;
    address?: string;
    phone_number?: string;
    username?: string;
  };
}

interface Session {
  user: User;
  expires_at?: number;
}

interface Profile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  age: number;
  address: string;
  phone_number: string;
  created_at: string;
  updated_at: string;
}

interface UserProfile {
  id: string;
  user_id: string;
  phone: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  signInWithGoogle: () => Promise<{ error: any }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: any }>;
  signInWithPhone: (phone: string, password: string) => Promise<{ error: any }>;
  signUpWithEmail: (email: string, password: string, userData: any) => Promise<{ error: any }>;
}

// Base de données mockée des utilisateurs
interface MockUser {
  id: string;
  email?: string;
  phone: string;
  password: string;
  is_admin: boolean;
  first_name: string;
  last_name: string;
  age: number;
  address: string;
  created_at: string;
  updated_at: string;
}

const mockUsers: MockUser[] = [
  {
    id: 'admin-1',
    email: 'admin@zemoz.app',
    phone: '+22890123456',
    password: 'admin123',
    is_admin: true,
    first_name: 'Admin',
    last_name: 'Zemoz',
    age: 30,
    address: 'Lomé, Togo',
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'user-1',
    email: 'koffi.attiogbe@email.com',
    phone: '+22891234567',
    password: 'password123',
    is_admin: false,
    first_name: 'Koffi',
    last_name: 'Attiogbé',
    age: 25,
    address: 'Lomé, Togo',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'user-2',
    phone: '+22892345678',
    password: 'password123',
    is_admin: false,
    first_name: 'Komlan',
    last_name: 'Agbéko',
    age: 28,
    address: 'Kara, Togo',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString()
  }
];

// Fonction pour trouver un utilisateur par téléphone ou email
const findUserByPhone = (phone: string): MockUser | undefined => {
  const cleanPhone = phone.replace(/\s/g, '').replace(/^\+?228/, '');
  const fullPhone = phone.startsWith('+228') ? phone : `+228${cleanPhone}`;
  
  return mockUsers.find(u => u.phone === fullPhone || u.phone === cleanPhone);
};

const findUserByEmail = (email: string): MockUser | undefined => {
  return mockUsers.find(u => u.email === email);
};

const findUserById = (id: string): MockUser | undefined => {
  return mockUsers.find(u => u.id === id);
};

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
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Simuler le stockage local de la session
  const saveSession = (userData: User, mockUser: MockUser) => {
    const sessionData: Session = {
      user: userData,
      expires_at: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 jours
    };
    
    localStorage.setItem('mock_session', JSON.stringify(sessionData));
    localStorage.setItem('mock_user_id', mockUser.id);
    
    setSession(sessionData);
    setUser(userData);
    
    // Créer les profils
    const newProfile: Profile = {
      id: `profile-${mockUser.id}`,
      user_id: mockUser.id,
      first_name: mockUser.first_name,
      last_name: mockUser.last_name,
      age: mockUser.age,
      address: mockUser.address,
      phone_number: mockUser.phone,
      created_at: mockUser.created_at,
      updated_at: mockUser.updated_at
    };
    
    const newUserProfile: UserProfile = {
      id: `userprofile-${mockUser.id}`,
      user_id: mockUser.id,
      phone: mockUser.phone,
      is_admin: mockUser.is_admin,
      created_at: mockUser.created_at,
      updated_at: mockUser.updated_at
    };
    
    setProfile(newProfile);
    setUserProfile(newUserProfile);
  };

  const clearSession = () => {
    localStorage.removeItem('mock_session');
    localStorage.removeItem('mock_user_id');
    setSession(null);
    setUser(null);
    setProfile(null);
    setUserProfile(null);
  };

  // Charger la session au démarrage
  useEffect(() => {
    let mounted = true;
    
    const loadSession = async () => {
      try {
        // Simuler un délai de chargement
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const savedSession = localStorage.getItem('mock_session');
        const savedUserId = localStorage.getItem('mock_user_id');
        
        if (savedSession && savedUserId && mounted) {
          const sessionData = JSON.parse(savedSession) as Session;
          
          // Vérifier si la session n'a pas expiré
          if (sessionData.expires_at && sessionData.expires_at > Date.now()) {
            const mockUser = findUserById(savedUserId);
            
            if (mockUser) {
              console.log('🔐 Session chargée pour:', mockUser.email || mockUser.phone);
              setSession(sessionData);
              setUser(sessionData.user);
              
              setProfile({
                id: `profile-${mockUser.id}`,
                user_id: mockUser.id,
                first_name: mockUser.first_name,
                last_name: mockUser.last_name,
                age: mockUser.age,
                address: mockUser.address,
                phone_number: mockUser.phone,
                created_at: mockUser.created_at,
                updated_at: mockUser.updated_at
              });
              
              setUserProfile({
                id: `userprofile-${mockUser.id}`,
                user_id: mockUser.id,
                phone: mockUser.phone,
                is_admin: mockUser.is_admin,
                created_at: mockUser.created_at,
                updated_at: mockUser.updated_at
              });
            } else {
              clearSession();
            }
          } else {
            clearSession();
          }
        }
      } catch (error) {
        console.error('Error loading session:', error);
        clearSession();
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    loadSession();
    
    return () => {
      mounted = false;
    };
  }, []);

  const signOut = async () => {
    console.log('🔐 Déconnexion');
    clearSession();
  };

  const signInWithGoogle = async () => {
    console.log('🔐 Tentative de connexion Google');
    
    // Simulation de connexion Google
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // 20% de chance d'erreur
    if (Math.random() < 0.2) {
      return { error: { message: 'Erreur de connexion Google simulée' } };
    }
    
    // Simuler un utilisateur Google
    const mockGoogleUser: MockUser = {
      id: `google-${Date.now()}`,
      email: 'utilisateur.google@gmail.com',
      phone: '',
      password: '',
      is_admin: false,
      first_name: 'Utilisateur',
      last_name: 'Google',
      age: 30,
      address: 'Lomé, Togo',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    const userData: User = {
      id: mockGoogleUser.id,
      email: mockGoogleUser.email,
      user_metadata: {
        first_name: mockGoogleUser.first_name,
        last_name: mockGoogleUser.last_name,
        age: mockGoogleUser.age,
        address: mockGoogleUser.address
      }
    };
    
    saveSession(userData, mockGoogleUser);
    
    return { error: null };
  };

  const signInWithEmail = async (email: string, password: string) => {
    console.log('🔐 Tentative de connexion avec email:', email);
    
    // Simuler un délai réseau
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const mockUser = findUserByEmail(email);
    
    if (!mockUser || mockUser.password !== password) {
      console.log('❌ Échec de connexion: email ou mot de passe incorrect');
      return { error: { message: 'Email ou mot de passe incorrect' } };
    }
    
    console.log('✅ Connexion réussie pour:', email);
    
    const userData: User = {
      id: mockUser.id,
      email: mockUser.email,
      user_metadata: {
        first_name: mockUser.first_name,
        last_name: mockUser.last_name,
        age: mockUser.age,
        address: mockUser.address,
        phone_number: mockUser.phone
      }
    };
    
    saveSession(userData, mockUser);
    
    return { error: null };
  };

  const signInWithPhone = async (phone: string, password: string) => {
    console.log('🔐 Tentative de connexion avec téléphone:', phone);
    
    // Simuler un délai réseau
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const cleanPhone = phone.replace(/\s/g, '').replace(/^\+?228/, '');
    console.log('Téléphone nettoyé:', cleanPhone);
    
    const mockUser = findUserByPhone(phone);
    
    if (!mockUser || mockUser.password !== password) {
      console.log('❌ Échec de connexion: téléphone ou mot de passe incorrect');
      return { error: { message: 'Numéro de téléphone ou mot de passe incorrect' } };
    }
    
    console.log('✅ Connexion réussie pour:', mockUser.email || mockUser.phone);
    
    const userData: User = {
      id: mockUser.id,
      phone: mockUser.phone,
      email: mockUser.email,
      user_metadata: {
        first_name: mockUser.first_name,
        last_name: mockUser.last_name,
        age: mockUser.age,
        address: mockUser.address,
        phone_number: mockUser.phone
      }
    };
    
    saveSession(userData, mockUser);
    
    return { error: null };
  };

  const signUpWithEmail = async (email: string, password: string, userData: any) => {
    console.log('🔐 Tentative d\'inscription avec email:', email);
    console.log('Données utilisateur:', userData);
    
    // Simuler un délai réseau
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Vérifier si l'email existe déjà
    const existingUser = findUserByEmail(email);
    if (existingUser) {
      console.log('❌ Échec d\'inscription: email déjà utilisé');
      return { error: { message: 'Cet email est déjà utilisé' } };
    }
    
    // Vérifier si le téléphone existe déjà (si fourni)
    if (userData.phoneNumber) {
      const existingPhoneUser = findUserByPhone(userData.phoneNumber);
      if (existingPhoneUser) {
        console.log('❌ Échec d\'inscription: téléphone déjà utilisé');
        return { error: { message: 'Ce numéro de téléphone est déjà utilisé' } };
      }
    }
    
    // 20% de chance d'erreur aléatoire
    if (Math.random() < 0.2) {
      console.log('❌ Échec d\'inscription: erreur aléatoire');
      return { error: { message: 'Erreur lors de la création du compte' } };
    }
    
    // Créer le nouvel utilisateur
    const newUser: MockUser = {
      id: `user-${Date.now()}`,
      email: email,
      phone: userData.phoneNumber || '',
      password: password,
      is_admin: false,
      first_name: userData.firstName || userData.first_name || '',
      last_name: userData.lastName || userData.last_name || '',
      age: userData.age || 25,
      address: userData.address || 'Lomé, Togo',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    // Ajouter à la base de données mockée
    mockUsers.push(newUser);
    
    console.log('✅ Inscription réussie pour:', email);
    
    // Connecter automatiquement l'utilisateur
    const userForSession: User = {
      id: newUser.id,
      email: newUser.email,
      phone: newUser.phone,
      user_metadata: {
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        age: newUser.age,
        address: newUser.address,
        phone_number: newUser.phone
      }
    };
    
    saveSession(userForSession, newUser);
    
    return { error: null };
  };

  const value = {
    user,
    session,
    profile,
    userProfile,
    loading,
    signOut,
    signInWithGoogle,
    signInWithEmail,
    signInWithPhone,
    signUpWithEmail,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};