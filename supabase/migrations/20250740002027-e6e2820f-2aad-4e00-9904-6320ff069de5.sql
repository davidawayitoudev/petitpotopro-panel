-- Migration: 20240601000000_create_coupon_tables
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS moddatetime;

-- Main coupon table
CREATE TABLE public.coupon (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('simple', 'combined')),
  amount INTEGER NOT NULL CHECK (amount >= 100 AND amount <= 50000),
  total_odds NUMERIC(10,2) NOT NULL,
  potential_win INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Bet selections table
CREATE TABLE public.bet_selections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  coupon_id UUID NOT NULL REFERENCES public.coupon(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id),
  prediction TEXT NOT NULL CHECK (prediction IN ('1', 'X', '2', 'over', 'under')),
  odds NUMERIC(5,2) NOT NULL,
  result TEXT NOT NULL DEFAULT 'pending' CHECK (result IN ('pending', 'won', 'lost')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_coupon_user ON public.coupon(user_id);
CREATE INDEX idx_coupon_status ON public.coupon(status);
CREATE INDEX idx_bet_selections_coupon ON public.bet_selections(coupon_id);
CREATE INDEX idx_bet_selections_match ON public.bet_selections(match_id);

-- Timestamp triggers
CREATE TRIGGER handle_coupon_updated_at BEFORE UPDATE ON public.coupon
  FOR EACH ROW EXECUTE PROCEDURE moddatetime(updated_at);

CREATE TRIGGER handle_bet_selections_updated_at BEFORE UPDATE ON public.bet_selections
  FOR EACH ROW EXECUTE PROCEDURE moddatetime(updated_at);

-- RLS Policies
ALTER TABLE public.coupon ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bet_selections ENABLE ROW LEVEL SECURITY;

-- Coupon policies
CREATE POLICY "Users can manage their own coupons" 
ON public.coupon 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Bet selections policies
CREATE POLICY "Users can manage their own bet selections" 
ON public.bet_selections
USING (
  EXISTS (SELECT 1 FROM public.coupon WHERE id = coupon_id AND user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.coupon WHERE id = coupon_id AND user_id = auth.uid())
);

-- Admin policies
CREATE POLICY "Admins have full access" 
ON public.coupon 
USING (is_current_user_admin());

CREATE POLICY "Admins have full access" 
ON public.bet_selections
USING (is_current_user_admin());

-- Function to place a bet
CREATE OR REPLACE FUNCTION public.place_bet(
  p_type TEXT,
  p_amount INTEGER,
  p_selections JSONB
) RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_balance INTEGER;
  v_coupon_id UUID;
  v_total_odds NUMERIC := 1;
  v_potential_win INTEGER;
  v_selection JSONB;
BEGIN
  -- Check user balance
  SELECT balance INTO v_balance FROM public.wallets WHERE user_id = auth.uid();
  
  IF v_balance IS NULL THEN
    RETURN json_build_object('error', 'Wallet not found');
  END IF;
  
  IF v_balance < p_amount THEN
    RETURN json_build_object('error', 'Insufficient balance');
  END IF;
  
  -- Calculate total odds
  FOR v_selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    v_total_odds := v_total_odds * (v_selection->>'odds')::NUMERIC;
  END LOOP;
  
  v_potential_win := (p_amount * v_total_odds)::INTEGER;
  
  -- Deduct amount from wallet
  UPDATE public.wallets 
  SET balance = balance - p_amount 
  WHERE user_id = auth.uid();
  
  -- Create coupon
  INSERT INTO public.coupon (user_id, type, amount, total_odds, potential_win)
  VALUES (auth.uid(), p_type, p_amount, v_total_odds, v_potential_win)
  RETURNING id INTO v_coupon_id;
  
  -- Create bet selections
  FOR v_selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    INSERT INTO public.bet_selections (
      coupon_id, 
      match_id, 
      prediction, 
      odds
    ) VALUES (
      v_coupon_id,
      (v_selection->>'match_id')::UUID,
      v_selection->>'prediction',
      (v_selection->>'odds')::NUMERIC
    );
  END LOOP;
  
  -- Record transaction
  INSERT INTO public.transactions (user_id, amount, type, reference_id)
  VALUES (auth.uid(), -p_amount, 'bet_placed', v_coupon_id);
  
  RETURN json_build_object(
    'success', true,
    'coupon_id', v_coupon_id,
    'potential_win', v_potential_win
  );
END;
$$;

-- Function to validate bet results
CREATE OR REPLACE FUNCTION public.validate_bet_results()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Simple bets validation
  PERFORM public.validate_simple_bets();
  -- Combined bets validation
  PERFORM public.validate_combined_bets();
END;
$$;

-- Function to validate simple bets
CREATE OR REPLACE FUNCTION public.validate_simple_bets()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_coupon RECORD;
  v_result TEXT;
BEGIN
  FOR v_coupon IN 
    SELECT c.id, c.user_id, c.potential_win, bs.match_id, bs.prediction
    FROM public.coupon c
    JOIN public.bet_selections bs ON c.id = bs.coupon_id
    WHERE c.status = 'pending'
    AND c.type = 'simple'
    AND EXISTS (
      SELECT 1 FROM public.matches m
      WHERE m.id = bs.match_id
      AND m.status = 'finished'
    )
  LOOP
    -- Determine result
    SELECT 
      CASE 
        WHEN bs.prediction = '1' AND m.home_score > m.away_score THEN 'won'
        WHEN bs.prediction = 'X' AND m.home_score = m.away_score THEN 'won'
        WHEN bs.prediction = '2' AND m.away_score > m.home_score THEN 'won'
        ELSE 'lost'
      END
    INTO v_result
    FROM public.bet_selections bs
    JOIN public.matches m ON bs.match_id = m.id
    WHERE bs.coupon_id = v_coupon.id;
    
    -- Update coupon and selection
    UPDATE public.coupon 
    SET status = v_result, settled_at = now()
    WHERE id = v_coupon.id;
    
    UPDATE public.bet_selections
    SET result = v_result
    WHERE coupon_id = v_coupon.id;
    
    -- Credit wallet if won
    IF v_result = 'won' THEN
      UPDATE public.wallets 
      SET balance = balance + v_coupon.potential_win
      WHERE user_id = v_coupon.user_id;
      
      INSERT INTO public.transactions (user_id, amount, type, reference_id)
      VALUES (v_coupon.user_id, v_coupon.potential_win, 'bet_won', v_coupon.id);
    END IF;
  END LOOP;
END;
$$;

-- Function to validate combined bets
CREATE OR REPLACE FUNCTION public.validate_combined_bets()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_coupon RECORD;
  v_all_won BOOLEAN;
  v_any_lost BOOLEAN;
BEGIN
  FOR v_coupon IN 
    SELECT c.id, c.user_id, c.potential_win
    FROM public.coupon c
    WHERE c.status = 'pending'
    AND c.type = 'combined'
    AND NOT EXISTS (
      SELECT 1 FROM public.bet_selections bs
      JOIN public.matches m ON bs.match_id = m.id
      WHERE bs.coupon_id = c.id
      AND m.status != 'finished'
    )
  LOOP
    -- Check results
    SELECT 
      bool_and(bs.result = 'won'),
      bool_or(bs.result = 'lost')
    INTO v_all_won, v_any_lost
    FROM public.bet_selections bs
    WHERE bs.coupon_id = v_coupon.id;
    
    -- Update coupon status
    IF v_all_won THEN
      UPDATE public.coupon 
      SET status = 'won', settled_at = now()
      WHERE id = v_coupon.id;
      
      -- Credit wallet
      UPDATE public.wallets 
      SET balance = balance + v_coupon.potential_win
      WHERE user_id = v_coupon.user_id;
      
      INSERT INTO public.transactions (user_id, amount, type, reference_id)
      VALUES (v_coupon.user_id, v_coupon.potential_win, 'bet_won', v_coupon.id);
    ELSIF v_any_lost THEN
      UPDATE public.coupon 
      SET status = 'lost', settled_at = now()
      WHERE id = v_coupon.id;
    END IF;
  END LOOP;
END;
$$;

-- Trigger for automatic validation
CREATE OR REPLACE FUNCTION public.trigger_bet_validation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'finished' AND OLD.status != 'finished' THEN
    PERFORM public.validate_bet_results();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER match_finished_bet_validation
  AFTER UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_bet_validation();