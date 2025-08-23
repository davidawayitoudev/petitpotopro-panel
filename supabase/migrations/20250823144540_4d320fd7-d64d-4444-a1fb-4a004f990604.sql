-- Fix place_bet function to work with new security restrictions
-- The function needs to use SECURITY DEFINER to bypass RLS restrictions

CREATE OR REPLACE FUNCTION public.place_bet(p_match_id uuid, p_amount integer, p_odds numeric, p_prediction text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER  -- This is key - allows function to bypass RLS
 SET search_path TO ''
AS $function$
DECLARE
  current_balance integer;
  bet_id uuid;
BEGIN
  -- Validate input parameters
  IF p_amount <= 0 THEN
    RETURN json_build_object('error', 'Invalid bet amount');
  END IF;
  
  IF p_odds <= 0 THEN
    RETURN json_build_object('error', 'Invalid odds');
  END IF;
  
  IF p_prediction NOT IN ('home', 'draw', 'away') THEN
    RETURN json_build_object('error', 'Invalid prediction');
  END IF;

  -- Check user balance (using SECURITY DEFINER context)
  SELECT balance INTO current_balance 
  FROM public.wallets 
  WHERE id = auth.uid();
  
  IF current_balance IS NULL THEN
    RETURN json_build_object('error', 'Wallet not found');
  END IF;
  
  IF current_balance < p_amount THEN
    RETURN json_build_object('error', 'Insufficient balance');
  END IF;
  
  -- Deduct amount from wallet (SECURITY DEFINER allows this)
  UPDATE public.wallets 
  SET balance = balance - p_amount, updated_at = now()
  WHERE id = auth.uid();
  
  -- Insert bet (convert prediction to database format)
  INSERT INTO public.bets (user_id, match_id, amount, odds, prediction)
  VALUES (auth.uid(), p_match_id, p_amount, p_odds, p_prediction)
  RETURNING id INTO bet_id;
  
  -- Insert transaction record (SECURITY DEFINER allows this)
  INSERT INTO public.transactions (user_id, match_id, amount, type)
  VALUES (auth.uid(), p_match_id, -p_amount, 'bet');
  
  RETURN json_build_object('success', true, 'bet_id', bet_id);
END;
$function$;

-- Also fix add_wallet_funds to work with new restrictions
CREATE OR REPLACE FUNCTION public.add_wallet_funds(p_amount integer, p_type text DEFAULT 'topup'::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER  -- Key for bypassing RLS
 SET search_path TO ''
AS $function$
BEGIN
  -- Validate input
  IF p_amount <= 0 THEN
    RETURN json_build_object('error', 'Invalid amount');
  END IF;
  
  IF p_type NOT IN ('topup', 'admin_credit', 'win', 'refund') THEN
    RETURN json_build_object('error', 'Invalid transaction type');
  END IF;

  -- Add amount to wallet (SECURITY DEFINER allows this)
  UPDATE public.wallets 
  SET balance = balance + p_amount, updated_at = now()
  WHERE id = auth.uid();
  
  -- Insert transaction record (SECURITY DEFINER allows this)
  INSERT INTO public.transactions (user_id, amount, type)
  VALUES (auth.uid(), p_amount, p_type);
  
  RETURN json_build_object('success', true, 'new_balance', (
    SELECT balance FROM public.wallets WHERE id = auth.uid()
  ));
END;
$function$;