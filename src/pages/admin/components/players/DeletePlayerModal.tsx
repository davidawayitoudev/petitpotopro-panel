// components/admin/players/DeletePlayerModal.tsx
import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DeletePlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  playerName: string;
  organizationScope?: boolean;
}

const DeletePlayerModal: React.FC<DeletePlayerModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  playerName,
  organizationScope = false,
}) => {
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-[#1E293B]">Confirmer la suppression</h3>
          </div>

          <p className="text-gray-600 mb-6">
            {organizationScope
              ? <>Êtes-vous sûr de vouloir retirer <span className="font-semibold text-[#1E293B]">{playerName}</span> de l’effectif du tournoi ? Son identité de plateforme sera conservée.</>
              : <>Êtes-vous sûr de vouloir supprimer le joueur <span className="font-semibold text-[#1E293B]">{playerName}</span> ? Cette action est irréversible.</>}
          </p>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Suppression...
                </>
              ) : (
                organizationScope ? 'Retirer de l’effectif' : 'Supprimer'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeletePlayerModal;