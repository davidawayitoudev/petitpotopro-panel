-- Corriger la fonction find_user_for_login pour gérer différents formats de numéros
CREATE OR REPLACE FUNCTION public.find_user_for_login(p_phone_number text)
RETURNS TABLE(auth_user_id uuid, email character varying, phone_number text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  -- Nettoyer le numéro de téléphone d'entrée - enlever tout préfixe et espaces
  DECLARE
    clean_phone text := REGEXP_REPLACE(p_phone_number, '^(\+?228)?', '', 'g');
    clean_phone_with_prefix text := '+228' || REGEXP_REPLACE(p_phone_number, '^(\+?228)?', '', 'g');
  BEGIN
    clean_phone := REGEXP_REPLACE(clean_phone, '\s', '', 'g');
    clean_phone_with_prefix := '+228' || clean_phone;
    
    RETURN QUERY
    SELECT 
      au.id as auth_user_id,
      au.email,
      COALESCE(p.phone_number, up.phone, '') as phone_number
    FROM auth.users au
    LEFT JOIN public.profiles p ON au.id = p.user_id
    LEFT JOIN public.user_profiles up ON au.id = up.user_id
    WHERE 
      -- Match phone dans profiles table (avec ou sans préfixe)
      (REGEXP_REPLACE(COALESCE(p.phone_number, ''), '^(\+?228)?', '', 'g') = clean_phone)
      OR 
      -- Match phone dans user_profiles table (avec ou sans préfixe)
      (REGEXP_REPLACE(COALESCE(up.phone, ''), '^(\+?228)?', '', 'g') = clean_phone)
      OR 
      -- Match email généré
      (au.email LIKE '%' || clean_phone || '%@zemoz.app')
      OR
      -- Match téléphone exact dans auth.users
      (au.phone = clean_phone_with_prefix OR au.phone = clean_phone)
    LIMIT 1;
  END;
END;
$function$;