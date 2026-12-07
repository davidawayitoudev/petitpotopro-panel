import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { TeamDisplay } from "@/data/models/Team";

interface EditTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
  team: TeamDisplay | null;
}

const EditTeamModal = ({ isOpen, onClose, onSubmit, team }: EditTeamModalProps) => {
  const [name, setName] = useState("");
  const [coach, setCoach] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (team) {
      setName(team.name);
      setCoach(team.coach || "");
    }
  }, [team]);

  if (!isOpen || !team) return null;

  const resetForm = () => {
    setName(team.name);
    setCoach(team.coach || "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', name);
      formDataToSend.append('coach', coach);
      await onSubmit(formDataToSend);
      resetForm();
      onClose();
    } catch (error) {
      console.error('Erreur lors de la modification:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-[#1E293B]">Modifier l'équipe</h2>
          <button onClick={handleClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Nom de l'équipe */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom de l'équipe *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[hsl(var(--primary))]"
              placeholder="Ex: ESPERANCE FC"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Entraîneur</label>
            <input
              type="text"
              value={coach}
              onChange={(e) => setCoach(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[hsl(var(--primary))]"
              placeholder="Ex: Jean Dupont"
            />
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Modification...' : 'Modifier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTeamModal;