-- Fix database function security by adding proper search_path settings

-- Update all existing functions to include SET search_path = ''
CREATE OR REPLACE FUNCTION public.create_notification(p_user_id uuid, p_type text, p_message text, p_match_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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

CREATE OR REPLACE FUNCTION public.toggle_user_lock(p_user_id uuid, p_is_locked boolean, p_reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
    -- Add additional admin validation
    IF NOT public.is_current_user_admin() THEN
        RAISE EXCEPTION 'Access denied. Admin privileges required.';
    END IF;
    
    UPDATE public.user_profiles 
    SET 
        is_locked = p_is_locked,
        locked_at = CASE WHEN p_is_locked THEN now() ELSE NULL END,
        locked_by = CASE WHEN p_is_locked THEN auth.uid() ELSE NULL END,
        lock_reason = CASE WHEN p_is_locked THEN p_reason ELSE NULL END,
        updated_at = now()
    WHERE user_id = p_user_id;

    -- Enhanced logging with more details
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        CASE WHEN p_is_locked THEN 'Compte utilisateur verrouillé' ELSE 'Compte utilisateur déverrouillé' END,
        jsonb_build_object(
            'target_user_id', p_user_id,
            'is_locked', p_is_locked,
            'reason', p_reason,
            'timestamp', now(),
            'admin_ip', current_setting('request.jwt.claims', true)::jsonb->>'iss'
        )
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.place_bet(p_match_id uuid, p_amount integer, p_odds numeric, p_prediction text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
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
  
  IF p_prediction NOT IN ('1', 'X', '2') THEN
    RETURN json_build_object('error', 'Invalid prediction');
  END IF;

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
$function$;

CREATE OR REPLACE FUNCTION public.add_wallet_funds(p_amount integer, p_type text DEFAULT 'topup'::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  -- Validate input
  IF p_amount <= 0 THEN
    RETURN json_build_object('error', 'Invalid amount');
  END IF;
  
  IF p_type NOT IN ('topup', 'admin_credit', 'win', 'refund') THEN
    RETURN json_build_object('error', 'Invalid transaction type');
  END IF;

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
$function$;

CREATE OR REPLACE FUNCTION public.admin_reset_user_password(p_email text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    result JSON;
BEGIN
    -- Enhanced admin validation
    IF NOT public.is_current_user_admin() THEN
        RETURN json_build_object('error', 'Access denied');
    END IF;
    
    -- Validate email format
    IF p_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
        RETURN json_build_object('error', 'Invalid email format');
    END IF;

    -- Enhanced logging
    INSERT INTO public.admin_logs (admin_user_id, action, details)
    VALUES (
        auth.uid(), 
        'Réinitialisation mot de passe demandée',
        jsonb_build_object(
            'target_email', p_email,
            'timestamp', now(),
            'admin_ip', current_setting('request.jwt.claims', true)::jsonb->>'iss'
        )
    );

    RETURN json_build_object('success', true, 'message', 'Email de réinitialisation envoyé');
END;
$function$;

-- Update is_current_user_admin with proper search path
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  );
END;
$function$;

-- Add rate limiting table for authentication attempts
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier text NOT NULL, -- phone number or IP
    attempt_type text NOT NULL, -- 'login', 'otp_request', 'otp_verify'
    attempts integer DEFAULT 0,
    last_attempt timestamp with time zone DEFAULT now(),
    blocked_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE(identifier, attempt_type)
);

-- Enable RLS on rate limits table
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;

-- Policy for service role to manage rate limits
CREATE POLICY "Service role can manage rate limits" ON public.auth_rate_limits
FOR ALL USING (auth.role() = 'service_role');

-- Add function to check and update rate limits
CREATE OR REPLACE FUNCTION public.check_rate_limit(p_identifier text, p_attempt_type text, p_max_attempts integer DEFAULT 5, p_window_minutes integer DEFAULT 15)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path = ''
AS $function$
DECLARE
    current_attempts integer := 0;
    last_attempt_time timestamp with time zone;
    is_blocked boolean := false;
    blocked_until_time timestamp with time zone;
BEGIN
    -- Get current rate limit data
    SELECT attempts, last_attempt, blocked_until 
    INTO current_attempts, last_attempt_time, blocked_until_time
    FROM public.auth_rate_limits 
    WHERE identifier = p_identifier AND attempt_type = p_attempt_type;
    
    -- Check if currently blocked
    IF blocked_until_time IS NOT NULL AND blocked_until_time > now() THEN
        RETURN json_build_object(
            'allowed', false, 
            'blocked_until', blocked_until_time,
            'message', 'Too many attempts. Please try again later.'
        );
    END IF;
    
    -- Reset counter if window expired
    IF last_attempt_time IS NULL OR last_attempt_time < (now() - interval '1 minute' * p_window_minutes) THEN
        current_attempts := 0;
    END IF;
    
    -- Check if limit exceeded
    IF current_attempts >= p_max_attempts THEN
        blocked_until_time := now() + interval '1 minute' * p_window_minutes;
        
        INSERT INTO public.auth_rate_limits (identifier, attempt_type, attempts, blocked_until)
        VALUES (p_identifier, p_attempt_type, current_attempts + 1, blocked_until_time)
        ON CONFLICT (identifier, attempt_type) 
        DO UPDATE SET 
            attempts = current_attempts + 1,
            last_attempt = now(),
            blocked_until = blocked_until_time;
            
        RETURN json_build_object(
            'allowed', false,
            'blocked_until', blocked_until_time,
            'message', 'Rate limit exceeded. Account temporarily blocked.'
        );
    END IF;
    
    -- Increment attempt counter
    INSERT INTO public.auth_rate_limits (identifier, attempt_type, attempts, last_attempt)
    VALUES (p_identifier, p_attempt_type, current_attempts + 1, now())
    ON CONFLICT (identifier, attempt_type) 
    DO UPDATE SET 
        attempts = auth_rate_limits.attempts + 1,
        last_attempt = now(),
        blocked_until = NULL;
    
    RETURN json_build_object(
        'allowed', true,
        'attempts_remaining', p_max_attempts - (current_attempts + 1)
    );
END;
$function$;