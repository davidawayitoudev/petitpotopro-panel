-- Create storage bucket for information images
INSERT INTO storage.buckets (id, name, public) VALUES ('information-images', 'information-images', true);

-- Create policies for information images bucket
CREATE POLICY "Admins can upload information images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'information-images' AND is_current_user_admin());

CREATE POLICY "Information images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'information-images');

CREATE POLICY "Admins can update information images" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'information-images' AND is_current_user_admin());

CREATE POLICY "Admins can delete information images" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'information-images' AND is_current_user_admin());