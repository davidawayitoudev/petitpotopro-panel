-- Fix the function to handle cases where profiles exist but user_profiles don't
CREATE OR REPLACE FUNCTION public.create_missing_profiles()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    missing_count integer := 0;
    user_record record;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Find users without complete profiles
    FOR user_record IN 
        SELECT au.id, au.email, au.raw_user_meta_data,
               p.user_id as has_profile,
               up.user_id as has_user_profile
        FROM auth.users au
        LEFT JOIN public.profiles p ON au.id = p.user_id
        LEFT JOIN public.user_profiles up ON au.id = up.user_id
        WHERE p.user_id IS NULL OR up.user_id IS NULL
    LOOP
        -- Create profile in profiles table if missing
        IF user_record.has_profile IS NULL THEN
            INSERT INTO public.profiles (
                user_id,
                first_name,
                last_name,
                age,
                address,
                phone_number,
                username
            ) VALUES (
                user_record.id,
                COALESCE(user_record.raw_user_meta_data ->> 'first_name', ''),
                COALESCE(user_record.raw_user_meta_data ->> 'last_name', ''),
                COALESCE((user_record.raw_user_meta_data ->> 'age')::integer, 18),
                COALESCE(user_record.raw_user_meta_data ->> 'address', ''),
                COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
                COALESCE(user_record.raw_user_meta_data ->> 'username', '')
            );
        END IF;
        
        -- Create or update user_profiles table 
        INSERT INTO public.user_profiles (
            user_id,
            phone
        ) VALUES (
            user_record.id,
            COALESCE(user_record.raw_user_meta_data ->> 'phone_number', '')
        ) ON CONFLICT (user_id) DO UPDATE SET
            phone = COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
            updated_at = now();
        
        missing_count := missing_count + 1;
    END LOOP;

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Profils manquants créés automatiquement',
        jsonb_build_object('profiles_created', missing_count)
    );

    RETURN json_build_object(
        'success', true, 
        'message', format('%s profils créés/complétés avec succès', missing_count),
        'profiles_created', missing_count
    );
END;
$$;

-- Update the single profile function too
CREATE OR REPLACE FUNCTION public.create_profile_for_user(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_record record;
    has_profile boolean := false;
    has_user_profile boolean := false;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Get user data and check existing profiles
    SELECT au.id, au.email, au.raw_user_meta_data,
           p.user_id IS NOT NULL as profile_exists,
           up.user_id IS NOT NULL as user_profile_exists
    INTO user_record
    FROM auth.users au
    LEFT JOIN public.profiles p ON au.id = p.user_id
    LEFT JOIN public.user_profiles up ON au.id = up.user_id
    WHERE au.id = p_user_id;

    IF NOT FOUND THEN
        RETURN json_build_object('error', 'Utilisateur non trouvé');
    END IF;

    -- Check if both profiles exist
    SELECT (user_record.raw_user_meta_data ->> 'profile_exists')::boolean INTO has_profile;
    SELECT (user_record.raw_user_meta_data ->> 'user_profile_exists')::boolean INTO has_user_profile;

    -- Create profile in profiles table if missing
    IF NOT user_record.profile_exists THEN
        INSERT INTO public.profiles (
            user_id,
            first_name,
            last_name,
            age,
            address,
            phone_number,
            username
        ) VALUES (
            user_record.id,
            COALESCE(user_record.raw_user_meta_data ->> 'first_name', ''),
            COALESCE(user_record.raw_user_meta_data ->> 'last_name', ''),
            COALESCE((user_record.raw_user_meta_data ->> 'age')::integer, 18),
            COALESCE(user_record.raw_user_meta_data ->> 'address', ''),
            COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
            COALESCE(user_record.raw_user_meta_data ->> 'username', '')
        );
    END IF;

    -- Create or update user_profiles table
    INSERT INTO public.user_profiles (
        user_id,
        phone
    ) VALUES (
        user_record.id,
        COALESCE(user_record.raw_user_meta_data ->> 'phone_number', '')
    ) ON CONFLICT (user_id) DO UPDATE SET
        phone = COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
        updated_at = now();

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Profil créé/complété manuellement',
        jsonb_build_object('target_user_id', p_user_id, 'target_email', user_record.email)
    );

    RETURN json_build_object('success', true, 'message', 'Profil créé/complété avec succès');
END;
$$;