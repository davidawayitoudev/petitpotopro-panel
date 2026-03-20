// components/admin/tournoiCoupons/EditTournoiCouponDialog.tsx
import React, { useState, useEffect } from 'react';
import { X, Save, User, DollarSign, Award, Loader } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TournoiCouponDisplay, TournoiCouponState } from '@/data/models/TournoiCoupon';
import { toast } from "sonner";

interface EditTournoiCouponDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData: TournoiCouponDisplay | null;
}

const EditTournoiCouponDialog = ({ isOpen, onClose, onSubmit, initialData }: EditTournoiCouponDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    gains: 0,
    totalOdds: 0,
    etat: TournoiCouponState.PENDING,
    isPaid: false
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        id: initialData.id,
        gains: initialData.gains,
        totalOdds: initialData.totalOdds,
        etat: initialData.etat,
        isPaid: initialData.isPaid
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'gains' || name === 'totalOdds' ? parseFloat(value) || 0 : value
    }));
  };

  const handleStateChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      etat: value as TournoiCouponState
    }));
  };

  const handlePaidChange = (checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      isPaid: checked
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Erreur soumission:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!initialData) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-primary" />
            Modifier le coupon tournoi
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          {/* Informations du coupon */}
          <div className="bg-muted/20 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span>Utilisateur: {initialData.userName}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <DollarSign className="w-4 h-4" />
              <span>Montant: {initialData.amountFormatted}</span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Gains */}
            <div className="space-y-2">
              <Label htmlFor="gains">Gains</Label>
              <Input
                id="gains"
                name="gains"
                type="number"
                step="0.01"
                value={formData.gains}
                onChange={handleChange}
                placeholder="Montant des gains"
              />
            </div>

            {/* Cote totale */}
            <div className="space-y-2">
              <Label htmlFor="totalOdds">Cote totale</Label>
              <Input
                id="totalOdds"
                name="totalOdds"
                type="number"
                step="0.01"
                value={formData.totalOdds}
                onChange={handleChange}
                placeholder="Cote totale"
              />
            </div>

            {/* Statut */}
            <div className="space-y-2">
              <Label>Statut</Label>
              <Select value={formData.etat} onValueChange={handleStateChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TournoiCouponState.PENDING}>En attente</SelectItem>
                  <SelectItem value={TournoiCouponState.WIN}>Gagné</SelectItem>
                  <SelectItem value={TournoiCouponState.LOOSE}>Perdu</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Payé */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isPaid"
                checked={formData.isPaid}
                onChange={(e) => handlePaidChange(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <Label htmlFor="isPaid" className="text-sm font-normal">
                Coupon payé
              </Label>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Modification...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Modifier
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditTournoiCouponDialog;