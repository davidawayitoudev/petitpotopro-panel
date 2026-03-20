// pages/admin/components/tournois/DeleteTournoiBetModal.tsx
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import tournoiBetService from "@/api/services/tournoiBetService";
import { TournoiBetDisplay } from "@/data/models/TournoiBet";

interface DeleteTournoiBetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  bet: TournoiBetDisplay | null;
}

const DeleteTournoiBetModal = ({ isOpen, onClose, onSuccess, bet }: DeleteTournoiBetModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!bet) return;
    
    setLoading(true);
    try {
      await tournoiBetService.deleteTournoiBet(bet.id);
      toast.success("Pari supprimé avec succès");
      onSuccess();
    } catch (error) {
      toast.error("Erreur lors de la suppression du pari");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-red-500">
            <AlertTriangle className="w-5 h-5" />
            Confirmer la suppression
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-2">
            <p>
              Êtes-vous sûr de vouloir supprimer ce pari ?
            </p>
            {bet && (
              <div className="bg-gray-50 p-3 rounded-lg space-y-1">
                <p className="font-semibold text-foreground">
                  {bet.categoryIcon} {bet.categoryLabel}
                </p>
                <p className="text-sm text-gray-600">
                  Tournoi: {bet.competitionDisplay}
                </p>
                <p className="text-sm text-gray-600">
                  {bet.oddsCount} cote{bet.oddsCount > 1 ? 's' : ''} disponibles
                </p>
              </div>
            )}
            <p className="text-sm text-red-500 mt-4">
              Cette action est irréversible. Les paris des utilisateurs liés à ce bet seront affectés.
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Annuler</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={loading}
            className="bg-red-500 hover:bg-red-600 text-white"
          >
            {loading ? "Suppression..." : "Supprimer définitivement"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteTournoiBetModal;