-- Delete all existing data from simulation tables
DELETE FROM public.match_events;
DELETE FROM public.match_votes;
DELETE FROM public.bets;
DELETE FROM public.favorite_matches;
DELETE FROM public.matches;
DELETE FROM public.players;
DELETE FROM public.teams;
DELETE FROM public.informations;
DELETE FROM public.notifications;
DELETE FROM public.transactions;

-- Update RLS policies for informations to allow admin management
DROP POLICY IF EXISTS "Information is publicly readable" ON public.informations;
DROP POLICY IF EXISTS "Admins can manage informations" ON public.informations;

CREATE POLICY "Information is publicly readable" 
ON public.informations 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage informations" 
ON public.informations 
FOR ALL 
USING (EXISTS (
  SELECT 1 
  FROM public.user_profiles 
  WHERE user_id = auth.uid() 
  AND is_admin = true
));