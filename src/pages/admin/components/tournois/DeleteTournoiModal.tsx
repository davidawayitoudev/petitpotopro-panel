// pages/admin/components/tournoi/DeleteTournoiModal.tsx
import { useState } from "react";
import { toast } from "sonner";
import tournoiService from "@/api/services/tournoiService";
import { TournoiDisplay } from "@/data/models/Tournoi";
import { ConfirmDeleteByNameDialog } from "@/components/admin/ConfirmDeleteByNameDialog";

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

  const expectedName = tournoi?.name ?? tournoi?.editionDisplay ?? '';
  return (
    <ConfirmDeleteByNameDialog
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      expectedName={expectedName}
      title="Supprimer le tournoi ?"
      message="Toutes les données associées à ce tournoi seront supprimées définitivement."
      loading={loading}
      onConfirm={handleDelete}
    />
  );
};

export default DeleteTournoiModal;