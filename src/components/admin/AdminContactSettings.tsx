import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Phone } from 'lucide-react';

interface ContactSettings {
  id: string;
  whatsapp_number: string;
  updated_at: string;
  updated_by?: string;
}

// Clé pour le stockage local
const CONTACT_SETTINGS_STORAGE_KEY = 'admin_contact_settings';

// Valeur par défaut
const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
  id: 'default',
  whatsapp_number: '+228 70 12 88 88',
  updated_at: new Date().toISOString()
};

export const AdminContactSettings: React.FC = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<ContactSettings | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchContactSettings();
  }, []);

  // Fonction pour récupérer les paramètres depuis le localStorage
  const getStoredSettings = (): ContactSettings => {
    try {
      const stored = localStorage.getItem(CONTACT_SETTINGS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
      // Si pas de données stockées, utiliser les valeurs par défaut
      localStorage.setItem(CONTACT_SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_CONTACT_SETTINGS));
      return DEFAULT_CONTACT_SETTINGS;
    } catch (error) {
      console.error('Error reading contact settings from localStorage:', error);
      return DEFAULT_CONTACT_SETTINGS;
    }
  };

  // Fonction pour sauvegarder les paramètres dans le localStorage
  const saveSettingsToStorage = (newSettings: ContactSettings) => {
    try {
      localStorage.setItem(CONTACT_SETTINGS_STORAGE_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error saving contact settings to localStorage:', error);
      throw error;
    }
  };

  const fetchContactSettings = async () => {
    try {
      // Simuler un délai de chargement
      await new Promise(resolve => setTimeout(resolve, 500));

      const storedSettings = getStoredSettings();
      setSettings(storedSettings);
      setWhatsappNumber(storedSettings.whatsapp_number);
    } catch (error) {
      console.error('Error in fetchContactSettings:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger les paramètres de contact"
      });
    } finally {
      setLoading(false);
    }
  };

  const saveContactSettings = async () => {
    if (!whatsappNumber.trim()) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Le numéro WhatsApp est obligatoire"
      });
      return;
    }

    if (!validatePhoneNumber(whatsappNumber)) {
      toast({
        variant: "destructive",
        title: "Format invalide",
        description: "Le numéro WhatsApp doit être au format +228 XX XX XX XX"
      });
      return;
    }

    setSaving(true);
    try {
      // Simuler un délai de sauvegarde
      await new Promise(resolve => setTimeout(resolve, 800));

      const updateData: ContactSettings = {
        id: settings?.id || `contact_${Date.now()}`,
        whatsapp_number: whatsappNumber.trim(),
        updated_at: new Date().toISOString(),
        updated_by: 'admin' // Dans une vraie app, ce serait l'ID de l'utilisateur connecté
      };

      // Sauvegarder dans le localStorage
      saveSettingsToStorage(updateData);
      
      setSettings(updateData);

      toast({
        title: "Paramètres sauvegardés",
        description: "Les paramètres de contact ont été mis à jour avec succès"
      });

    } catch (error) {
      console.error('Error in saveContactSettings:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Une erreur inattendue s'est produite lors de la sauvegarde"
      });
    } finally {
      setSaving(false);
    }
  };

  const validatePhoneNumber = (phone: string): boolean => {
    // Validation pour un numéro de téléphone togolais
    // Format accepté: +228 XX XX XX XX ou +228XXXXXXXX
    const cleaned = phone.replace(/\s/g, '');
    const phoneRegex = /^\+228[0-9]{8}$/;
    return phoneRegex.test(cleaned);
  };

  const formatPhoneNumber = (value: string): string => {
    // Formatage automatique du numéro de téléphone
    const cleaned = value.replace(/\s/g, '');
    if (cleaned.startsWith('+228')) {
      const digits = cleaned.slice(4);
      if (digits.length <= 2) return `+228 ${digits}`;
      if (digits.length <= 4) return `+228 ${digits.slice(0, 2)} ${digits.slice(2)}`;
      if (digits.length <= 6) return `+228 ${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
      return `+228 ${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)}`;
    }
    return value;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Permettre seulement les chiffres, le + et les espaces
    const cleaned = value.replace(/[^\d+\s]/g, '');
    setWhatsappNumber(formatPhoneNumber(cleaned));
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            Paramètres de Contact
          </CardTitle>
          <CardDescription>
            Configuration du numéro WhatsApp pour les recharges et retraits
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Phone className="w-5 h-5" />
          Paramètres de Contact
        </CardTitle>
        <CardDescription>
          Gérez le numéro WhatsApp affiché aux utilisateurs pour les recharges et retraits
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="whatsapp-number">Numéro WhatsApp</Label>
          <Input
            id="whatsapp-number"
            type="tel"
            value={whatsappNumber}
            onChange={handlePhoneChange}
            placeholder="+228 70 12 88 88"
            className={!validatePhoneNumber(whatsappNumber) && whatsappNumber ? 'border-destructive' : ''}
          />
          {!validatePhoneNumber(whatsappNumber) && whatsappNumber && (
            <p className="text-sm text-destructive">
              Format attendu: +228 XX XX XX XX (ex: +228 70 12 88 88)
            </p>
          )}
        </div>

        <div className="bg-muted/50 p-3 rounded-lg border border-muted">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Note importante:</strong> Ce numéro sera affiché dans toute l'application 
            pour les demandes de recharge et de retrait. Assurez-vous qu'il soit 
            actif et accessible via WhatsApp 24h/24.
          </p>
        </div>

        <Button 
          onClick={saveContactSettings}
          disabled={saving || !whatsappNumber.trim() || !validatePhoneNumber(whatsappNumber)}
          className="w-full"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Sauvegarde en cours...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Sauvegarder les paramètres
            </>
          )}
        </Button>

        {settings && (
          <div className="text-center space-y-1">
            <p className="text-xs text-muted-foreground">
              Dernière mise à jour: {new Date(settings.updated_at).toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
            {settings.updated_by && (
              <p className="text-xs text-muted-foreground">
                Modifié par: {settings.updated_by === 'admin' ? 'Administrateur' : settings.updated_by}
              </p>
            )}
          </div>
        )}

        {/* Aperçu de l'affichage */}
        <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
          <h4 className="text-sm font-medium mb-2">Aperçu pour les utilisateurs:</h4>
          <div className="flex items-center justify-between bg-background p-3 rounded border">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-primary" />
              <span className="text-sm">Contact WhatsApp</span>
            </div>
            <span className="text-sm font-mono bg-muted px-2 py-1 rounded">
              {whatsappNumber || DEFAULT_CONTACT_SETTINGS.whatsapp_number}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};