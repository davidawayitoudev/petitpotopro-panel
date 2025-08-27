-- Correction de l'erreur de confirmation_token NULL
-- Le problème vient du fait que la colonne confirmation_token contient des valeurs NULL
-- qui ne peuvent pas être converties en string lors des requêtes auth

-- Mettre à jour les valeurs NULL dans auth.users pour corriger l'erreur de scan
UPDATE auth.users 
SET confirmation_token = '' 
WHERE confirmation_token IS NULL;