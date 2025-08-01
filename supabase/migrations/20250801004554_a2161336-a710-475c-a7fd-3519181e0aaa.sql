-- Fix the remaining database functions that still need search_path

CREATE OR REPLACE FUNCTION public.calculate_coupon_total_odds(coupon_uuid uuid)
 RETURNS numeric
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
DECLARE
  total_odds NUMERIC := 1;
BEGIN
  SELECT COALESCE(PRODUCT(odds), 1) INTO total_odds
  FROM public.bet_selections 
  WHERE coupon_id = coupon_uuid;
  
  RETURN total_odds;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_coupon_status(coupon_uuid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
DECLARE
  pending_count INTEGER;
  won_count INTEGER;
  lost_count INTEGER;
  total_count INTEGER;
  coupon_type TEXT;
BEGIN
  -- Récupérer le type de coupon
  SELECT type INTO coupon_type FROM public.coupon WHERE id = coupon_uuid;
  
  -- Compter les statuts des sélections
  SELECT 
    COUNT(*) FILTER (WHERE status = 'pending'),
    COUNT(*) FILTER (WHERE status = 'won'),
    COUNT(*) FILTER (WHERE status = 'lost'),
    COUNT(*)
  INTO pending_count, won_count, lost_count, total_count
  FROM public.bet_selections 
  WHERE coupon_id = coupon_uuid;
  
  -- Logique de mise à jour du statut
  IF pending_count > 0 THEN
    -- Il y a encore des sélections en attente
    UPDATE public.coupon SET status = 'pending' WHERE id = coupon_uuid;
  ELSIF lost_count > 0 THEN
    -- Au moins une sélection perdue = coupon perdu
    UPDATE public.coupon 
    SET status = 'lost', settled_at = NOW() 
    WHERE id = coupon_uuid;
  ELSIF won_count = total_count THEN
    -- Toutes les sélections gagnées = coupon gagné
    UPDATE public.coupon 
    SET status = 'won', settled_at = NOW() 
    WHERE id = coupon_uuid;
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trigger_update_coupon_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
BEGIN
  -- Appeler la fonction de mise à jour du statut
  PERFORM public.update_coupon_status(COALESCE(NEW.coupon_id, OLD.coupon_id));
  RETURN COALESCE(NEW, OLD);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_platform_financial_stats()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    platform_gains_amount NUMERIC DEFAULT 0;
    platform_losses_amount NUMERIC DEFAULT 0;
    result_json JSON;
BEGIN
    -- Only admins can use this function
    IF NOT public.is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;

    -- Calculer les gains de la plateforme (mises des paris perdus)
    SELECT COALESCE(SUM(amount), 0)
    INTO platform_gains_amount
    FROM public.bets
    WHERE result = 'lost' OR result = 'lose' OR result = 'perdu';
    
    -- Calculer les pertes de la plateforme (gains nets payés aux gagnants)
    -- (amount * odds) - amount = gain net du joueur
    SELECT COALESCE(SUM((amount * odds) - amount), 0)
    INTO platform_losses_amount
    FROM public.bets
    WHERE result = 'won' OR result = 'win' OR result = 'gagné';
    
    -- Construire le résultat JSON
    result_json := json_build_object(
        'platform_gains', platform_gains_amount,
        'platform_losses', platform_losses_amount,
        'platform_profit', platform_gains_amount - platform_losses_amount
    );
    
    RETURN result_json;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  -- Create profile from user metadata
  INSERT INTO public.profiles (
    user_id,
    first_name,
    last_name,
    age,
    address,
    phone_number,
    username
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', ''),
    COALESCE((NEW.raw_user_meta_data ->> 'age')::integer, 18),
    COALESCE(NEW.raw_user_meta_data ->> 'address', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone_number', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'username', '')
  );
  
  -- Create user profile
  INSERT INTO public.user_profiles (
    user_id,
    phone
  ) VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'phone_number', NEW.phone, '')
  );
  
  -- Create wallet
  INSERT INTO public.wallets (id, balance)
  VALUES (NEW.id, 0);
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_profiles 
    WHERE user_id = auth.uid() 
    AND is_admin = true
  );
$function$;

CREATE OR REPLACE FUNCTION public.log_admin_action(action_text text, details_json jsonb DEFAULT NULL::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  INSERT INTO public.admin_logs (admin_user_id, action, details)
  VALUES (auth.uid(), action_text, details_json);
END;
$function$;