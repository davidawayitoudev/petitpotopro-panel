import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Phone } from 'lucide-react';

interface ContactSettings {
  id: string;
  whatsapp_number: string;
  updated_at: string;
}

export const AdminContactSettings: React.FC = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<ContactSettings | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchContactSettings();
  }, []);

  const fetchContactSettings = async () => {
    try {
      const result = await api.get('/admin-contact-settings');
      
      if (result.status === 200 && result.data) {
        const data = Array.isArray(result.data) ? result.data[0] : result.data;
        if (data) {
          setSettings(data);
          setWhatsappNumber(data.whatsapp_number);
        }
      }
    } catch (error) {
      console.error('Error in fetchContactSettings:', error);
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

    setSaving(true);
    try {
      const updateData = {
        whatsapp_number: whatsappNumber.trim(),
        id: settings?.id
      };

      let result;
      if (settings) {
        // Update existing record
        result = await api.patch('/admin-contact-settings', updateData);
      } else {
        // Create new record
        result = await api.post('/admin-contact-settings', { whatsapp_number: whatsappNumber.trim() });
      }

      if (result.status < 200 || result.status >= 300) {
        console.error('Error saving contact settings:', result);
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de sauvegarder les paramètres"
        });
        return;
      }

      toast({
        title: "Paramètres sauvegardés",
        description: "Les paramètres de contact ont été mis à jour avec succès"
      });

      // Reload settings
      await fetchContactSettings();
    } catch (error) {
      console.error('Error in saveContactSettings:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Une erreur inattendue s'est produite"
      });
    } finally {
      setSaving(false);
    }
  };

  const validatePhoneNumber = (phone: string) => {
    // Validation basique pour un numéro de téléphone togolais
    const phoneRegex = /^\+228\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}$/;
    return phoneRegex.test(phone.replace(/\s/g, ' '));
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
            <Loader2 className="w-6 h-6 animate-spin" />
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
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="+228 70 12 88 88"
            className={!validatePhoneNumber(whatsappNumber) && whatsappNumber ? 'border-destructive' : ''}
          />
          {!validatePhoneNumber(whatsappNumber) && whatsappNumber && (
            <p className="text-sm text-destructive">
              Format attendu: +228 XX XX XX XX
            </p>
          )}
        </div>

        <div className="bg-muted p-3 rounded-lg">
          <p className="text-sm text-muted-foreground">
            <strong>Note:</strong> Ce numéro sera affiché dans toute l'application 
            pour les demandes de recharge et de retrait. Assurez-vous qu'il soit 
            actif et accessible via WhatsApp.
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
          <p className="text-xs text-muted-foreground text-center">
            Dernière mise à jour: {new Date(settings.updated_at).toLocaleString('fr-FR')}
          </p>
        )}
      </CardContent>
    </Card>
  );
};