// components/admin/DeleteConfirmation.tsx
import { AlertTriangle, Trash2 } from "lucide-react";

interface DeleteConfirmationProps {
  userName: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

const DeleteConfirmation = ({ userName, onConfirm, onCancel, loading }: DeleteConfirmationProps) => {
  return (
    <div className="text-center">
      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-8 h-8 text-red-600" />
      </div>
      
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        Supprimer l'utilisateur
      </h3>
      
      <p className="text-sm text-gray-500 mb-6">
        Êtes-vous sûr de vouloir supprimer <span className="font-semibold text-gray-900">{userName}</span> ?<br />
        Cette action est irréversible et supprimera toutes les données associées.
      </p>
      
      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
          disabled={loading}
        >
          Annuler
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Suppression...
            </>
          ) : (
            <>
              <Trash2 className="w-4 h-4" />
              Supprimer
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DeleteConfirmation;