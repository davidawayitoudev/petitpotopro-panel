-- Fix remaining database functions with proper search_path settings

CREATE OR REPLACE FUNCTION public.get_user_statistics()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    total_users INTEGER;
    active_users INTEGER;
    locked_users INTEGER;
    admin_users INTEGER;
    new_users_today INTEGER;
    new_users_week INTEGER;
BEGIN
    -- Only admins can use this function
    IF NOT public.is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    SELECT COUNT(*) INTO total_users FROM public.user_profiles;
    SELECT COUNT(*) INTO locked_users FROM public.user_profiles WHERE is_locked = true;
    SELECT COUNT(*) INTO admin_users FROM public.user_profiles WHERE is_admin = true;
    SELECT COUNT(*) INTO new_users_today FROM public.user_profiles WHERE created_at >= CURRENT_DATE;
    SELECT COUNT(*) INTO new_users_week FROM public.user_profiles WHERE created_at >= CURRENT_DATE - INTERVAL '7 days';
    
    active_users := total_users - locked_users;

    RETURN json_build_object(
        'total_users', total_users,
        'active_users', active_users,
        'locked_users', locked_users,
        'admin_users', admin_users,
        'new_users_today', new_users_today,
        'new_users_week', new_users_week
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    user_email text;
BEGIN
    -- Only admins can use this function
    IF NOT public.is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Get user email for logging
    SELECT email INTO user_email FROM auth.users WHERE id = p_user_id;

    -- Delete from public tables first (cascade will handle relationships)
    DELETE FROM public.user_profiles WHERE user_id = p_user_id;
    DELETE FROM public.profiles WHERE user_id = p_user_id;
    DELETE FROM public.wallets WHERE id = p_user_id;
    DELETE FROM public.bets WHERE user_id = p_user_id;
    DELETE FROM public.transactions WHERE user_id = p_user_id;
    DELETE FROM public.notifications WHERE user_id = p_user_id;
    DELETE FROM public.favorite_matches WHERE user_id = p_user_id;
    DELETE FROM public.match_votes WHERE user_id = p_user_id;

    -- Delete from auth.users (this is the main deletion)
    DELETE FROM auth.users WHERE id = p_user_id;

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Utilisateur supprimé définitivement',
        jsonb_build_object(
            'deleted_user_id', p_user_id,
            'deleted_user_email', user_email,
            'timestamp', now()
        )
    );

    RETURN json_build_object('success', true, 'message', 'Utilisateur supprimé avec succès');
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_combo_bet_results()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$DECLARE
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
      
      -- Enregistrer la transaction (MODIFICATION ICI : 'win' au lieu de 'combo_win')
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
END;$function$;

CREATE OR REPLACE FUNCTION public.trigger_combo_validation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
BEGIN
  IF NEW.status = 'finished' AND OLD.status != 'finished' THEN
  IF NEW.etat = 'TERMINER' AND OLD.etat != 'TERMINER' THEN
    PERFORM public.validate_combo_bet_results();
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_combo_platform_financial_stats()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    combo_gains DECIMAL := 0;
    combo_losses DECIMAL := 0;
    result JSON;
BEGIN
    -- Vérifier si l'utilisateur est admin
    IF NOT public.is_current_user_admin() THEN
        RAISE EXCEPTION 'Access denied. Admin privileges required.';
    END IF;
    
    -- Calculer les gains nets de la plateforme (mises des paris combinés perdus)
    -- Quand le joueur perd, la plateforme garde toute sa mise
    SELECT COALESCE(SUM(amount), 0) INTO combo_gains
    FROM public.combo_bets
    WHERE status = 'lost';
    
    -- Calculer les pertes nettes de la plateforme (gains payés - mises reçues)
    -- Quand le joueur gagne, la plateforme perd (gain_payé - mise_reçue)
    SELECT COALESCE(SUM(potential_win - amount), 0) INTO combo_losses
    FROM public.combo_bets
    WHERE status = 'won';
    
    -- Construire le résultat JSON
    result := json_build_object(
        'combo_platform_gains', combo_gains,
        'combo_platform_losses', combo_losses
    );
    
    RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_missing_profiles()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    missing_count integer := 0;
    user_record record;
BEGIN
    -- Only admins can use this function
    IF NOT public.is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Find users without complete profiles
    FOR user_record IN 
        SELECT au.id, au.email, au.raw_user_meta_data,
               p.user_id as has_profile,
               up.user_id as has_user_profile
        FROM auth.users au
        LEFT JOIN public.profiles p ON au.id = p.user_id
        LEFT JOIN public.user_profiles up ON au.id = up.user_id
        WHERE p.user_id IS NULL OR up.user_id IS NULL
    LOOP
        -- Create profile in profiles table if missing
        IF user_record.has_profile IS NULL THEN
            INSERT INTO public.profiles (
                user_id,
                first_name,
                last_name,
                age,
                address,
                phone_number,
                username
            ) VALUES (
                user_record.id,
                COALESCE(user_record.raw_user_meta_data ->> 'first_name', ''),
                COALESCE(user_record.raw_user_meta_data ->> 'last_name', ''),
                COALESCE((user_record.raw_user_meta_data ->> 'age')::integer, 18),
                COALESCE(user_record.raw_user_meta_data ->> 'address', ''),
                COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
                COALESCE(user_record.raw_user_meta_data ->> 'username', '')
            );
        END IF;
        
        -- Create or update user_profiles table 
        INSERT INTO public.user_profiles (
            user_id,
            phone
        ) VALUES (
            user_record.id,
            COALESCE(user_record.raw_user_meta_data ->> 'phone_number', '')
        ) ON CONFLICT (user_id) DO UPDATE SET
            phone = COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
            updated_at = now();
        
        missing_count := missing_count + 1;
    END LOOP;

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Profils manquants créés automatiquement',
        jsonb_build_object(
            'profiles_created', missing_count,
            'timestamp', now()
        )
    );

    RETURN json_build_object(
        'success', true, 
        'message', format('%s profils créés/complétés avec succès', missing_count),
        'profiles_created', missing_count
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_profile_for_user(p_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    user_record record;
    has_profile boolean := false;
    has_user_profile boolean := false;
BEGIN
    -- Only admins can use this function
    IF NOT public.is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Get user data and check existing profiles
    SELECT au.id, au.email, au.raw_user_meta_data,
           p.user_id IS NOT NULL as profile_exists,
           up.user_id IS NOT NULL as user_profile_exists
    INTO user_record
    FROM auth.users au
    LEFT JOIN public.profiles p ON au.id = p.user_id
    LEFT JOIN public.user_profiles up ON au.id = up.user_id
    WHERE au.id = p_user_id;

    IF NOT FOUND THEN
        RETURN json_build_object('error', 'Utilisateur non trouvé');
    END IF;

    -- Create profile in profiles table if missing
    IF NOT user_record.profile_exists THEN
        INSERT INTO public.profiles (
            user_id,
            first_name,
            last_name,
            age,
            address,
            phone_number,
            username
        ) VALUES (
            user_record.id,
            COALESCE(user_record.raw_user_meta_data ->> 'first_name', ''),
            COALESCE(user_record.raw_user_meta_data ->> 'last_name', ''),
            COALESCE((user_record.raw_user_meta_data ->> 'age')::integer, 18),
            COALESCE(user_record.raw_user_meta_data ->> 'address', ''),
            COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
            COALESCE(user_record.raw_user_meta_data ->> 'username', '')
        );
    END IF;

    -- Create or update user_profiles table
    INSERT INTO public.user_profiles (
        user_id,
        phone
    ) VALUES (
        user_record.id,
        COALESCE(user_record.raw_user_meta_data ->> 'phone_number', '')
    ) ON CONFLICT (user_id) DO UPDATE SET
        phone = COALESCE(user_record.raw_user_meta_data ->> 'phone_number', ''),
        updated_at = now();

    -- Log the action
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Profil créé/complété manuellement',
        jsonb_build_object(
            'target_user_id', p_user_id, 
            'target_email', user_record.email,
            'timestamp', now()
        )
    );

    RETURN json_build_object('success', true, 'message', 'Profil créé/complété avec succès');
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_betting_statistics()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    total_wallets_balance integer := 0;
    total_pending_bets integer := 0;
    total_potential_winnings integer := 0;
    effective_balance integer := 0;
BEGIN
    -- Only admins can use this function
    IF NOT public.is_current_user_admin() THEN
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
$function$;

CREATE OR REPLACE FUNCTION public.place_combo_bet(p_selections jsonb, p_amount integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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
  
  -- Calculer les cotes totales avec validation
  FOR selection IN SELECT * FROM jsonb_array_elements(p_selections)
  LOOP
    IF (selection->>'odds')::NUMERIC <= 0 THEN
      RETURN json_build_object('error', 'Invalid odds in selection');
    END IF;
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
  
  -- Enregistrer la transaction avec le bon type
  INSERT INTO public.transactions (user_id, amount, type)
  VALUES (auth.uid(), -p_amount, 'bet');
  
  RETURN json_build_object('success', true, 'combo_bet_id', combo_bet_id, 'potential_win', potential_win);
END;
$function$;