-- Add username field to profiles table
ALTER TABLE public.profiles ADD COLUMN username text UNIQUE;

-- Add constraint to ensure username is not empty
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_not_empty CHECK (username IS NULL OR length(trim(username)) > 0);

-- Update the handle_new_user function to include username
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (
    user_id,
    first_name,
    last_name,
    age,
    address,
    phone_number,
    username
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', ''),
    COALESCE((NEW.raw_user_meta_data ->> 'age')::integer, 18),
    COALESCE(NEW.raw_user_meta_data ->> 'address', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone_number', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'username', '')
  );
  
  -- Create wallet
  INSERT INTO public.wallets (id, balance)
  VALUES (NEW.id, 0);
  
  RETURN NEW;
END;
$function$;