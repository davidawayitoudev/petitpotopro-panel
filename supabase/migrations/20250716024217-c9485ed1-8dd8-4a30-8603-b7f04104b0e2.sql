-- Add is_admin column to user_profiles first
ALTER TABLE public.user_profiles 
ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT false;

-- Add teams table
CREATE TABLE public.teams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for teams
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

-- Teams are publicly readable
CREATE POLICY "Teams are publicly readable" 
ON public.teams 
FOR SELECT 
USING (true);

-- Only admins can manage teams
CREATE POLICY "Admins can manage teams" 
ON public.teams 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.user_profiles 
  WHERE user_id = auth.uid() AND is_admin = true
));

-- Add admin_logs table
CREATE TABLE public.admin_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id UUID NOT NULL,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for admin_logs
ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view admin logs
CREATE POLICY "Admins can view admin logs" 
ON public.admin_logs 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.user_profiles 
  WHERE user_id = auth.uid() AND is_admin = true
));

-- Only admins can insert admin logs
CREATE POLICY "Admins can insert admin logs" 
ON public.admin_logs 
FOR INSERT 
WITH CHECK (EXISTS (
  SELECT 1 FROM public.user_profiles 
  WHERE user_id = auth.uid() AND is_admin = true
));

-- Create storage bucket for team logos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('team-logos', 'team-logos', true);

-- Storage policies for team logos
CREATE POLICY "Team logos are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'team-logos');

CREATE POLICY "Admins can upload team logos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'team-logos' AND 
  EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Admins can update team logos" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'team-logos' AND 
  EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Admins can delete team logos" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'team-logos' AND 
  EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);

-- Add trigger for teams updated_at
CREATE TRIGGER update_teams_updated_at
BEFORE UPDATE ON public.teams
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Update matches table to reference teams
ALTER TABLE public.matches 
ADD COLUMN home_team_id UUID REFERENCES public.teams(id),
ADD COLUMN away_team_id UUID REFERENCES public.teams(id);

-- Allow matches to be publicly readable (for the betting platform)
ALTER TABLE public.matches DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Matches are publicly readable" 
ON public.matches 
FOR SELECT 
USING (true);

-- Only admins can manage matches
CREATE POLICY "Admins can manage matches" 
ON public.matches 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.user_profiles 
  WHERE user_id = auth.uid() AND is_admin = true
));

-- Function to log admin actions
CREATE OR REPLACE FUNCTION public.log_admin_action(
  action_text TEXT,
  details_json JSONB DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.admin_logs (admin_user_id, action, details)
  VALUES (auth.uid(), action_text, details_json);
END;
$$;