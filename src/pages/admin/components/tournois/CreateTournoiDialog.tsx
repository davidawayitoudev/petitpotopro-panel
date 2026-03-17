// pages/admin/components/tournoi/CreateTournoiDialog.tsx
import { useState } from "react";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trophy, Upload, X } from "lucide-react";
import { toast } from "sonner";
import tournoiService from "@/api/services/tournoiService";

interface CreateTournoiDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CreateTournoiDialog = ({ isOpen, onClose, onSuccess }: CreateTournoiDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    editionName: "",
    edition: 1,
    annee: new Date().toISOString().split('T')[0],
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error("Le nom du tournoi est requis");
      return;
    }

    setLoading(true);
    try {
      await tournoiService.createTournoi({
        name: formData.name,
        editionName: formData.editionName || undefined,
        edition: formData.edition,
        annee: formData.annee ? new Date(formData.annee) : undefined,
        logo: logoFile || undefined,
      });
      
      toast.success("Tournoi créé avec succès");
      onSuccess();
      
      // Reset form
      setFormData({
        name: "",
        editionName: "",
        edition: 1,
        annee: new Date().toISOString().split('T')[0],
      });
      setLogoFile(null);
      setLogoPreview(null);
    } catch (error) {
      toast.error("Erreur lors de la création du tournoi");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Créer un nouveau tournoi
          </DialogTitle>
          <DialogDescription>
            Remplissez les informations pour créer un nouveau tournoi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Logo upload */}
          <div className="space-y-2">
            <Label>Logo du tournoi (optionnel)</Label>
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200">
                  <img src={logoPreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    onClick={removeLogo}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-20 h-20 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center">
                  <Upload className="w-6 h-6 text-gray-400" />
                </div>
              )}
              <div className="flex-1">
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="cursor-pointer"
                />
                <p className="text-xs text-gray-500 mt-1">
                  PNG, JPG ou GIF (max. 2MB)
                </p>
              </div>
            </div>
          </div>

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

          {/* Année */}
          <div className="space-y-2">
            <Label htmlFor="annee">Année</Label>
            <Input
              id="annee"
              name="annee"
              type="date"
              value={formData.annee}
              onChange={handleInputChange}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Création..." : "Créer le tournoi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTournoiDialog;