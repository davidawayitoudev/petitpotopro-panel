-- Créer les tables pour les paris combinés
CREATE TABLE public.combo_bets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 100 AND amount <= 50000),
  total_odds NUMERIC(10,2) NOT NULL,
  potential_win INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  validated_at TIMESTAMP WITH TIME ZONE
);

-- Activer RLS
ALTER TABLE public.combo_bets ENABLE ROW LEVEL SECURITY;

-- Policies pour combo_bets
CREATE POLICY "Users can view their own combo bets" 
ON public.combo_bets 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own combo bets" 
ON public.combo_bets 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can access all combo bets" 
ON public.combo_bets 
FOR ALL 
USING (is_current_user_admin());

-- Table pour les lignes de paris combinés
CREATE TABLE public.combo_bet_lines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  combo_bet_id UUID NOT NULL REFERENCES public.combo_bets(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id),
  prediction TEXT NOT NULL CHECK (prediction IN ('1', 'X', '2')),
  odds NUMERIC(5,2) NOT NULL,
  result TEXT NOT NULL DEFAULT 'pending' CHECK (result IN ('pending', 'won', 'lost')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Activer RLS
ALTER TABLE public.combo_bet_lines ENABLE ROW LEVEL SECURITY;

-- Policies pour combo_bet_lines
CREATE POLICY "Users can view their own combo bet lines" 
ON public.combo_bet_lines 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.combo_bets 
  WHERE id = combo_bet_id AND user_id = auth.uid()
));

CREATE POLICY "Users can create their own combo bet lines" 
ON public.combo_bet_lines 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.combo_bets 
  WHERE id = combo_bet_id AND user_id = auth.uid()
));

CREATE POLICY "Admins can access all combo bet lines" 
ON public.combo_bet_lines 
FOR ALL 
USING (is_current_user_admin());

-- Fonction pour placer un pari combiné
CREATE OR REPLACE FUNCTION public.place_combo_bet(
  p_selections JSONB,
  p_amount INTEGER
) RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_balance INTEGER;
  combo_bet_id UUID;
  total_odds NUMERIC := 1;
  potential_win INTEGER;
  selection JSONB;
BEGIN
  -- Vérifier le solde utilisateur
  SELECT balance INTO current_balance 
  FROM public.wallets 
  WHERE id = auth.uid();
  
  IF current_balance IS NULL THEN
    RETURN json_build_object('error', 'Wallet not found');
  END IF;
  
  IF current_balance < p_amount THEN
    RETURN json_build_object('error', 'Insufficient balance');
  END IF;
  
  -- Calculer les cotes totales
  FOR selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    total_odds := total_odds * (selection->>'odds')::NUMERIC;
  END LOOP;
  
  potential_win := (p_amount * total_odds)::INTEGER;
  
  -- Déduire le montant du wallet
  UPDATE public.wallets 
  SET balance = balance - p_amount, updated_at = now()
  WHERE id = auth.uid();
  
  -- Créer le pari combiné
  INSERT INTO public.combo_bets (user_id, amount, total_odds, potential_win)
  VALUES (auth.uid(), p_amount, total_odds, potential_win)
  RETURNING id INTO combo_bet_id;
  
  -- Créer les lignes de pari
  FOR selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    INSERT INTO public.combo_bet_lines (combo_bet_id, match_id, prediction, odds)
    VALUES (
      combo_bet_id, 
      (selection->>'matchId')::UUID, 
      selection->>'prediction', 
      (selection->>'odds')::NUMERIC
    );
  END LOOP;
  
  -- Enregistrer la transaction
  INSERT INTO public.transactions (user_id, amount, type)
  VALUES (auth.uid(), -p_amount, 'combo_bet');
  
  RETURN json_build_object('success', true, 'combo_bet_id', combo_bet_id, 'potential_win', potential_win);
END;
$$;

-- Fonction de validation automatique des résultats
CREATE OR REPLACE FUNCTION public.validate_combo_bet_results()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  combo_bet RECORD;
  all_won BOOLEAN;
  any_lost BOOLEAN;
BEGIN
  -- Parcourir tous les paris combinés en attente
  FOR combo_bet IN 
    SELECT cb.id, cb.user_id, cb.potential_win
    FROM public.combo_bets cb
    WHERE cb.status = 'pending'
    AND NOT EXISTS (
      SELECT 1 FROM public.combo_bet_lines cbl
      JOIN public.matches m ON cbl.match_id = m.id
      WHERE cbl.combo_bet_id = cb.id 
      AND m.status != 'finished'
    )
  LOOP
    -- Vérifier si tous les paris sont gagnants
    SELECT 
      bool_and(
        CASE 
          WHEN cbl.prediction = '1' AND m.home_score > m.away_score THEN true
          WHEN cbl.prediction = 'X' AND m.home_score = m.away_score THEN true
          WHEN cbl.prediction = '2' AND m.away_score > m.home_score THEN true
          ELSE false
        END
      ),
      bool_or(
        CASE 
          WHEN cbl.prediction = '1' AND m.home_score <= m.away_score THEN true
          WHEN cbl.prediction = 'X' AND m.home_score != m.away_score THEN true
          WHEN cbl.prediction = '2' AND m.away_score <= m.home_score THEN true
          ELSE false
        END
      )
    INTO all_won, any_lost
    FROM public.combo_bet_lines cbl
    JOIN public.matches m ON cbl.match_id = m.id
    WHERE cbl.combo_bet_id = combo_bet.id;
    
    IF all_won THEN
      -- Tous les paris sont gagnants
      UPDATE public.combo_bets 
      SET status = 'won', validated_at = now()
      WHERE id = combo_bet.id;
      
      -- Créditer le wallet
      UPDATE public.wallets 
      SET balance = balance + combo_bet.potential_win, updated_at = now()
      WHERE id = combo_bet.user_id;
      
      -- Enregistrer la transaction
      INSERT INTO public.transactions (user_id, amount, type)
      VALUES (combo_bet.user_id, combo_bet.potential_win, 'combo_win');
      
    ELSE
      -- Au moins un pari est perdu
      UPDATE public.combo_bets 
      SET status = 'lost', validated_at = now()
      WHERE id = combo_bet.id;
    END IF;
    
    -- Mettre à jour les résultats des lignes individuelles
    UPDATE public.combo_bet_lines cbl
    SET result = CASE 
      WHEN cbl.prediction = '1' AND m.home_score > m.away_score THEN 'won'
      WHEN cbl.prediction = 'X' AND m.home_score = m.away_score THEN 'won'
      WHEN cbl.prediction = '2' AND m.away_score > m.home_score THEN 'won'
      ELSE 'lost'
    END
    FROM public.matches m
    WHERE cbl.match_id = m.id 
    AND cbl.combo_bet_id = combo_bet.id;
  END LOOP;
END;
$$;

-- Trigger pour validation automatique quand un match se termine
CREATE OR REPLACE FUNCTION public.trigger_combo_validation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'finished' AND OLD.status != 'finished' THEN
    PERFORM public.validate_combo_bet_results();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER match_finished_combo_validation
  AFTER UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_combo_validation();