
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useWallet } from '@/contexts/WalletContext';
import { Wallet, Plus, Smartphone } from 'lucide-react';

export function WalletDisplay() {
  const { balance, addToWallet } = useWallet();
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const handleTestTopUp = async () => {
    // Simulate SMS top-up for testing
    await addToWallet(1000);
    setShowTopUpModal(false);
  };

  return (
    <>
      {/* Wallet Balance Display for Header */}
      <div className="flex items-center gap-3 sm:flex-row flex-col sm:space-y-0 space-y-2 w-full">
        <div className="bg-primary-hover/30 px-3 py-2 rounded-lg flex items-center gap-2 justify-center sm:justify-start w-full sm:w-auto">
          <Wallet className="h-4 w-4 text-primary-foreground" />
          <span className="text-sm font-semibold text-primary-foreground whitespace-nowrap">{balance.toLocaleString()} FCFA</span>
        </div>
        
        <Button 
          onClick={() => setShowTopUpModal(true)}
          variant="secondary"
          size="sm"
          className="bg-accent hover:bg-accent/90 text-accent-foreground w-full sm:w-auto min-w-[120px]"
        >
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
              <Smartphone className="h-8 w-8 mx-auto mb-2 text-primary" />
              <h3 className="font-semibold text-secondary-foreground mb-2">Rechargement par SMS</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Envoyez un SMS au numéro suivant avec le montant souhaité:
              </p>
              <div className="bg-background p-3 rounded border">
                <p className="font-mono text-lg font-bold text-primary">+228 90 12 34 56</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Format: RECHARGE [MONTANT]
                </p>
                <p className="text-xs text-muted-foreground">
                  Exemple: RECHARGE 5000
                </p>
              </div>
            </div>

            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-3">
                Votre compte sera crédité automatiquement par l'administrateur
              </p>
              <Button onClick={handleTestTopUp} variant="outline" size="sm">
                Test: Ajouter 1000 FCFA
              </Button>
            </div>

            <Button onClick={() => setShowTopUpModal(false)} className="w-full">
              Fermer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
