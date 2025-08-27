-- Mettre à jour l'utilisateur existant comme admin Armand Bato
DO $$
DECLARE
    target_user_id uuid;
    clean_phone text := '98717198';
    user_email text := clean_phone || '@zemoz.app';
BEGIN
    -- Trouver l'utilisateur existant
    SELECT au.id INTO target_user_id 
    FROM auth.users au 
    WHERE au.email = user_email OR au.phone = '+228' || clean_phone;
    
    IF target_user_id IS NOT NULL THEN
        -- Mettre à jour comme admin
        UPDATE public.user_profiles 
        SET is_admin = true, updated_at = now()
        WHERE user_id = target_user_id;
        
        -- Mettre à jour le profil existant
        UPDATE public.profiles 
        SET 
            first_name = 'Armand',
            last_name = 'Bato',
            phone_number = '+228' || clean_phone,
            username = 'armand_' || clean_phone,
            updated_at = now()
        WHERE user_id = target_user_id;
        
        -- Mettre à jour le mot de passe
        UPDATE auth.users 
        SET 
            encrypted_password = crypt('Welcome099!', gen_salt('bf')),
            updated_at = now()
        WHERE id = target_user_id;
        
        RAISE NOTICE 'Utilisateur existant mis à jour: Armand Bato - % (ID: %)', user_email, target_user_id;
    ELSE
        RAISE NOTICE 'Aucun utilisateur trouvé avec le numéro % ou email %', clean_phone, user_email;
    END IF;
END $$;