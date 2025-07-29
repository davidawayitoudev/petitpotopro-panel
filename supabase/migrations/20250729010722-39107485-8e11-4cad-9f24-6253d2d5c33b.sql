-- Supprimer l'ancienne contrainte restrictive
ALTER TABLE public.profiles DROP CONSTRAINT profiles_phone_number_check;

-- Ajouter une nouvelle contrainte qui accepte les numéros togolais internationaux
ALTER TABLE public.profiles ADD CONSTRAINT profiles_phone_number_check 
CHECK (
  phone_number ~ '^(\+228[79][0-9]{7}|[79][0-9]{7})$'
);