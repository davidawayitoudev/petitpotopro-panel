-- Update RLS policies to allow admins to see all users and wallets

-- Drop existing policies for user_profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.user_profiles;

-- Create new policies for user_profiles that allow admin access
CREATE POLICY "Users can view their own profile or admins can view all"
ON public.user_profiles
FOR SELECT
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = auth.uid() AND up.is_admin = true
  )
);

CREATE POLICY "Users can update their own profile or admins can update all"
ON public.user_profiles
FOR UPDATE
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = auth.uid() AND up.is_admin = true
  )
);

CREATE POLICY "Users can insert their own profile"
ON public.user_profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Update wallets policies to allow admin access
DROP POLICY IF EXISTS "Wallet access by owner" ON public.wallets;

CREATE POLICY "Wallet access by owner or admin"
ON public.wallets
FOR ALL
USING (
  auth.uid() = id OR 
  EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = auth.uid() AND up.is_admin = true
  )
);

-- Update profiles policies to allow admin access
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can create their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile or admins can view all"
ON public.profiles
FOR SELECT
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = auth.uid() AND up.is_admin = true
  )
);

CREATE POLICY "Users can update their own profile or admins can update all"
ON public.profiles
FOR UPDATE
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = auth.uid() AND up.is_admin = true
  )
);

CREATE POLICY "Users can create their own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Update transactions policies to allow admin access
DROP POLICY IF EXISTS "User can access own transactions" ON public.transactions;

CREATE POLICY "User can access own transactions or admin can access all"
ON public.transactions
FOR ALL
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.user_profiles up 
    WHERE up.user_id = auth.uid() AND up.is_admin = true
  )
);