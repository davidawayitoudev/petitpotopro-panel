// components/admin/admins/AdminViewModal.tsx
import { X, Mail, User, Calendar, Shield, Clock } from "lucide-react";

interface AdminViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  admin: any; // Admin enrichi avec rôle, statut, etc.
}

const AdminViewModal = ({ isOpen, onClose, admin }: AdminViewModalProps) => {
  if (!isOpen || !admin) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-[#1E293B]">Détails de l'administrateur</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {/* Avatar et nom */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[hsl(var(--primary))] to-[hsl(var(--primary-hover))] flex items-center justify-center text-white font-bold text-2xl shadow-md">
              {admin.initiales}
            </div>
            <div>
              <p className="text-xl font-bold text-[#1E293B]">{admin.nomComplet}</p>
            </div>
          </div>

          {/* Informations détaillées */}
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Mail className="w-5 h-5 text-[hsl(var(--primary))]" />
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm font-medium text-[#1E293B]">{admin.email}</p>
                <p className="text-xs text-gray-400">Masqué: {admin.emailMasked}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Shield className="w-5 h-5 text-[hsl(var(--primary))]" />
              <div>
                <p className="text-xs text-gray-500">Rôle</p>
                <p className="text-sm font-medium">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${admin.role ? roleColors[admin.role] : ''}`}>
                    {admin.role ? roleLabels[admin.role] : 'Administrateur'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <User className="w-5 h-5 text-[hsl(var(--primary))]" />
              <div>
                <p className="text-xs text-gray-500">Statut</p>
                <p className="text-sm font-medium">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${admin.status ? statusColors[admin.status] : ''}`}>
                    {admin.status === "active" ? "Actif" : "Inactif"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Calendar className="w-5 h-5 text-[hsl(var(--primary))]" />
              <div>
                <p className="text-xs text-gray-500">Dernière connexion</p>
                <p className="text-sm font-medium text-[#1E293B]">{admin.lastLogin || 'Non disponible'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Clock className="w-5 h-5 text-[hsl(var(--primary))]" />
              <div>
                <p className="text-xs text-gray-500">Compte créé le</p>
                <p className="text-sm font-medium text-[#1E293B]">
                  {admin.createdAt ? new Date(admin.createdAt).toLocaleDateString('fr-FR') : 'Non disponible'}
                </p>
              </div>
            </div>
          </div>

          {/* Bouton fermer */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Ces constantes doivent être définies ou importées
const roleLabels: Record<string, string> = { 
  super_admin: "Super Admin", 
  admin: "Administrateur", 
  moderator: "Modérateur" 
};

const roleColors: Record<string, string> = { 
  super_admin: "bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--primary-hover))] text-white",
  admin: "bg-[hsl(var(--sand-100))] text-[hsl(var(--primary))] border border-[hsl(var(--primary))]/20",
  moderator: "bg-[#FFF8E7] text-[#B76E00] border border-[#FFCB00]/30" 
};

const statusColors: Record<string, string> = {
  active: "bg-[hsl(var(--sand-100))] text-[hsl(var(--primary))]",
  inactive: "bg-gray-100 text-gray-600"
};

export default AdminViewModal;