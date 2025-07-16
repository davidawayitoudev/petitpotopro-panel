-- Ensure the existing user has an admin profile
INSERT INTO public.user_profiles (user_id, is_admin, phone)
VALUES ('536cc857-c241-4528-b8a6-6a7a542cc114', true, null)
ON CONFLICT (user_id) 
DO UPDATE SET is_admin = true;

-- Also ensure this user has proper profile data
INSERT INTO public.profiles (user_id, first_name, last_name, age, address, phone_number)
VALUES ('536cc857-c241-4528-b8a6-6a7a542cc114', 'Admin', 'User', 25, 'Admin Address', 'Admin Phone')
ON CONFLICT (user_id) 
DO NOTHING;