-- Create function to get all users including those without profiles
CREATE OR REPLACE FUNCTION public.get_all_users_with_profiles()
RETURNS TABLE (
  auth_user_id uuid,
  email text,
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
LANGUAGE sql
SECURITY DEFINER
AS $$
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
$$;

-- Create function to delete user completely (from auth and all related data)
CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_email text;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Get user email for logging
    SELECT email INTO user_email FROM auth.users WHERE id = p_user_id;

    -- Delete from public tables first (cascade will handle relationships)
    DELETE FROM public.user_profiles WHERE user_id = p_user_id;
    DELETE FROM public.profiles WHERE user_id = p_user_id;
    DELETE FROM public.wallets WHERE id = p_user_id;
    DELETE FROM public.bets WHERE user_id = p_user_id;
    DELETE FROM public.transactions WHERE user_id = p_user_id;
    DELETE FROM public.notifications WHERE user_id = p_user_id;
    DELETE FROM public.favorite_matches WHERE user_id = p_user_id;
    DELETE FROM public.match_votes WHERE user_id = p_user_id;

    -- Delete from auth.users (this is the main deletion)
    DELETE FROM auth.users WHERE id = p_user_id;

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Utilisateur supprimé définitivement',
        jsonb_build_object(
            'deleted_user_id', p_user_id,
            'deleted_user_email', user_email
        )
    );

    RETURN json_build_object('success', true, 'message', 'Utilisateur supprimé avec succès');
END;
$$;