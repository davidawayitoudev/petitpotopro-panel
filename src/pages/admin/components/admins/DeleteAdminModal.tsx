// components/admin/admins/DeleteAdminModal.tsx
import { useState } from "react";
import { AlertTriangle, X, Trash2 } from "lucide-react";

interface DeleteAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  adminName: string;
}

const DeleteAdminModal = ({ isOpen, onClose, onConfirm, adminName }: DeleteAdminModalProps) => {
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const handleConfirm = async () => {
    if (confirmation !== "SUPPRIMER") return;
    
    setLoading(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-[#1E293B]">Confirmer la suppression</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">
                Êtes-vous sûr de vouloir supprimer l'administrateur
              </p>
              <p className="font-semibold text-[#1E293B]">"{adminName}" ?</p>
            </div>
          </div>

          <p className="text-xs text-gray-500 mb-4">
            Cette action est irréversible. L'administrateur sera définitivement supprimé du système.
          </p>

          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Tapez <span className="font-bold">SUPPRIMER</span> pour confirmer
            </label>
            <input
              type="text"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
              placeholder="SUPPRIMER"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading || confirmation !== "SUPPRIMER"}
              className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <Trash2 size={15} />
              {loading ? 'Suppression...' : 'Supprimer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteAdminModal;