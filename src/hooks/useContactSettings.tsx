import { useState, useEffect } from 'react';

interface ContactSettings {
  whatsapp_number: string;
}

// Clé pour le stockage local
const CONTACT_SETTINGS_STORAGE_KEY = 'admin_contact_settings';

// Valeur par défaut
const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  whatsapp_number: '+228 70 12 88 88'
};

export const useContactSettings = () => {
  const [contactSettings, setContactSettings] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContactSettings();
  }, []);

  // Fonction pour récupérer les paramètres depuis le localStorage
  const getStoredContactSettings = (): ContactSettings => {
    try {
      const stored = localStorage.getItem(CONTACT_SETTINGS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Extraire uniquement le numéro WhatsApp
        return {
          whatsapp_number: parsed.whatsapp_number || DEFAULT_CONTACT_SETTINGS.whatsapp_number
        };
      }
      return DEFAULT_CONTACT_SETTINGS;
    } catch (error) {
      console.error('Error reading contact settings from localStorage:', error);
      return DEFAULT_CONTACT_SETTINGS;
    }
  };

  const fetchContactSettings = async () => {
    try {
      // Simuler un délai de chargement
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const settings = getStoredContactSettings();
      setContactSettings(settings);
    } catch (error) {
      console.error('Error in fetchContactSettings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour mettre à jour les paramètres (optionnelle, peut être utilisée par d'autres composants)
  const updateContactSettings = (newSettings: ContactSettings) => {
    try {
      // Récupérer les paramètres existants (pour préserver d'autres champs si nécessaire)
      const existing = localStorage.getItem(CONTACT_SETTINGS_STORAGE_KEY);
      const currentSettings = existing ? JSON.parse(existing) : {};
      
      // Fusionner avec les nouveaux paramètres
      const updatedSettings = {
        ...currentSettings,
        whatsapp_number: newSettings.whatsapp_number
      };
      
      localStorage.setItem(CONTACT_SETTINGS_STORAGE_KEY, JSON.stringify(updatedSettings));
      setContactSettings({ whatsapp_number: newSettings.whatsapp_number });
      
      return true;
    } catch (error) {
      console.error('Error updating contact settings:', error);
      return false;
    }
  };

  return {
    contactSettings,
    loading,
    refetch: fetchContactSettings,
    updateSettings: updateContactSettings // Optionnel, si besoin
  };
};