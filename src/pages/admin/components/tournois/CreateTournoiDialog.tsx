// pages/admin/components/tournoi/CreateTournoiDialog.tsx
import { useState } from "react";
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
import organizationService from "@/api/services/organizationService";

interface CreateTournoiDialogProps {
  // Compat legacy (isOpen) + nouvelle prop open
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** Si fourni, le tournoi sera rattaché à cette organisation */
  organizationId?: string;
}

export const CreateTournoiDialog = ({
  isOpen,
  open,
  onClose,
  onSuccess,
  organizationId,
}: CreateTournoiDialogProps) => {
  const isDialogOpen = open ?? isOpen ?? false;
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    editionName: "",
    edition: 1,
    annee: "",
    slug: "",
    ticketsEnabled: false,
    bettingEnabled: false,
  });
  const [logo, setLogo] = useState<File | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'edition' ? Number(value) : value }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || (!organizationId && !formData.editionName.trim())) {
      toast.error("Le nom du tournoi est requis");
      return;
    }

    setLoading(true);
    try {
      if (organizationId) {
        await organizationService.createTournoi(organizationId, {
          name: formData.name.trim(),
          editionName: formData.editionName.trim() || undefined,
          edition: formData.edition,
          slug: formData.slug.trim() || undefined,
          ticketsEnabled: formData.ticketsEnabled,
          bettingEnabled: formData.bettingEnabled,
          logo: logo ?? undefined,
        });
      } else {
        await tournoiService.createTournoi({
          name: formData.name.trim(),
          editionName: formData.editionName.trim(),
          edition: formData.edition,
          annee: formData.annee ? new Date(`${formData.annee}T00:00:00.000Z`).toISOString() : undefined,
          logo: logo ?? undefined,
        });
      }

      toast.success("Tournoi créé avec succès");
      onSuccess();

      // Réinitialisation
      setFormData({
        name: "",
        editionName: "",
        edition: 1,
        annee: "",
        slug: "",
        ticketsEnabled: false,
        bettingEnabled: false,
      });
      setLogo(null);
    } catch (error: any) {
      console.error("Erreur lors de la création:", error);
      const errorMessage = error.response?.data?.message
        ? (Array.isArray(error.response.data.message)
            ? error.response.data.message.join(', ')
            : error.response.data.message)
        : "Erreur lors de la création du tournoi";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Créer un nouveau tournoi
          </DialogTitle>
          <DialogDescription>
            Remplissez les informations pour créer un nouveau tournoi.
            {organizationId && (
              <span className="block mt-1 text-xs text-primary">
                Ce tournoi sera rattaché à votre organisation.
              </span>
            )}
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
              <Label htmlFor="editionName">
                Nom de l'édition {!organizationId && "*"}
              </Label>
              <Input
                id="editionName"
                name="editionName"
                value={formData.editionName}
                onChange={handleInputChange}
                placeholder="Ex: Edition Delta"
                required={!organizationId}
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
          {!organizationId && (
            <div className="space-y-2">
              <Label htmlFor="annee">Année du tournoi</Label>
              <Input
                id="annee"
                type="date"
                value={formData.annee}
                onChange={(event) => setFormData((previous) => ({ ...previous, annee: event.target.value }))}
              />
            </div>
          )}
          {organizationId && (
            <>
              <div className="space-y-2">
                <Label htmlFor="slug">Identifiant URL</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(event) => setFormData((previous) => ({ ...previous, slug: event.target.value }))}
                  placeholder="tournoi-2026"
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                />
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.ticketsEnabled}
                    onChange={(event) => setFormData((previous) => ({ ...previous, ticketsEnabled: event.target.checked }))}
                  />
                  Activer la billetterie
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={formData.bettingEnabled}
                    onChange={(event) => setFormData((previous) => ({ ...previous, bettingEnabled: event.target.checked }))}
                  />
                  Activer les paris
                </label>
              </div>
            </>
          )}
          <div className="space-y-2">
            <Label htmlFor="tournament-logo">Logo du tournoi</Label>
            <Input
              id="tournament-logo"
              type="file"
              accept="image/*"
              onChange={(event) => setLogo(event.target.files?.[0] ?? null)}
            />
            {logo && <p className="text-xs text-muted-foreground">{logo.name}</p>}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !formData.name.trim() || (!organizationId && !formData.editionName.trim())}
          >
            {loading ? "Création..." : "Créer le tournoi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Export default pour compat legacy
export default CreateTournoiDialog;