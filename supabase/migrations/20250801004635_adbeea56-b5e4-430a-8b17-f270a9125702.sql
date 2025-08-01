-- Fix the security definer view issue by dropping and recreating the view as a normal view
DROP VIEW IF EXISTS public.coupon_summary;

-- Create a normal view without SECURITY DEFINER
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
  COUNT(bs.id) FILTER (WHERE bs.status = 'pending') as pending_selections,
  COUNT(bs.id) FILTER (WHERE bs.status = 'won') as won_selections,
  COUNT(bs.id) FILTER (WHERE bs.status = 'lost') as lost_selections,
  CASE 
    WHEN c.status = 'won' THEN c.amount * c.total_odds
    ELSE 0 
  END as potential_payout
FROM public.coupon c
LEFT JOIN public.bet_selections bs ON c.id = bs.coupon_id
GROUP BY c.id, c.user_id, c.amount, c.total_odds, c.type, c.status, c.created_at, c.settled_at;

-- Find the remaining function without search_path
SELECT 
    p.proname as function_name,
    n.nspname as schema_name,
    pg_get_function_identity_arguments(p.oid) as arguments
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
AND p.proname NOT LIKE 'pg_%'
AND NOT EXISTS (
    SELECT 1 FROM pg_proc_config pc 
    WHERE pc.oid = p.oid 
    AND pc.config @> ARRAY['search_path=']
)
ORDER BY p.proname;