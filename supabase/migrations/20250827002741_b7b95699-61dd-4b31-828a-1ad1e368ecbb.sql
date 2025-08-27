-- Create a comprehensive user report function
CREATE OR REPLACE FUNCTION public.get_users_financial_report()
 RETURNS TABLE(
   user_id uuid,
   email character varying,
   first_name text,
   last_name text,
   phone_number text,
   registration_date timestamp with time zone,
   current_balance integer,
   total_deposited integer,
   total_bet_amount integer,
   total_bets_count bigint,
   total_winnings integer,
   total_losses integer,
   net_profit_loss integer,
   pending_bets_amount integer,
   pending_bets_count bigint,
   won_bets_count bigint,
   lost_bets_count bigint,
   combo_total_bet_amount integer,
   combo_total_bets_count bigint,
   combo_total_winnings integer,
   combo_total_losses integer,
   combo_net_profit_loss integer,
   combo_pending_bets_amount integer,
   combo_pending_bets_count bigint,
   combo_won_bets_count bigint,
   combo_lost_bets_count bigint,
   last_activity timestamp with time zone
 )
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- Only admins can access this sensitive report
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Access denied. Admin privileges required.';
  END IF;

  RETURN QUERY
  SELECT 
    au.id as user_id,
    au.email,
    COALESCE(p.first_name, '') as first_name,
    COALESCE(p.last_name, '') as last_name,
    COALESCE(p.phone_number, up.phone, '') as phone_number,
    au.created_at as registration_date,
    
    -- Wallet information
    COALESCE(w.balance, 0) as current_balance,
    
    -- Total deposited (sum of positive transactions)
    COALESCE((
      SELECT SUM(amount) 
      FROM public.transactions t 
      WHERE t.user_id = au.id 
      AND t.amount > 0 
      AND t.type IN ('topup', 'admin_credit')
    ), 0) as total_deposited,
    
    -- Individual bets statistics
    COALESCE((SELECT SUM(ABS(amount)) FROM public.bets b WHERE b.user_id = au.id), 0) as total_bet_amount,
    COALESCE((SELECT COUNT(*) FROM public.bets b WHERE b.user_id = au.id), 0) as total_bets_count,
    
    -- Individual bets winnings (amount * odds for won bets minus original amount)
    COALESCE((
      SELECT SUM((amount * odds) - amount) 
      FROM public.bets b 
      WHERE b.user_id = au.id 
      AND b.result IN ('won', 'win', 'gagné')
    ), 0) as total_winnings,
    
    -- Individual bets losses (amount for lost bets)
    COALESCE((
      SELECT SUM(amount) 
      FROM public.bets b 
      WHERE b.user_id = au.id 
      AND b.result IN ('lost', 'lose', 'perdu')
    ), 0) as total_losses,
    
    -- Net profit/loss for individual bets
    COALESCE((
      SELECT 
        COALESCE(SUM(
          CASE 
            WHEN b.result IN ('won', 'win', 'gagné') THEN (amount * odds) - amount
            WHEN b.result IN ('lost', 'lose', 'perdu') THEN -amount
            ELSE 0
          END
        ), 0)
      FROM public.bets b 
      WHERE b.user_id = au.id
    ), 0) as net_profit_loss,
    
    -- Pending individual bets
    COALESCE((SELECT SUM(amount) FROM public.bets b WHERE b.user_id = au.id AND b.result = 'pending'), 0) as pending_bets_amount,
    COALESCE((SELECT COUNT(*) FROM public.bets b WHERE b.user_id = au.id AND b.result = 'pending'), 0) as pending_bets_count,
    
    -- Won/Lost bets count
    COALESCE((SELECT COUNT(*) FROM public.bets b WHERE b.user_id = au.id AND b.result IN ('won', 'win', 'gagné')), 0) as won_bets_count,
    COALESCE((SELECT COUNT(*) FROM public.bets b WHERE b.user_id = au.id AND b.result IN ('lost', 'lose', 'perdu')), 0) as lost_bets_count,
    
    -- Combo bets statistics
    COALESCE((SELECT SUM(amount) FROM public.combo_bets cb WHERE cb.user_id = au.id), 0) as combo_total_bet_amount,
    COALESCE((SELECT COUNT(*) FROM public.combo_bets cb WHERE cb.user_id = au.id), 0) as combo_total_bets_count,
    
    -- Combo bets winnings (potential_win - amount for won combo bets)
    COALESCE((
      SELECT SUM(potential_win - amount) 
      FROM public.combo_bets cb 
      WHERE cb.user_id = au.id 
      AND cb.status = 'won'
    ), 0) as combo_total_winnings,
    
    -- Combo bets losses (amount for lost combo bets)
    COALESCE((
      SELECT SUM(amount) 
      FROM public.combo_bets cb 
      WHERE cb.user_id = au.id 
      AND cb.status = 'lost'
    ), 0) as combo_total_losses,
    
    -- Net profit/loss for combo bets
    COALESCE((
      SELECT 
        COALESCE(SUM(
          CASE 
            WHEN cb.status = 'won' THEN potential_win - amount
            WHEN cb.status = 'lost' THEN -amount
            ELSE 0
          END
        ), 0)
      FROM public.combo_bets cb 
      WHERE cb.user_id = au.id
    ), 0) as combo_net_profit_loss,
    
    -- Pending combo bets
    COALESCE((SELECT SUM(amount) FROM public.combo_bets cb WHERE cb.user_id = au.id AND cb.status = 'pending'), 0) as combo_pending_bets_amount,
    COALESCE((SELECT COUNT(*) FROM public.combo_bets cb WHERE cb.user_id = au.id AND cb.status = 'pending'), 0) as combo_pending_bets_count,
    
    -- Won/Lost combo bets count
    COALESCE((SELECT COUNT(*) FROM public.combo_bets cb WHERE cb.user_id = au.id AND cb.status = 'won'), 0) as combo_won_bets_count,
    COALESCE((SELECT COUNT(*) FROM public.combo_bets cb WHERE cb.user_id = au.id AND cb.status = 'lost'), 0) as combo_lost_bets_count,
    
    -- Last activity (most recent bet or combo bet)
    GREATEST(
      COALESCE((SELECT MAX(created_at) FROM public.bets b WHERE b.user_id = au.id), au.created_at),
      COALESCE((SELECT MAX(created_at) FROM public.combo_bets cb WHERE cb.user_id = au.id), au.created_at),
      COALESCE((SELECT MAX(created_at) FROM public.transactions t WHERE t.user_id = au.id), au.created_at)
    ) as last_activity
    
  FROM auth.users au
  LEFT JOIN public.profiles p ON au.id = p.user_id
  LEFT JOIN public.user_profiles up ON au.id = up.user_id
  LEFT JOIN public.wallets w ON au.id = w.id
  ORDER BY au.created_at DESC;
END;
$function$;