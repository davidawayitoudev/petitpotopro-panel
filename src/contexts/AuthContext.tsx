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
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id);
            fetchUserProfile(session.user.id);
          }, 0);
        } else {
          setProfile(null);
          setUserProfile(null);
        }
        
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user.id);
        fetchUserProfile(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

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
    // First, try to find user by phone number in profiles table
    const phoneNumber = phone.replace('+228', '').replace(/\s/g, '');
    
    try {
      // Look for existing user with this phone number
      const { data: profileData } = await supabase
        .from('profiles')
        .select('user_id')
        .eq('phone_number', phoneNumber)
        .maybeSingle();
      
      if (profileData) {
        // Get the user's email from auth.users
        const { data: userData } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', profileData.user_id)
          .maybeSingle();
        
        if (userData) {
          // Find the actual email in auth.users
          const { data: authUsers } = await supabase.rpc('get_all_users_with_profiles');
          const userRecord = authUsers?.find((u: any) => u.auth_user_id === profileData.user_id);
          
          if (userRecord?.email) {
            // Try login with the actual email
            const { error } = await supabase.auth.signInWithPassword({
              email: userRecord.email,
              password,
            });
            return { error };
          }
        }
      }
      
      // If no existing user found, try with phone-based email format (for new accounts)
      const email = `${phone.replace('+', '')}@zemoz.app`;
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
      
    } catch (error) {
      console.error('Error in signInWithPhone:', error);
      return { error };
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