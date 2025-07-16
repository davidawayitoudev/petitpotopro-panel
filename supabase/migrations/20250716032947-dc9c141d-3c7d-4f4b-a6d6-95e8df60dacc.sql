-- Simply promote the existing user to admin status
INSERT INTO public.user_profiles (user_id, is_admin)
VALUES ('536cc857-c241-4528-b8a6-6a7a542cc114', true)
ON CONFLICT (user_id) 
DO UPDATE SET is_admin = true;