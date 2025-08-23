-- Fix validate_combo_bet_results function to work with new security restrictions
CREATE OR REPLACE FUNCTION public.validate_combo_bet_results()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER  -- Key for bypassing RLS restrictions
 SET search_path TO ''
AS $function$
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
      
      -- Créditer le wallet (SECURITY DEFINER allows this)
      UPDATE public.wallets 
      SET balance = balance + combo_bet.potential_win, updated_at = now()
      WHERE id = combo_bet.user_id;
      
      -- Enregistrer la transaction
      INSERT INTO public.transactions (user_id, amount, type)
      VALUES (combo_bet.user_id, combo_bet.potential_win, 'win');
      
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
$function$;

-- Create notification function with SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.create_notification(p_user_id uuid, p_type text, p_message text, p_match_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER  -- Key for bypassing RLS restrictions
 SET search_path TO ''
AS $function$
DECLARE
  notification_id uuid;
BEGIN
  INSERT INTO public.notifications (user_id, type, message, match_id)
  VALUES (p_user_id, p_type, p_message, p_match_id)
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$function$;