import { useRef, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreateTournamentPlayerInput } from "@/data/models/Player";

interface AddTeamPlayerModalProps {
  isOpen: boolean;
  teamName: string;
  onClose: () => void;
  onSubmit: (player: CreateTournamentPlayerInput, image?: File) => Promise<void>;
}

const AddTeamPlayerModal = ({ isOpen, teamName, onClose, onSubmit }: AddTeamPlayerModalProps) => {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [numeroMaillot, setNumeroMaillot] = useState("");
  const [poste, setPoste] = useState("");
  const [image, setImage] = useState<File | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setName("");
    setAge("");
    setPhone("");
    setNumeroMaillot("");
    setPoste("");
    setImage(undefined);
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(
        {
          name: name.trim(),
          ...(age.trim() ? { age: Number(age) } : {}),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(numeroMaillot.trim() ? { numeroMaillot: Number(numeroMaillot) } : {}),
          ...(poste.trim() ? { poste: poste.trim() } : {}),
        },
        image,
      );
      resetForm();
    } catch (error) {
      console.error("Erreur lors de l'ajout du joueur:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !submitting) {
          resetForm();
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Ajouter un joueur
          </DialogTitle>
          <DialogDescription>
            Ajouté à l’effectif de {teamName}. Vous pouvez en ajouter un autre après l’enregistrement.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="team-player-name">Nom complet *</Label>
            <Input
              id="team-player-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Kofi Mensah"
              autoComplete="name"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="team-player-age">Âge</Label>
              <Input
                id="team-player-age"
                type="number"
                min="0"
                step="1"
                value={age}
                onChange={(event) => setAge(event.target.value)}
                placeholder="22"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="team-player-phone">Téléphone</Label>
              <Input
                id="team-player-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+22891234567"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="team-player-number">Numéro de maillot</Label>
              <Input
                id="team-player-number"
                type="number"
                min="0"
                step="1"
                value={numeroMaillot}
                onChange={(event) => setNumeroMaillot(event.target.value)}
                placeholder="10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="team-player-position">Poste</Label>
              <Input
                id="team-player-position"
                value={poste}
                onChange={(event) => setPoste(event.target.value)}
                placeholder="ATTAQUANT"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team-player-image">Image du joueur</Label>
            <Input
              ref={imageInputRef}
              id="team-player-image"
              type="file"
              accept="image/*"
              onChange={(event) => setImage(event.target.files?.[0])}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Terminer
            </Button>
            <Button type="submit" disabled={submitting || !name.trim()}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Ajouter
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddTeamPlayerModal;
