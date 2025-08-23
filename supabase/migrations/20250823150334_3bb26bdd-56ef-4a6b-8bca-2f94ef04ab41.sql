-- Fix place_combo_bet function to work with new security restrictions
CREATE OR REPLACE FUNCTION public.place_combo_bet(p_selections jsonb, p_amount integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER  -- Key for bypassing RLS restrictions
 SET search_path TO ''
AS $function$
DECLARE
  current_balance INTEGER;
  combo_bet_id UUID;
  total_odds NUMERIC := 1;
  potential_win INTEGER;
  selection JSONB;
BEGIN
  -- Validate input parameters
  IF p_amount <= 0 THEN
    RETURN json_build_object('error', 'Invalid bet amount');
  END IF;
  
  -- Validate p_selections
  IF jsonb_typeof(p_selections) != 'array' THEN
    IF jsonb_typeof(p_selections) = 'string' THEN
      p_selections := (p_selections #>> '{}')::jsonb;
    END IF;
    
    IF jsonb_typeof(p_selections) != 'array' THEN
      RETURN json_build_object('error', 'p_selections must be an array, got: ' || jsonb_typeof(p_selections));
    END IF;
  END IF;
  
  -- Check if selections array is not empty
  IF jsonb_array_length(p_selections) = 0 THEN
    RETURN json_build_object('error', 'At least one selection is required');
  END IF;
  
  -- Vérifier le solde utilisateur (SECURITY DEFINER allows access)
  SELECT balance INTO current_balance 
  FROM public.wallets 
  WHERE id = auth.uid();
  
  IF current_balance IS NULL THEN
    RETURN json_build_object('error', 'Wallet not found');
  END IF;
  
  IF current_balance < p_amount THEN
    RETURN json_build_object('error', 'Insufficient balance');
  END IF;
  
  -- Calculer les cotes totales avec validation
  FOR selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    IF (selection->>'odds')::NUMERIC <= 0 THEN
      RETURN json_build_object('error', 'Invalid odds in selection');
    END IF;
    total_odds := total_odds * (selection->>'odds')::NUMERIC;
  END LOOP;
  
  potential_win := (p_amount * total_odds)::INTEGER;
  
  -- Déduire le montant du wallet (SECURITY DEFINER allows this)
  UPDATE public.wallets 
  SET balance = balance - p_amount, updated_at = now()
  WHERE id = auth.uid();
  
  -- Créer le pari combiné
  INSERT INTO public.combo_bets (user_id, amount, total_odds, potential_win)
  VALUES (auth.uid(), p_amount, total_odds, potential_win)
  RETURNING id INTO combo_bet_id;
  
  -- Créer les lignes de pari avec validation
  FOR selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    IF (selection->>'prediction') NOT IN ('1', 'X', '2') THEN
      RETURN json_build_object('error', 'Invalid prediction in selection');
    END IF;
    
    INSERT INTO public.combo_bet_lines (combo_bet_id, match_id, prediction, odds)
    VALUES (
      combo_bet_id, 
      (selection->>'matchId')::UUID, 
      selection->>'prediction', 
      (selection->>'odds')::NUMERIC
    );
  END LOOP;
  
  -- Enregistrer la transaction avec le bon type (SECURITY DEFINER allows this)
  INSERT INTO public.transactions (user_id, amount, type)
  VALUES (auth.uid(), -p_amount, 'bet');
  
  RETURN json_build_object('success', true, 'combo_bet_id', combo_bet_id, 'potential_win', potential_win);
END;
$function$;