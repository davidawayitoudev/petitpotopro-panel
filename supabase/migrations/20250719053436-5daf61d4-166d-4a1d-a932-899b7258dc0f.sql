-- Create function to get betting statistics for admin dashboard
CREATE OR REPLACE FUNCTION public.get_betting_statistics()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_wallets_balance integer := 0;
    total_pending_bets integer := 0;
    total_potential_winnings integer := 0;
    effective_balance integer := 0;
BEGIN
    -- Only admins can use this function
    IF NOT is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Get total balance from all wallets
    SELECT COALESCE(SUM(balance), 0) INTO total_wallets_balance 
    FROM public.wallets;
    
    -- Get total amount from pending bets
    SELECT COALESCE(SUM(amount), 0) INTO total_pending_bets 
    FROM public.bets 
    WHERE result = 'pending';
    
    -- Get total potential winnings from pending bets
    SELECT COALESCE(SUM(amount * odds), 0) INTO total_potential_winnings 
    FROM public.bets 
    WHERE result = 'pending';
    
    -- Calculate effective balance (wallets balance + pending bets)
    effective_balance := total_wallets_balance + total_pending_bets;

    RETURN json_build_object(
        'total_wallets_balance', total_wallets_balance,
        'total_pending_bets', total_pending_bets,
        'total_potential_winnings', total_potential_winnings,
        'effective_balance', effective_balance
    );
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_betting_statistics TO authenticated;