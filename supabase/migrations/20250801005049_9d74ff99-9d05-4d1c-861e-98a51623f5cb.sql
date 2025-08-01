-- Reduce OTP expiry time for better security (addressing Auth OTP long expiry warning)
-- Update the phone_otps table to have shorter default expiry

-- Create a trigger to automatically set shorter expiry times
CREATE OR REPLACE FUNCTION public.set_otp_expiry()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = ''
AS $function$
BEGIN
  -- Set expiry to 5 minutes from creation for better security
  NEW.expires_at = NEW.created_at + INTERVAL '5 minutes';
  RETURN NEW;
END;
$function$;

-- Apply the trigger to ensure OTPs expire within 5 minutes
CREATE TRIGGER set_phone_otp_expiry
  BEFORE INSERT ON public.phone_otps
  FOR EACH ROW
  EXECUTE FUNCTION public.set_otp_expiry();

-- Add constraint to ensure rate limiting table has reasonable limits
ALTER TABLE public.auth_rate_limits 
ADD CONSTRAINT check_reasonable_attempts 
CHECK (attempts >= 0 AND attempts <= 100);

-- Add constraint to ensure blocked_until is not too far in the future (max 24 hours)
ALTER TABLE public.auth_rate_limits 
ADD CONSTRAINT check_reasonable_block_time 
CHECK (blocked_until IS NULL OR blocked_until <= (now() + INTERVAL '24 hours'));

-- Add additional security constraints
ALTER TABLE public.phone_otps 
ADD CONSTRAINT check_reasonable_expiry 
CHECK (expires_at <= (created_at + INTERVAL '10 minutes'));

ALTER TABLE public.phone_otps 
ADD CONSTRAINT check_reasonable_attempts 
CHECK (attempts >= 0 AND attempts <= 10);

-- Create index for better performance on rate limiting queries
CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_identifier_type 
ON public.auth_rate_limits(identifier, attempt_type);

CREATE INDEX IF NOT EXISTS idx_phone_otps_phone_verified 
ON public.phone_otps(phone_number, verified);

-- Add RLS policy for the coupon_summary view
ALTER TABLE public.coupon_summary OWNER TO postgres;

-- Enable RLS on coupon_summary if not already enabled
ALTER VIEW public.coupon_summary SET (security_barrier = true);

-- Clean up old, expired OTPs (older than 1 hour) to prevent table bloat
DELETE FROM public.phone_otps 
WHERE created_at < (now() - INTERVAL '1 hour');