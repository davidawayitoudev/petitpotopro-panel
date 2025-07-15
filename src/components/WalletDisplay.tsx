import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useWallet } from '@/contexts/WalletContext';
import { Wallet, Plus, Smartphone } from 'lucide-react';

export function WalletDisplay() {
  const { balance, addToWallet } = useWallet();
  const [showTopUpModal, setShowTopUpModal] = useState(false);

  const handleTestTopUp = () => {
    // Simulate SMS top-up for testing
    addToWallet(1000);
    setShowTopUpModal(false);
  };

  return (
    <>
      <Card className="bg-gradient-to-r from-primary/20 to-secondary/20 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Mon solde</p>
                <p className="text-xl font-bold text-foreground">{balance.toLocaleString()} FCFA</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowTopUpModal(true)}
              className="gap-1"
            >
              <Plus className="h-4 w-4" />
              Recharger
            </Button>
          </div>
        </CardContent>
      </Card>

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