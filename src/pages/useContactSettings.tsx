import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

interface ContactSettings {
  id: string;
  whatsapp_number: string;
  updated_at: string;
}

export const useContactSettings = () => {
  const [contactSettings, setContactSettings] = useState<ContactSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const response = await api.get('/admin-contact-settings');
        const settings = Array.isArray(response.data) ? response.data[0] : response.data;
        setContactSettings(settings);
      } catch (err: any) {
        console.error('Error fetching contact settings:', err);
        setError('Failed to load contact settings');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  return { contactSettings, loading, error };
};