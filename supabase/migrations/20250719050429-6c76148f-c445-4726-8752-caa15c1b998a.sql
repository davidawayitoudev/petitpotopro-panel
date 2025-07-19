-- Update function to create missing profiles for users without complete profiles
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

    -- Find users without profiles and create them
    FOR user_record IN 
        SELECT au.id, au.email, au.raw_user_meta_data
        FROM auth.users au
        LEFT JOIN public.profiles p ON au.id = p.user_id
        WHERE p.user_id IS NULL
    LOOP
        -- Create profile in profiles table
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
        
        -- Create or update user_profiles table for phone number display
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
        'message', format('%s profils créés avec succès', missing_count),
        'profiles_created', missing_count
    );
END;
$$;

-- Update function to create a single missing profile for a specific user
CREATE OR REPLACE FUNCTION public.create_profile_for_user(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_record record;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Get user data
    SELECT au.id, au.email, au.raw_user_meta_data
    INTO user_record
    FROM auth.users au
    WHERE au.id = p_user_id;

    IF NOT FOUND THEN
        RETURN json_build_object('error', 'Utilisateur non trouvé');
    END IF;

    -- Check if profile already exists
    IF EXISTS (SELECT 1 FROM public.profiles WHERE user_id = p_user_id) THEN
        RETURN json_build_object('error', 'Le profil existe déjà');
    END IF;

    -- Create the profile in profiles table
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

    -- Create or update user_profiles table for phone number display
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
        'Profil créé manuellement',
        jsonb_build_object('target_user_id', p_user_id, 'target_email', user_record.email)
    );

    RETURN json_build_object('success', true, 'message', 'Profil créé avec succès');
END;
$$;