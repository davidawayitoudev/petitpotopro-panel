-- Forcer la création de l'utilisateur Armand Bato
DO $$
DECLARE
    new_user_id uuid := gen_random_uuid(); -- Générer un nouvel ID aléatoire
    clean_phone text := '98717198';
    user_email text := clean_phone || '@zemoz.app';
    phone_with_prefix text := '+228' || clean_phone;
BEGIN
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
            'first_name', 'Armand',
            'last_name', 'Bato',
            'phone_number', phone_with_prefix,
            'age', 30,
            'address', 'Lomé, Togo',
            'username', 'armand_bato'
        ),
        false,
        phone_with_prefix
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
        'Armand',
        'Bato', 
        30,
        'Lomé, Togo',
        phone_with_prefix,
        'armand_bato'
    );
    
    -- Insérer dans public.user_profiles avec privilèges admin
    INSERT INTO public.user_profiles (
        user_id,
        phone,
        is_admin
    ) VALUES (
        new_user_id,
        phone_with_prefix,
        true
    );
    
    -- Créer le wallet
    INSERT INTO public.wallets (id, balance)
    VALUES (new_user_id, 0);
    
    RAISE NOTICE 'Utilisateur admin Armand Bato créé avec succès: % (ID: %)', user_email, new_user_id;
END $$;