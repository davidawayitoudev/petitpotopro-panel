-- CRITICAL SECURITY FIXES - Phase 1: Database Lockdown (Fixed)

-- 1. Fix user_profiles - Prevent privilege escalation
-- Drop existing policies and recreate with proper restrictions
DROP POLICY IF EXISTS "Users can update their own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can update all user profiles" ON public.user_profiles;

-- Create a security function to check if profile update is safe
CREATE OR REPLACE FUNCTION public.is_safe_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
BEGIN
  -- If not admin, prevent changes to sensitive fields
  IF NOT public.is_current_user_admin() AND auth.uid() = NEW.user_id THEN
    IF (NEW.is_admin != OLD.is_admin OR 
        NEW.is_locked != OLD.is_locked OR 
        NEW.locked_at != OLD.locked_at OR 
        NEW.locked_by != OLD.locked_by OR 
        NEW.lock_reason != OLD.lock_reason OR 
        NEW.failed_login_attempts != OLD.failed_login_attempts) THEN
      RAISE EXCEPTION 'Cannot modify security-related fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger to enforce safe updates
DROP TRIGGER IF EXISTS enforce_safe_profile_updates ON public.user_profiles;
CREATE TRIGGER enforce_safe_profile_updates
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.is_safe_profile_update();

-- Simple RLS policies for user_profiles
CREATE POLICY "Users can update their own profile" 
ON public.user_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can update all user profiles" 
ON public.user_profiles 
FOR UPDATE 
USING (is_current_user_admin());

-- 2. Fix wallets - Restrict to SELECT only for users, mutations via functions only
DROP POLICY IF EXISTS "Wallet access by owner" ON public.wallets;

CREATE POLICY "Users can view their own wallet" 
ON public.wallets 
FOR SELECT 
USING (auth.uid() = id);

-- Only admins and service role can modify wallets directly
CREATE POLICY "Admins can manage all wallets" 
ON public.wallets 
FOR ALL 
USING (is_current_user_admin());

CREATE POLICY "Service role can manage wallets" 
ON public.wallets 
FOR ALL 
USING (auth.role() = 'service_role');

-- 3. Fix transactions - Restrict to SELECT only for users
DROP POLICY IF EXISTS "User can access own transactions" ON public.transactions;

CREATE POLICY "Users can view their own transactions" 
ON public.transactions 
FOR SELECT 
USING (auth.uid() = user_id);

-- Only service role can create/modify transactions (via functions)
CREATE POLICY "Service role can manage transactions" 
ON public.transactions 
FOR ALL 
USING (auth.role() = 'service_role');

-- Admins can view all transactions
CREATE POLICY "Admins can view all transactions" 
ON public.transactions 
FOR SELECT 
USING (is_current_user_admin());

-- 4. Fix notifications - Prevent spoofing
DROP POLICY IF EXISTS "Allow system to insert notifications" ON public.notifications;

-- Only service role or user creating notification for themselves
CREATE POLICY "Service role can manage notifications" 
ON public.notifications 
FOR ALL 
USING (auth.role() = 'service_role');

CREATE POLICY "Users can create notifications for themselves" 
ON public.notifications 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- 5. Fix matches - Remove dangerous "ALL true" policy
DROP POLICY IF EXISTS "Enable realtime for matches" ON public.matches;

-- 6. Fix get_all_users_with_profiles function - Add admin check
CREATE OR REPLACE FUNCTION public.get_all_users_with_profiles()
 RETURNS TABLE(auth_user_id uuid, email text, created_at timestamp with time zone, last_sign_in_at timestamp with time zone, confirmed_at timestamp with time zone, profile_id uuid, is_admin boolean, is_locked boolean, locked_at timestamp with time zone, locked_by uuid, lock_reason text, failed_login_attempts integer, last_login_at timestamp with time zone, phone text, profile_created_at timestamp with time zone, first_name text, last_name text, username text, age integer, address text, phone_number text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- SECURITY: Only admins can access this sensitive function
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Access denied. Admin privileges required.';
  END IF;

  RETURN QUERY
  SELECT 
    au.id as auth_user_id,
    au.email,
    au.created_at,
    au.last_sign_in_at,
    au.confirmed_at,
    up.id as profile_id,
    COALESCE(up.is_admin, false) as is_admin,
    COALESCE(up.is_locked, false) as is_locked,
    up.locked_at,
    up.locked_by,
    up.lock_reason,
    COALESCE(up.failed_login_attempts, 0) as failed_login_attempts,
    up.last_login_at,
    up.phone,
    up.created_at as profile_created_at,
    p.first_name,
    p.last_name,
    p.username,
    p.age,
    p.address,
    p.phone_number
  FROM auth.users au
  LEFT JOIN public.user_profiles up ON au.id = up.user_id
  LEFT JOIN public.profiles p ON au.id = p.user_id
  ORDER BY au.created_at DESC;
END;
$function$;