-- Create table for storing phone OTPs
CREATE TABLE public.phone_otps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  phone_number TEXT NOT NULL,
  otp_code TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.phone_otps ENABLE ROW LEVEL SECURITY;

-- Create policies for phone_otps (admin access only for security)
CREATE POLICY "Service role can manage phone_otps" 
ON public.phone_otps 
FOR ALL 
USING (auth.role() = 'service_role');

-- Create index for better performance
CREATE INDEX idx_phone_otps_phone_number ON public.phone_otps(phone_number);
CREATE INDEX idx_phone_otps_expires_at ON public.phone_otps(expires_at);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_phone_otps_updated_at
BEFORE UPDATE ON public.phone_otps
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();