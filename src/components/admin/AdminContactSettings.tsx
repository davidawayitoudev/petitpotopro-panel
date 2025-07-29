import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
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
      const { data, error } = await supabase
        .from('admin_contact_settings')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching contact settings:', error);
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Impossible de charger les paramètres de contact"
        });
        return;
      }

      if (data) {
        setSettings(data);
        setWhatsappNumber(data.whatsapp_number);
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
        updated_by: (await supabase.auth.getUser()).data.user?.id
      };

      let error;
      if (settings) {
        // Mettre à jour l'enregistrement existant
        const result = await supabase
          .from('admin_contact_settings')
          .update(updateData)
          .eq('id', settings.id);
        error = result.error;
      } else {
        // Créer un nouvel enregistrement
        const result = await supabase
          .from('admin_contact_settings')
          .insert([updateData]);
        error = result.error;
      }

      if (error) {
        console.error('Error saving contact settings:', error);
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

      // Recharger les paramètres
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
            placeholder="+228 98 92 61 92"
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