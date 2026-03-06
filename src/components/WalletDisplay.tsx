import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useWallet } from '@/contexts/WalletContext';
import { useContactSettings } from '@/hooks/useContactSettings';
import { useToast } from '@/hooks/use-toast';
import { Wallet, Plus, MessageCircle, Copy } from 'lucide-react';
import { Wallet, Plus } from 'lucide-react';
import { ContactAdminDialog } from './ContactAdminDialog';

export function WalletDisplay() {
  const {
    balance,
    addToWallet
  } = useWallet();
  const { contactSettings } = useContactSettings();
  const { toast } = useToast();
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  
  const copyWhatsAppNumber = () => {
    const number = contactSettings.whatsapp_number.replace(/\s/g, '');
    navigator.clipboard.writeText(number);
    toast({
      title: "Numéro copié",
      description: "Le numéro WhatsApp a été copié dans le presse-papiers"
    });
  };

  const openWhatsApp = () => {
    const number = contactSettings.whatsapp_number.replace(/\s/g, '').replace('+', '');
    const message = encodeURIComponent('Bonjour, je souhaite effectuer une recharge sur mon compte Zemoz.');
    const whatsappUrl = `https://wa.me/${number}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  };
  return <>
      {/* Wallet Balance Display for Header */}
      <div className="flex items-center gap-3 sm:flex-row flex-col sm:space-y-0 space-y-2 w-full">
        <div className="bg-primary-hover/30 px-3 py-2 rounded-lg flex items-center gap-2 justify-center sm:justify-start w-full sm:w-auto">
          <Wallet className="h-4 w-4 text-primary-foreground" />
          <span className="text-sm font-semibold text-primary-foreground whitespace-nowrap">{balance.toLocaleString()} FCFA</span>
        </div>
        
        <Button onClick={() => setShowTopUpModal(true)} variant="secondary" size="sm" className="bg-accent hover:bg-accent/90 text-accent-foreground w-full sm:w-auto min-w-[120px]">
          <Plus className="h-4 w-4 mr-1" />
          Recharger
        </Button>
      </div>

      <Dialog open={showTopUpModal} onOpenChange={setShowTopUpModal}>
        <DialogContent className="bg-background border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Recharger votre portefeuille</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-secondary/50 p-4 rounded-lg text-center">
              <MessageCircle className="h-8 w-8 mx-auto mb-2 text-primary" />
              <h3 className="font-semibold text-secondary-foreground mb-2">Rechargement via WhatsApp</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Contactez l'administrateur via WhatsApp pour effectuer une recharge:
              </p>
              <div className="bg-background p-3 rounded border">
                <p className="font-mono text-lg font-bold text-primary">{contactSettings.whatsapp_number}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Cliquez pour ouvrir WhatsApp ou copiez le numéro
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Button onClick={openWhatsApp} className="w-full">
                <MessageCircle className="h-4 w-4 mr-2" />
                Ouvrir WhatsApp
              </Button>
              <Button onClick={copyWhatsAppNumber} variant="outline" className="w-full">
                <Copy className="h-4 w-4 mr-2" />
                Copier le numéro
              </Button>
            </div>

            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-3">
                Votre compte sera crédité par l'administrateur après vérification
              </p>
            </div>

            <Button onClick={() => setShowTopUpModal(false)} variant="ghost" className="w-full">
              Fermer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <ContactAdminDialog 
        isOpen={showTopUpModal} 
        onOpenChange={setShowTopUpModal}
        title="Recharger votre portefeuille"
        message="Contactez l'administrateur via WhatsApp pour effectuer une recharge :"
        whatsappMessage="Bonjour, je souhaite effectuer une recharge sur mon compte Zemoz."
      />
    </>;
}