-- Mettre à jour l'email de l'utilisateur qui n'en a pas
UPDATE auth.users 
SET email = '22897475769@zemoz.app',
    email_confirmed_at = now(),
    updated_at = now()
WHERE id = '7bf25d4b-75f7-4f72-b7f7-fedb8aba2132' AND email IS NULL;