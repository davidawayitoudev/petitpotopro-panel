// components/admin/tournoiCoupons/DeleteTournoiCouponModal.tsx
import React, { useState } from 'react';
import { AlertTriangle, Loader } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface DeleteTournoiCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  couponInfo: string;
}

const DeleteTournoiCouponModal = ({ isOpen, onClose, onConfirm, couponInfo }: DeleteTournoiCouponModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="w-5 h-5" />
            Confirmer la suppression
          </DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <p className="text-foreground">
            Êtes-vous sûr de vouloir supprimer le coupon de tournoi{' '}
            <span className="font-semibold">{couponInfo}</span> ?
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Cette action est irréversible.
          </p>
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={loading}>
            {loading ? (
              <>
                <Loader className="w-4 h-4 mr-2 animate-spin" />
                Suppression...
              </>
            ) : (
              'Supprimer'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteTournoiCouponModal;