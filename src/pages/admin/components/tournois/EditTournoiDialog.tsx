// pages/admin/components/tournoi/EditTournoiDialog.tsx
import { useState, useEffect } from "react";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trophy } from "lucide-react";
import { toast } from "sonner";
import tournoiService from "@/api/services/tournoiService";
import { TournoiDisplay } from "@/data/models/Tournoi";

interface EditTournoiDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tournoi: TournoiDisplay | null;
}

const EditTournoiDialog = ({ isOpen, onClose, onSuccess, tournoi }: EditTournoiDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    editionName: "",
    edition: 1,
  });

  useEffect(() => {
    if (tournoi) {
      setFormData({
        name: tournoi.name || "",
        editionName: tournoi.editionName || "",
        edition: tournoi.edition || 1,
      });
    }
  }, [tournoi]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    if (!tournoi) return;
    
    if (!formData.name.trim()) {
      toast.error("Le nom du tournoi est requis");
      return;
    }

    setLoading(true);
    try {
      // Construire l'objet update sans l'année
      const updateData: any = {};

      if (tournoi.id) {
        updateData.id = tournoi.id;
      }
      
      if (formData.name.trim() !== tournoi.name) {
        updateData.name = formData.name.trim();
      }
      
      if (formData.editionName.trim() !== (tournoi.editionName || "")) {
        updateData.editionName = formData.editionName.trim() || undefined;
      }
      
      if (formData.edition !== (tournoi.edition || 1)) {
        updateData.edition = formData.edition;
      }

      // Si aucun changement, ne pas faire l'appel
      if (Object.keys(updateData).length === 0) {
        toast.info("Aucune modification détectée");
        onClose();
        return;
      }

      console.log('Sending update:', updateData); // Debug
      
      await tournoiService.updateTournoi(updateData);
      
      toast.success("Tournoi modifié avec succès");
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error("Erreur lors de la modification:", error);
      const errorMessage = error.response?.data?.message 
        ? (Array.isArray(error.response.data.message) 
            ? error.response.data.message.join(', ') 
            : error.response.data.message)
        : "Erreur lors de la modification du tournoi";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!tournoi) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Modifier le tournoi
          </DialogTitle>
          <DialogDescription>
            Modifiez les informations du tournoi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Nom du tournoi */}
          <div className="space-y-2">
            <Label htmlFor="name">Nom du tournoi *</Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Ex: ZEMOZ Cup"
              required
            />
          </div>

          {/* Édition */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="editionName">Nom de l'édition</Label>
              <Input
                id="editionName"
                name="editionName"
                value={formData.editionName}
                onChange={handleInputChange}
                placeholder="Ex: Edition Delta"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edition">Numéro d'édition</Label>
              <Input
                id="edition"
                name="edition"
                type="number"
                min="1"
                value={formData.edition}
                onChange={handleInputChange}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Modification..." : "Modifier"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditTournoiDialog;