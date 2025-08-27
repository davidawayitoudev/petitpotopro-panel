-- Drop the existing function first
DROP FUNCTION IF EXISTS public.get_all_users_with_profiles();

-- Recreate the function with the correct signature to resolve ambiguous column references
CREATE OR REPLACE FUNCTION public.get_all_users_with_profiles()
 RETURNS TABLE(
    auth_user_id uuid, 
    email character varying, 
    created_at timestamp with time zone, 
    last_sign_in_at timestamp with time zone, 
    confirmed_at timestamp with time zone, 
    profile_id uuid, 
    is_admin boolean, 
    is_locked boolean, 
    locked_at timestamp with time zone, 
    locked_by uuid, 
    lock_reason text, 
    failed_login_attempts integer, 
    last_login_at timestamp with time zone, 
    phone text, 
    profile_created_at timestamp with time zone, 
    first_name text, 
    last_name text, 
    username text, 
    age integer, 
    address text, 
    phone_number text
  )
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
$function$