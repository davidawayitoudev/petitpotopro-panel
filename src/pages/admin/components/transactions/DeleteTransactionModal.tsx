// components/admin/transactions/DeleteTransactionModal.tsx
import { useState } from "react";
import { AlertTriangle, X, Trash2 } from "lucide-react";

interface DeleteTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  transactionInfo: string;
}

const DeleteTransactionModal = ({ isOpen, onClose, onConfirm, transactionInfo }: DeleteTransactionModalProps) => {
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const handleConfirm = async () => {
    if (!password) {
      setPasswordError("Le mot de passe est requis");
      return;
    }
    
    setLoading(true);
    try {
      // Ici vous pouvez ajouter une validation du mot de passe si nécessaire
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
                Êtes-vous sûr de vouloir supprimer la transaction
              </p>
              <p className="font-semibold text-[#1E293B]">"{transactionInfo}" ?</p>
            </div>
          </div>

          <p className="text-xs text-gray-500 mb-4">
            Cette action est irréversible. La transaction sera désactivée et pourra être restaurée ultérieurement.
          </p>

          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Mot de passe de confirmation
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordError("");
              }}
              className={`w-full px-3 py-2 rounded-lg border ${
                passwordError ? 'border-red-300' : 'border-gray-200'
              } focus:outline-none focus:border-red-500`}
              placeholder="Entrez votre mot de passe"
            />
            {passwordError && <p className="text-xs text-red-500 mt-1">{passwordError}</p>}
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
              disabled={loading}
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

export default DeleteTransactionModal;