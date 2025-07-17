-- Create function to place a bet
CREATE OR REPLACE FUNCTION public.place_bet(
  p_match_id uuid,
  p_amount integer,
  p_odds numeric,
  p_prediction text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_balance integer;
  bet_id uuid;
BEGIN
  -- Check user balance
  SELECT balance INTO current_balance 
  FROM public.wallets 
  WHERE id = auth.uid();
  
  IF current_balance IS NULL THEN
    RETURN json_build_object('error', 'Wallet not found');
  END IF;
  
  IF current_balance < p_amount THEN
    RETURN json_build_object('error', 'Insufficient balance');
  END IF;
  
  -- Deduct amount from wallet
  UPDATE public.wallets 
  SET balance = balance - p_amount, updated_at = now()
  WHERE id = auth.uid();
  
  -- Insert bet
  INSERT INTO public.bets (user_id, match_id, amount, odds, prediction)
  VALUES (auth.uid(), p_match_id, p_amount, p_odds, p_prediction)
  RETURNING id INTO bet_id;
  
  -- Insert transaction record
  INSERT INTO public.transactions (user_id, match_id, amount, type)
  VALUES (auth.uid(), p_match_id, -p_amount, 'bet');
  
  RETURN json_build_object('success', true, 'bet_id', bet_id);
END;
$$;

-- Create function to add wallet funds
CREATE OR REPLACE FUNCTION public.add_wallet_funds(
  p_amount integer,
  p_type text DEFAULT 'topup'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Add amount to wallet
  UPDATE public.wallets 
  SET balance = balance + p_amount, updated_at = now()
  WHERE id = auth.uid();
  
  -- Insert transaction record
  INSERT INTO public.transactions (user_id, amount, type)
  VALUES (auth.uid(), p_amount, p_type);
  
  RETURN json_build_object('success', true, 'new_balance', (
    SELECT balance FROM public.wallets WHERE id = auth.uid()
  ));
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.place_bet TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_wallet_funds TO authenticated;