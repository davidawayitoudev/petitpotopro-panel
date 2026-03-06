import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useWallet } from '@/contexts/WalletContext';

interface BettingModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  betType: '1' | 'X' | '2';
  odds: number;
}

export function BettingModal({ isOpen, onClose, matchId, homeTeam, awayTeam, betType, odds }: BettingModalProps) {
  const [amount, setAmount] = useState('');
  const { balance, placeBet } = useWallet();

  const betTypeText = betType === '1' ? homeTeam : betType === 'X' ? 'Match nul' : awayTeam;
  const potentialWin = amount ? Math.round(parseFloat(amount) * odds) : 0;

  const handlePlaceBet = async () => {
    const betAmount = parseFloat(amount);
    if (isNaN(betAmount)) return;

    const success = await placeBet(matchId, homeTeam, awayTeam, betType, betAmount, odds);
    if (success) {
      setAmount('');
      onClose();
    }
  };

  const handleAmountChange = (value: string) => {
    // Only allow numbers
    if (value === '' || /^\d+$/.test(value)) {
      setAmount(value);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Placer un pari</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-secondary/50 p-4 rounded-lg">
            <h3 className="font-semibold text-secondary-foreground">{homeTeam} vs {awayTeam}</h3>
            <p className="text-sm text-muted-foreground">Votre choix: {betTypeText}</p>
            <p className="text-sm text-muted-foreground">Cote: {odds}</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Montant à parier (FCFA)</label>
            <Input
              type="text"
              placeholder="Minimum 100, Maximum 10 000"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="text-base"
            />
            <p className="text-xs text-muted-foreground">
              Votre solde: {balance.toLocaleString()} FCFA
            </p>
          </div>

          {amount && parseFloat(amount) >= 100 && (
            <div className="bg-primary/10 p-3 rounded-lg">
              <p className="text-sm text-foreground">
                Gain potentiel: <span className="font-bold text-primary">{potentialWin.toLocaleString()} FCFA</span>
              </p>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Annuler
            </Button>
            <Button 
              onClick={handlePlaceBet} 
              className="flex-1"
              disabled={!amount || parseFloat(amount) < 100 || parseFloat(amount) > 10000 || parseFloat(amount) > balance}
            >
              Parier
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


