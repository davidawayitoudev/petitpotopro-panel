-- Update the notifications table to allow server-side insertions
CREATE POLICY "Allow system to insert notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (true);

-- Create a function to handle notification creation for server-side use
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id uuid,
  p_type text,
  p_message text,
  p_match_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  notification_id uuid;
BEGIN
  INSERT INTO public.notifications (user_id, type, message, match_id)
  VALUES (p_user_id, p_type, p_message, p_match_id)
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.create_notification TO authenticated, anon;