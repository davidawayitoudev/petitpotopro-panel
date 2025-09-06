import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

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

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (data && !error) {
        setProfile(data);
      } else if (error) {
        console.error('Error fetching profile:', error);
      }
    } catch (error) {
      console.error('Error in fetchProfile:', error);
    }
  };

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (data && !error) {
        setUserProfile(data);
      } else if (error) {
        console.error('Error fetching user profile:', error);
      }
    } catch (error) {
      console.error('Error in fetchUserProfile:', error);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        console.log('🔐 Auth event:', event, session ? 'Session exists' : 'No session');
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (event === 'SIGNED_OUT' || !session?.user) {
          setProfile(null);
          setUserProfile(null);
        } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          // Fetch profiles only on successful auth events
          if (session?.user) {
            try {
              await Promise.all([
                fetchProfile(session.user.id),
                fetchUserProfile(session.user.id)
              ]);
            } catch (error) {
              console.error('Error fetching profiles:', error);
            }
          }
        }
        
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      
      console.log('🔐 Initial session check:', session ? 'Session exists' : 'No session');
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        Promise.all([
          fetchProfile(session.user.id),
          fetchUserProfile(session.user.id)
        ]).catch(error => {
          console.error('Error fetching initial profiles:', error);
        });
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Remove redundant profile fetching effect to prevent excessive calls

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`
      }
    });
    return { error };
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signInWithPhone = async (phone: string, password: string) => {
    // Clean the phone number - remove spaces and any +228 prefix
    const cleanPhone = phone.replace(/\s/g, '').replace(/^\+?228/, '');
    
    console.log('Login attempt with clean phone:', cleanPhone);
    console.log('Original phone input:', phone);
    
    try {
      // First, look for existing users with this phone using our RPC function
      const { data: authUsers, error: usersError } = await supabase.rpc('find_user_for_login', {
        p_phone_number: phone
      });
      
      if (usersError) {
        console.error('Error fetching users:', usersError);
        return { error: usersError };
      }
      
      console.log('RPC function returned:', authUsers);
      
      // Find user with matching phone number
      const userRecord = authUsers?.[0];
      
      if (userRecord && userRecord.email) {
        console.log('Found user, attempting login with email:', userRecord.email);
        const { error } = await supabase.auth.signInWithPassword({
          email: userRecord.email,
          password,
        });
        
        if (error) {
          console.error('Login failed with error:', error);
          return { error: { message: 'Numéro de téléphone ou mot de passe incorrect' } };
        }
        
        console.log('Login successful');
        return { error: null };
      } else {
        // Try with direct email format as fallback
        const directEmail = `${cleanPhone}@zemoz.app`;
        console.log('No user found via RPC, trying direct email:', directEmail);
        
        const { error } = await supabase.auth.signInWithPassword({
          email: directEmail,
          password,
        });
        
        if (error) {
          console.log('Direct email login also failed');
          return { error: { message: 'Numéro de téléphone ou mot de passe incorrect' } };
        }
        
        return { error: null };
      }
      
    } catch (error) {
      console.error('Error in signInWithPhone:', error);
      return { error: { message: 'Une erreur inattendue s\'est produite' } };
    }
  };

  const signUpWithEmail = async (email: string, password: string, userData: any) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            first_name: userData.firstName,
            last_name: userData.lastName,
            age: userData.age,
            address: userData.address,
            phone_number: userData.phoneNumber,
            username: userData.username
          }
        }
      });

      return { error };
    } catch (error) {
      console.error('Error in signUpWithEmail:', error);
      return { error };
    }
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