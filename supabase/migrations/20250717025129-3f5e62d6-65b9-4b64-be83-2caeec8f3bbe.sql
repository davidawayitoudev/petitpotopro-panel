-- Fix infinite recursion by creating a security definer function for admin check
-- and updating the RLS policies

-- First, create a security definer function to check admin status
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Drop all problematic policies
DROP POLICY IF EXISTS "Users can view their own profile or admins can view all" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can update their own profile or admins can update all" ON public.user_profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.user_profiles;

DROP POLICY IF EXISTS "Wallet access by owner or admin" ON public.wallets;

DROP POLICY IF EXISTS "Users can view their own profile or admins can view all" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile or admins can update all" ON public.profiles;
DROP POLICY IF EXISTS "Users can create their own profile" ON public.profiles;

DROP POLICY IF EXISTS "User can access own transactions or admin can access all" ON public.transactions;

-- Recreate user_profiles policies with proper admin check
CREATE POLICY "Users can view their own profile"
ON public.user_profiles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all user profiles"
ON public.user_profiles
FOR SELECT
USING (public.is_current_user_admin());

CREATE POLICY "Users can update their own profile"
ON public.user_profiles
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can update all user profiles"
ON public.user_profiles
FOR UPDATE
USING (public.is_current_user_admin());

CREATE POLICY "Users can insert their own profile"
ON public.user_profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Recreate wallets policies
CREATE POLICY "Wallet access by owner"
ON public.wallets
FOR ALL
USING (auth.uid() = id);

CREATE POLICY "Admins can access all wallets"
ON public.wallets
FOR ALL
USING (public.is_current_user_admin());

-- Recreate profiles policies
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_current_user_admin());

CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
USING (public.is_current_user_admin());

CREATE POLICY "Users can create their own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Recreate transactions policies
CREATE POLICY "User can access own transactions"
ON public.transactions
FOR ALL
USING (auth.uid() = user_id);

CREATE POLICY "Admins can access all transactions"
ON public.transactions
FOR ALL
USING (public.is_current_user_admin());