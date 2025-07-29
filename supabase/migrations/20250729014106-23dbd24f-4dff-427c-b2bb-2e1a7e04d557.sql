-- Créer une table pour les paramètres de contact administrateur
CREATE TABLE public.admin_contact_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  whatsapp_number text NOT NULL DEFAULT '+228 98 92 61 92',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Activer RLS sur la table
ALTER TABLE public.admin_contact_settings ENABLE ROW LEVEL SECURITY;

-- Politique pour que les admins puissent tout faire
CREATE POLICY "Admins can manage contact settings" 
ON public.admin_contact_settings 
FOR ALL 
USING (is_current_user_admin());

-- Politique pour que tout le monde puisse lire les paramètres de contact
CREATE POLICY "Contact settings are publicly readable" 
ON public.admin_contact_settings 
FOR SELECT 
USING (true);

-- Insérer les paramètres par défaut
INSERT INTO public.admin_contact_settings (whatsapp_number) 
VALUES ('+228 98 92 61 92');

-- Trigger pour mettre à jour updated_at
CREATE TRIGGER update_admin_contact_settings_updated_at
  BEFORE UPDATE ON public.admin_contact_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();