-- Créer ou mettre à jour l'utilisateur admin Armand Bato avec numéro 98717198
DO $$
DECLARE
    target_user_id uuid;
    clean_phone text := '98717198';
    user_email text := clean_phone || '@zemoz.app';
BEGIN
    -- Trouver l'utilisateur par email ou téléphone
    SELECT au.id INTO target_user_id 
    FROM auth.users au 
    WHERE au.email = user_email OR au.phone = '+228' || clean_phone;
    
    IF target_user_id IS NOT NULL THEN
        -- L'utilisateur existe, le mettre à jour
        UPDATE public.user_profiles 
        SET is_admin = true, updated_at = now()
        WHERE user_id = target_user_id;
        
        -- Mettre à jour ou insérer le profil
        INSERT INTO public.profiles (
            user_id,
            first_name,
            last_name,
            age,
            address,
            phone_number,
            username
        ) VALUES (
            target_user_id,
            'Armand',
            'Bato', 
            30,
            'Lomé, Togo',
            '+228' || clean_phone,
            'armand_' || clean_phone
        ) ON CONFLICT (user_id) DO UPDATE SET
            first_name = 'Armand',
            last_name = 'Bato',
            phone_number = '+228' || clean_phone,
            username = 'armand_' || clean_phone,
            updated_at = now();
        
        -- Mettre à jour le mot de passe dans auth.users
        UPDATE auth.users 
        SET 
            encrypted_password = crypt('Welcome099!', gen_salt('bf')),
            updated_at = now()
        WHERE id = target_user_id;
        
        RAISE NOTICE 'Utilisateur existant mis à jour comme admin: Armand Bato - % (ID: %)', user_email, target_user_id;
    ELSE
        -- Créer un nouvel utilisateur complet
        target_user_id := gen_random_uuid();
        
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
            target_user_id,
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
                'phone_number', '+228' || clean_phone,
                'age', 30,
                'address', 'Lomé, Togo',
                'username', 'armand_' || clean_phone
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
            target_user_id,
            'Armand',
            'Bato', 
            30,
            'Lomé, Togo',
            '+228' || clean_phone,
            'armand_' || clean_phone
        );
        
        -- Insérer dans public.user_profiles avec privilèges admin
        INSERT INTO public.user_profiles (
            user_id,
            phone,
            is_admin
        ) VALUES (
            target_user_id,
            '+228' || clean_phone,
            true
        );
        
        -- Créer le wallet
        INSERT INTO public.wallets (id, balance)
        VALUES (target_user_id, 0);
        
        RAISE NOTICE 'Nouvel utilisateur admin créé: Armand Bato - % (ID: %)', user_email, target_user_id;
    END IF;
END $$;