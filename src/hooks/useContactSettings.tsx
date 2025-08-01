import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ContactSettings {
  whatsapp_number: string;
}

export const useContactSettings = () => {
  const [contactSettings, setContactSettings] = useState<ContactSettings>({
    whatsapp_number: '+228 70 12 88 88'
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContactSettings();
  }, []);

  const fetchContactSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('admin_contact_settings')
        .select('whatsapp_number')
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching contact settings:', error);
        return;
      }

      if (data) {
        setContactSettings({ whatsapp_number: data.whatsapp_number });
      }
    } catch (error) {
      console.error('Error in fetchContactSettings:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    contactSettings,
    loading,
    refetch: fetchContactSettings
  };
};