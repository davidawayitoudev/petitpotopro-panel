// components/admin/tournoiCoupons/CreateTournoiCouponDialog.tsx
import React, { useState, useEffect } from 'react';
import { X, Save, Plus, Trash2, Loader, Award } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

// Services
import userServices from "@/api/services/userServices";
import betService from "@/api/services/betService";

// Types
import { UserDisplay } from '@/data/models/User';
import { BetDisplay, getBetOptions } from '@/data/models/Bet';

interface CreateTournoiCouponDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
}

interface BetSelection {
  betId: string;
  selectedOption: string;
  odds: number;
  betDetails?: BetDisplay; // Pour l'affichage
}

const CreateTournoiCouponDialog = ({ isOpen, onClose, onSubmit }: CreateTournoiCouponDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingBets, setLoadingBets] = useState(true);
  const [users, setUsers] = useState<UserDisplay[]>([]);
  const [bets, setBets] = useState<BetDisplay[]>([]);
  
  const [formData, setFormData] = useState({
    userId: '',
    amount: 1000,
    selections: [] as BetSelection[]
  });

  const [selectedBetId, setSelectedBetId] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedOdds, setSelectedOdds] = useState(0);

  // Charger les utilisateurs et les bets au chargement du composant
  useEffect(() => {
    const loadData = async () => {
      try {
        const [usersData, betsData] = await Promise.all([
          userServices.getAllUsers(),
          betService.getAllBets()
        ]);
        setUsers(usersData);
        setBets(betsData);
      } catch (error) {
        console.error('Erreur chargement données:', error);
        toast.error('Erreur lors du chargement des données');
      } finally {
        setLoadingUsers(false);
        setLoadingBets(false);
      }
    };
    
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  // Réinitialiser le formulaire à l'ouverture
  useEffect(() => {
    if (isOpen) {
      setFormData({
        userId: '',
        amount: 1000,
        selections: []
      });
      setSelectedBetId('');
      setSelectedOption('');
      setSelectedOdds(0);
    }
  }, [isOpen]);

  const handleAddSelection = () => {
    if (!selectedBetId || !selectedOption || selectedOdds <= 0) {
      toast.error('Veuillez sélectionner un bet et une option valide');
      return;
    }

    // Vérifier que le bet n'est pas déjà sélectionné
    if (formData.selections.some(s => s.betId === selectedBetId)) {
      toast.error('Ce bet est déjà sélectionné');
      return;
    }

    const selectedBet = bets.find(b => b.id === selectedBetId);

    setFormData(prev => ({
      ...prev,
      selections: [
        ...prev.selections,
        {
          betId: selectedBetId,
          selectedOption,
          odds: selectedOdds,
          betDetails: selectedBet
        }
      ]
    }));

    // Réinitialiser la sélection
    setSelectedBetId('');
    setSelectedOption('');
    setSelectedOdds(0);
  };

  const handleRemoveSelection = (betId: string) => {
    setFormData(prev => ({
      ...prev,
      selections: prev.selections.filter(s => s.betId !== betId)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.userId) {
      toast.error('Veuillez sélectionner un utilisateur');
      return;
    }

    if (formData.selections.length < 2) {
      toast.error('Un coupon doit contenir au moins 2 paris');
      return;
    }

    if (formData.amount <= 0) {
      toast.error('Le montant doit être supérieur à 0');
      return;
    }

    setLoading(true);
    try {
      const couponData = {
        user: formData.userId,
        amount: formData.amount,
        tournoiCouponBets: formData.selections.map(s => ({
          bet: s.betId,
          selectedOptions: {
            [s.selectedOption]: s.odds
          }
        }))
      };
      
      await onSubmit(couponData);
    } catch (error) {
      console.error('Erreur création:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalOdds = () => {
    return formData.selections.reduce((acc, s) => acc * s.odds, 1).toFixed(2);
  };

  const calculatePotentialGains = () => {
    return (formData.amount * parseFloat(calculateTotalOdds())).toFixed(0);
  };

  const getBetOptionsForSelect = (betId: string) => {
    const bet = bets.find(b => b.id === betId);
    if (!bet) return [];
    return getBetOptions(bet);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-primary" />
            Créer un coupon tournoi
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          {/* Sélection utilisateur */}
          <div className="space-y-2">
            <Label>Utilisateur <span className="text-red-500">*</span></Label>
            <Select 
              value={formData.userId} 
              onValueChange={(value) => setFormData(prev => ({ ...prev, userId: value }))}
              disabled={loadingUsers}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un utilisateur" />
              </SelectTrigger>
              <SelectContent>
                {users.map(user => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.nomComplet} - {user.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {loadingUsers && <p className="text-xs text-muted-foreground">Chargement des utilisateurs...</p>}
          </div>

          {/* Sélection des paris */}
          <div className="space-y-4">
            <Label>Paris sélectionnés <span className="text-red-500">*</span></Label>
            
            {/* Liste des paris déjà sélectionnés */}
            {formData.selections.length > 0 && (
              <div className="space-y-2 mb-4">
                {formData.selections.map((sel, idx) => (
                  <div key={sel.betId} className="flex items-center justify-between bg-muted/20 p-2 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {idx + 1}. {sel.betDetails?.matchName || 'Match inconnu'} - {sel.betDetails?.categoryLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Option: {sel.selectedOption} (Cote: {sel.odds})
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemoveSelection(sel.betId)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Ajout d'un nouveau pari */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Select 
                value={selectedBetId} 
                onValueChange={(value) => {
                  setSelectedBetId(value);
                  setSelectedOption('');
                  setSelectedOdds(0);
                }}
                disabled={loadingBets}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un bet" />
                </SelectTrigger>
                <SelectContent>
                  {bets
                    .filter(bet => bet.isActive)
                    .map(bet => (
                      <SelectItem key={bet.id} value={bet.id}>
                        {bet.matchName || 'Match'} - {bet.categoryLabel}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

              <Select 
                value={selectedOption} 
                onValueChange={(value) => {
                  setSelectedOption(value);
                  const bet = bets.find(b => b.id === selectedBetId);
                  if (bet) {
                    setSelectedOdds(bet.odds[value] || 0);
                  }
                }}
                disabled={!selectedBetId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir une option" />
                </SelectTrigger>
                <SelectContent>
                  {selectedBetId && getBetOptionsForSelect(selectedBetId).map(opt => (
                    <SelectItem key={opt.key} value={opt.key}>
                      {opt.label} ({opt.value})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex gap-2">
                <Input
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="Cote"
                  value={selectedOdds || ''}
                  onChange={(e) => setSelectedOdds(parseFloat(e.target.value) || 0)}
                  disabled={!selectedOption}
                  className="flex-1"
                />
                <Button 
                  type="button" 
                  onClick={handleAddSelection}
                  disabled={!selectedOption || selectedOdds <= 0}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {loadingBets && <p className="text-xs text-muted-foreground">Chargement des bets...</p>}
          </div>

          {/* Montant */}
          <div className="space-y-2">
            <Label htmlFor="amount">Montant de la mise (FCFA) <span className="text-red-500">*</span></Label>
            <Input
              id="amount"
              type="number"
              min="100"
              step="100"
              value={formData.amount}
              onChange={(e) => setFormData(prev => ({ ...prev, amount: parseInt(e.target.value) || 0 }))}
              placeholder="Ex: 1000"
            />
          </div>

          {/* Résumé */}
          {formData.selections.length > 0 && formData.amount > 0 && (
            <div className="bg-primary/5 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Nombre de paris:</span>
                <span className="font-semibold">{formData.selections.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Cote totale:</span>
                <span className="font-semibold text-primary">{calculateTotalOdds()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Gains potentiels:</span>
                <span className="font-semibold text-green-600">{calculatePotentialGains()} FCFA</span>
              </div>
            </div>
          )}

          {/* Boutons d'action */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Créer le coupon
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTournoiCouponDialog;