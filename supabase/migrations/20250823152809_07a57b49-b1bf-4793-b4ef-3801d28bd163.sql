-- Drop and recreate the function with correct return types
DROP FUNCTION IF EXISTS public.find_user_for_login(text);

CREATE OR REPLACE FUNCTION public.find_user_for_login(p_phone_number text)
 RETURNS TABLE(auth_user_id uuid, email character varying, phone_number text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- This function allows any authenticated user to look up users by phone for login
  -- It only returns minimal information needed for authentication
  RETURN QUERY
  SELECT 
    au.id as auth_user_id,
    au.email,
    COALESCE(p.phone_number, up.phone, '') as phone_number
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.user_id
  LEFT JOIN public.user_profiles up ON au.id = up.user_id
  WHERE COALESCE(p.phone_number, up.phone, '') = p_phone_number
  OR au.email LIKE '%' || REPLACE(p_phone_number, '+228', '') || '%@zemoz.app'
  LIMIT 1;
END;
$function$;