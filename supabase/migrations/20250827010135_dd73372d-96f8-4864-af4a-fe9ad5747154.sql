-- Recréer le mot de passe pour l'utilisateur 90112233
DO $$
DECLARE
    target_user_id uuid;
BEGIN
    -- Trouver l'utilisateur
    SELECT id INTO target_user_id 
    FROM auth.users 
    WHERE email = '90112233@zemoz.app';
    
    IF target_user_id IS NOT NULL THEN
        -- Mettre à jour le mot de passe avec la fonction crypt appropriée
        UPDATE auth.users 
        SET 
            encrypted_password = crypt('Welcome099!', gen_salt('bf')),
            updated_at = now(),
            email_confirmed_at = now(),
            phone_confirmed_at = now()
        WHERE id = target_user_id;
        
        RAISE NOTICE 'Mot de passe mis à jour pour l\'utilisateur: %', target_user_id;
    ELSE
        RAISE NOTICE 'Utilisateur non trouvé';
    END IF;
END $$;