// pages/admin/components/tournoi/DeleteTournoiModal.tsx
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
import tournoiService from "@/api/services/tournoiService";
import { TournoiDisplay } from "@/data/models/Tournoi";

interface DeleteTournoiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tournoi: TournoiDisplay | null;
}

const DeleteTournoiModal = ({ isOpen, onClose, onSuccess, tournoi }: DeleteTournoiModalProps) => {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!tournoi) return;
    
    setLoading(true);
    try {
      await tournoiService.deleteTournoi(tournoi.id);
      toast.success("Tournoi supprimé avec succès");
      onSuccess();
    } catch (error) {
      toast.error("Erreur lors de la suppression du tournoi");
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
              Êtes-vous sûr de vouloir supprimer le tournoi :
            </p>
            <p className="font-semibold text-foreground">
              {tournoi?.editionDisplay}
            </p>
            <p className="text-sm text-red-500 mt-4">
              Cette action est irréversible. Toutes les données associées à ce tournoi 
              (équipes, matchs, statistiques) seront également supprimées.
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

export default DeleteTournoiModal;