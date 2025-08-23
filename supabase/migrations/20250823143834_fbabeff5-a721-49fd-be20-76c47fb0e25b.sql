-- CRITICAL SECURITY FIXES - Phase 1: Database Lockdown

-- 1. Fix user_profiles - Prevent privilege escalation
-- Drop existing policies and recreate with proper restrictions
DROP POLICY IF EXISTS "Users can update their own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Admins can update all user profiles" ON public.user_profiles;

-- Users can only update non-sensitive fields
CREATE POLICY "Users can update safe profile fields" 
ON public.user_profiles 
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id AND
  -- Prevent users from changing these critical security fields
  is_admin = OLD.is_admin AND
  is_locked = OLD.is_locked AND
  locked_at = OLD.locked_at AND
  locked_by = OLD.locked_by AND
  lock_reason = OLD.lock_reason AND
  failed_login_attempts = OLD.failed_login_attempts
);

-- Admins can update all fields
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

-- Keep existing safe policies (SELECT true, admin mutations)
-- No additional policy needed - existing admin policy covers mutations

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

-- 7. Fix functions with search_path issues
CREATE OR REPLACE FUNCTION public.calculate_coupon_total_odds(coupon_uuid uuid)
 RETURNS numeric
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  total_odds NUMERIC := 1;
BEGIN
  SELECT COALESCE(PRODUCT(odds), 1) INTO total_odds
  FROM public.bet_selections 
  WHERE coupon_id = coupon_uuid;
  
  RETURN total_odds;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trigger_update_coupon_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  -- Appeler la fonction de mise à jour du statut
  PERFORM public.update_coupon_status(COALESCE(NEW.coupon_id, OLD.coupon_id));
  RETURN COALESCE(NEW, OLD);
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_coupon_status(coupon_uuid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  pending_count INTEGER;
  won_count INTEGER;
  lost_count INTEGER;
  total_count INTEGER;
  coupon_type TEXT;
BEGIN
  -- Récupérer le type de coupon
  SELECT type INTO coupon_type FROM public.coupon WHERE id = coupon_uuid;
  
  -- Compter les statuts des sélections
  SELECT 
    COUNT(*) FILTER (WHERE status = 'pending'),
    COUNT(*) FILTER (WHERE status = 'won'),
    COUNT(*) FILTER (WHERE status = 'lost'),
    COUNT(*)
  INTO pending_count, won_count, lost_count, total_count
  FROM public.bet_selections 
  WHERE coupon_id = coupon_uuid;
  
  -- Logique de mise à jour du statut
  IF pending_count > 0 THEN
    -- Il y a encore des sélections en attente
    UPDATE public.coupon SET status = 'pending' WHERE id = coupon_uuid;
  ELSIF lost_count > 0 THEN
    -- Au moins une sélection perdue = coupon perdu
    UPDATE public.coupon 
    SET status = 'lost', settled_at = NOW() 
    WHERE id = coupon_uuid;
  ELSIF won_count = total_count THEN
    -- Toutes les sélections gagnées = coupon gagné
    UPDATE public.coupon 
    SET status = 'won', settled_at = NOW() 
    WHERE id = coupon_uuid;
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_otp_expiry()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  -- Set expiry to 5 minutes from creation for better security
  NEW.expires_at = NEW.created_at + INTERVAL '5 minutes';
  RETURN NEW;
END;
$function$;