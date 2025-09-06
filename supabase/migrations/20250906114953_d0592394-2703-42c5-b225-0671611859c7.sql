-- Supprimer la vue problématique coupon_summary qui cause des problèmes de sécurité
DROP VIEW IF EXISTS public.coupon_summary;

-- Créer une vue sécurisée sans SECURITY DEFINER
CREATE VIEW public.coupon_summary AS
SELECT 
  c.id,
  c.user_id,
  c.amount,
  c.total_odds,
  c.type,
  c.status,
  c.created_at,
  c.settled_at,
  COUNT(bs.id) as selections_count,
  COUNT(CASE WHEN bs.status = 'pending' THEN 1 END) as pending_selections,
  COUNT(CASE WHEN bs.status = 'won' THEN 1 END) as won_selections,
  COUNT(CASE WHEN bs.status = 'lost' THEN 1 END) as lost_selections,
  (c.amount * c.total_odds) as potential_payout
FROM public.coupon c
LEFT JOIN public.bet_selections bs ON c.id = bs.coupon_id
GROUP BY c.id, c.user_id, c.amount, c.total_odds, c.type, c.status, c.created_at, c.settled_at;

-- Appliquer RLS sur la nouvelle vue
ALTER VIEW public.coupon_summary SET (security_invoker = true);

-- Créer une politique RLS pour la vue
CREATE POLICY "Users can view their own coupon summary" 
ON public.coupon_summary
FOR SELECT 
USING (auth.uid() = user_id);