-- Create informations table for content management
CREATE TABLE public.informations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  image_url TEXT,
  content TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT content_length_check CHECK (length(content) <= 400)
);

-- Enable RLS
ALTER TABLE public.informations ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (information is public)
CREATE POLICY "Information is publicly readable" 
ON public.informations 
FOR SELECT 
USING (true);

-- Create user_profiles table for additional user data
CREATE TABLE public.user_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for user profile access
CREATE POLICY "Users can view their own profile" 
ON public.user_profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.user_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.user_profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_informations_updated_at
BEFORE UPDATE ON public.informations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample information content
INSERT INTO public.informations (title, content) VALUES
('Règles du Tournoi', 'Bienvenue au tournoi Zemoz ! Placez vos paris sur vos équipes favorites et tentez de gagner gros. Minimum de mise : 100 FCFA. Les gains sont calculés en fonction des cotes disponibles.'),
('Contact', 'Pour toute question ou assistance, contactez-nous via WhatsApp au +228 XX XX XX XX ou par Telegram @ZemozSupport. Notre équipe est disponible 24h/7j.'),
('Programme', 'Le tournoi se déroule tous les weekends avec des matchs de qualification le samedi et les finales le dimanche. Suivez le calendrier pour ne rien manquer !'),
('Communauté', 'Rejoignez notre communauté de plus de 1000 parieurs passionnés ! Partagez vos pronostics et conseils dans nos groupes officiels.');