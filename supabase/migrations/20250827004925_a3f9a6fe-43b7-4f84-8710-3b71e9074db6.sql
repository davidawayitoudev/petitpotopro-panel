-- Créer un nouvel utilisateur admin avec numéro 98710000
DO $$
DECLARE
    new_user_id uuid;
    clean_phone text := '98710000';
    user_email text := clean_phone || '@zemoz.app';
BEGIN
    -- Générer un nouvel UUID pour l'utilisateur
    new_user_id := gen_random_uuid();
    
    -- Insérer dans auth.users
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        phone_confirmed_at,
        confirmation_sent_at,
        recovery_sent_at,
        created_at,
        updated_at,
        raw_user_meta_data,
        is_super_admin,
        phone
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        new_user_id,
        'authenticated',
        'authenticated',
        user_email,
        crypt('Welcome099!', gen_salt('bf')),
        now(),
        now(),
        now(),
        now(),
        now(),
        now(),
        jsonb_build_object(
            'first_name', 'Admin',
            'last_name', 'User',
            'phone_number', '+228' || clean_phone,
            'age', 25,
            'address', 'Lomé, Togo',
            'username', 'admin_' || clean_phone
        ),
        false,
        '+228' || clean_phone
    );
    
    -- Insérer dans public.profiles
    INSERT INTO public.profiles (
        user_id,
        first_name,
        last_name,
        age,
        address,
        phone_number,
        username
    ) VALUES (
        new_user_id,
        'Admin',
        'User', 
        25,
        'Lomé, Togo',
        '+228' || clean_phone,
        'admin_' || clean_phone
    );
    
    -- Insérer dans public.user_profiles avec privilèges admin
    INSERT INTO public.user_profiles (
        user_id,
        phone,
        is_admin
    ) VALUES (
        new_user_id,
        '+228' || clean_phone,
        true  -- Définir comme administrateur
    );
    
    -- Créer le wallet
    INSERT INTO public.wallets (id, balance)
    VALUES (new_user_id, 0);
    
    RAISE NOTICE 'Utilisateur admin créé avec succès: % (ID: %)', user_email, new_user_id;
END $$;