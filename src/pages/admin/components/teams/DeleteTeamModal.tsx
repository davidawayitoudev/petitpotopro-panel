import { useState } from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";
import { TeamDisplay } from "@/data/models/Team";

interface DeleteTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  team: TeamDisplay | null;
}

const DeleteTeamModal = ({ isOpen, onClose, onConfirm, team }: DeleteTeamModalProps) => {
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !team) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    } finally {
      setSubmitting(false);
    }
  };
  const logoUrl = team.logo || team.logoUrl;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-[#1E293B]">Confirmer la suppression</h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={submitting}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <h3 className="font-medium text-[#1E293B] mb-1">
              Retirer {team.name} du tournoi
            </h3>
            <p className="text-sm text-gray-500">
              Cette action retire l’équipe du tournoi, sans supprimer son entité de la plateforme.
            </p>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt={team.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gray-300" />
              )}
            </div>
            <div>
              <p className="font-medium text-[#1E293B]">{team.name}</p>
              <p className="text-xs text-gray-500">Coach: {team.coach}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-500">Commune:</span>
              <span className="ml-2 font-medium text-[#1E293B]">{team.commune}</span>
            </div>
            <div>
              <span className="text-gray-500">Points:</span>
              <span className="ml-2 font-medium text-[hsl(var(--primary))]">{team.points}</span>
            </div>
            <div>
              <span className="text-gray-500">Matchs:</span>
              <span className="ml-2 font-medium text-[#1E293B]">{team.matchJoues}</span>
            </div>
            <div>
              <span className="text-gray-500">Buts:</span>
              <span className="ml-2 font-medium text-[#1E293B]">{team.butMarques}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={submitting}
            className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Retrait...' : 'Retirer du tournoi'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteTeamModal;