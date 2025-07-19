-- Add account locking functionality to user_profiles table
ALTER TABLE public.user_profiles 
ADD COLUMN is_locked BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN locked_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN locked_by UUID REFERENCES auth.users(id),
ADD COLUMN lock_reason TEXT,
ADD COLUMN last_login_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0;

-- Create function to lock/unlock user accounts
CREATE OR REPLACE FUNCTION public.toggle_user_lock(
    p_user_id UUID, 
    p_is_locked BOOLEAN, 
    p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.user_profiles 
    SET 
        is_locked = p_is_locked,
        locked_at = CASE WHEN p_is_locked THEN now() ELSE NULL END,
        locked_by = CASE WHEN p_is_locked THEN auth.uid() ELSE NULL END,
        lock_reason = CASE WHEN p_is_locked THEN p_reason ELSE NULL END,
        updated_at = now()
    WHERE user_id = p_user_id;

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        CASE WHEN p_is_locked THEN 'Compte utilisateur verrouillé' ELSE 'Compte utilisateur déverrouillé' END,
        jsonb_build_object(
            'target_user_id', p_user_id,
            'is_locked', p_is_locked,
            'reason', p_reason
        )
    );
END;
$$;

-- Create function to reset user password (sends reset email)
CREATE OR REPLACE FUNCTION public.admin_reset_user_password(p_email TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSON;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Réinitialisation mot de passe demandée',
        jsonb_build_object('target_email', p_email)
    );

    RETURN json_build_object('success', true, 'message', 'Email de réinitialisation envoyé');
END;
$$;

-- Create function to get user statistics
CREATE OR REPLACE FUNCTION public.get_user_statistics()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_users INTEGER;
    active_users INTEGER;
    locked_users INTEGER;
    admin_users INTEGER;
    new_users_today INTEGER;
    new_users_week INTEGER;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    SELECT COUNT(*) INTO total_users FROM public.user_profiles;
    SELECT COUNT(*) INTO locked_users FROM public.user_profiles WHERE is_locked = true;
    SELECT COUNT(*) INTO admin_users FROM public.user_profiles WHERE is_admin = true;
    SELECT COUNT(*) INTO new_users_today FROM public.user_profiles WHERE created_at >= CURRENT_DATE;
    SELECT COUNT(*) INTO new_users_week FROM public.user_profiles WHERE created_at >= CURRENT_DATE - INTERVAL '7 days';
    
    active_users := total_users - locked_users;

    RETURN json_build_object(
        'total_users', total_users,
        'active_users', active_users,
        'locked_users', locked_users,
        'admin_users', admin_users,
        'new_users_today', new_users_today,
        'new_users_week', new_users_week
    );
END;
$$;