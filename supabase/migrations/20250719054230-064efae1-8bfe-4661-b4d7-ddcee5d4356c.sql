-- Add admin policy for bets table to allow admins to see all bets
CREATE POLICY "Admins can access all bets"
ON public.bets
FOR ALL
USING (is_current_user_admin());