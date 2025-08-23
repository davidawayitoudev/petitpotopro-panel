-- Fix Security Definer View Issue
-- Drop and recreate the coupon_summary view without SECURITY DEFINER

DROP VIEW IF EXISTS public.coupon_summary;

-- Recreate the view with proper security (no SECURITY DEFINER, no RLS on views)
CREATE VIEW public.coupon_summary AS
SELECT 
  c.id,
  c.user_id,
  c.type,
  c.amount,
  c.total_odds,
  c.status,
  c.created_at,
  c.settled_at,
  count(bs.id) AS selections_count,
  count(bs.id) FILTER (WHERE (bs.status = 'pending'::text)) AS pending_selections,
  count(bs.id) FILTER (WHERE (bs.status = 'won'::text)) AS won_selections,
  count(bs.id) FILTER (WHERE (bs.status = 'lost'::text)) AS lost_selections,
  CASE
    WHEN (c.status = 'won'::text) THEN (c.amount * c.total_odds)
    ELSE (0)::numeric
  END AS potential_payout
FROM coupon c
LEFT JOIN bet_selections bs ON (c.id = bs.coupon_id)
WHERE c.user_id = auth.uid()  -- Security: users can only see their own coupons
GROUP BY c.id, c.user_id, c.type, c.amount, c.total_odds, c.status, c.created_at, c.settled_at;