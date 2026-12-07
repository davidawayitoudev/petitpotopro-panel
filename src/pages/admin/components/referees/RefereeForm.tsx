// components/admin/referees/RefereeForm.tsx
import { useState, useEffect } from "react";
import { X, Upload, Phone, User, Shield } from "lucide-react";
import { RoleArbitre } from "@/data/enum/role-arbitre";

interface RefereeFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
  initialData?: any;
  title: string;
}

const RefereeForm = ({ isOpen, onClose, onSubmit, initialData, title }: RefereeFormProps) => {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    role: RoleArbitre.PRINCIPAL,
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        phone: initialData.phone || "",
        role: initialData.role || RoleArbitre.PRINCIPAL,
      });
      if (initialData.avatarUrl) {
        setAvatarPreview(initialData.avatarUrl);
      }
    } else {
      resetForm();
    }
  }, [initialData]);

  const resetForm = () => {
    setFormData({
      name: "",
      phone: "",
      role: RoleArbitre.PRINCIPAL,
    });
    setAvatarFile(null);
    setAvatarPreview("");
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      newErrors.name = "Le nom est requis";
    }
    
    if (!formData.phone.trim()) {
      newErrors.phone = "Le téléphone est requis";
    } else if (!/^[0-9+\-\s]+$/.test(formData.phone)) {
      newErrors.phone = "Format de téléphone invalide";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('phone', formData.phone);
      submitData.append('role', formData.role);
      
      if (avatarFile) {
        submitData.append('avatar', avatarFile);
      }
      
      if (initialData?.id) {
        submitData.append('id', initialData.id);
      }
      
      await onSubmit(submitData);
      handleClose();
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-[#1E293B]">{title}</h2>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Avatar */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10 flex items-center justify-center border-2 border-gray-200 overflow-hidden">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-[hsl(var(--primary))]" />
                )}
              </div>
              <label
                htmlFor="avatar-upload"
                className="absolute bottom-0 right-0 p-1.5 bg-[hsl(var(--primary))] text-white rounded-full cursor-pointer hover:bg-[hsl(var(--primary-hover))] transition-colors"
                hidden={Boolean(initialData)}
              >
                <Upload className="w-4 h-4" />
                {!initialData && (
                  <input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                )}
              </label>
            </div>
          </div>

          {/* Nom */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Nom complet <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-3 py-2 rounded-lg border ${
                errors.name ? 'border-red-300' : 'border-gray-200'
              } focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10`}
              placeholder="Ex: AKAKPO Bertin"
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          {/* Téléphone */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Téléphone <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
                  errors.phone ? 'border-red-300' : 'border-gray-200'
                } focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10`}
                placeholder="+225 07 00 00 00"
              />
            </div>
            {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
          </div>

          {/* Rôle */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Rôle</label>
            <div className="relative">
              <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value as RoleArbitre })}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10 appearance-none"
              >
                <option value={RoleArbitre.PRINCIPAL}>Principal</option>
                <option value={RoleArbitre.VAR}>VAR</option>
                <option value={RoleArbitre.TOUCHE}>TOUCHE</option>
              </select>
            </div>
          </div>

          {/* Boutons */}
          <div className="flex justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors disabled:opacity-50"
            >
              {loading ? 'Enregistrement...' : initialData ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RefereeForm;