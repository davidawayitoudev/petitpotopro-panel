
-- Corrige les échecs de login (500) causés par des valeurs NULL
-- dans des colonnes texte attendues par GoTrue (auth.users)

-- Backfill des colonnes sensibles aux NULL
UPDATE auth.users SET email_change = '' WHERE email_change IS NULL;
UPDATE auth.users SET email_change_token_new = '' WHERE email_change_token_new IS NULL;
UPDATE auth.users SET recovery_token = '' WHERE recovery_token IS NULL;

-- Par sécurité, normaliser aussi confirmation_token si jamais NULL
UPDATE auth.users SET confirmation_token = '' WHERE confirmation_token IS NULL;

-- Vérification post-migration (les 4 compteurs doivent être à 0)
SELECT 
  SUM(CASE WHEN email_change IS NULL THEN 1 ELSE 0 END) AS email_change_nulls,
  SUM(CASE WHEN email_change_token_new IS NULL THEN 1 ELSE 0 END) AS email_change_token_new_nulls,
  SUM(CASE WHEN recovery_token IS NULL THEN 1 ELSE 0 END) AS recovery_token_nulls,
  SUM(CASE WHEN confirmation_token IS NULL THEN 1 ELSE 0 END) AS confirmation_token_nulls
FROM auth.users;
