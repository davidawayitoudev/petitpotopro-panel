import { useState, useEffect } from "react";
import { X, Camera, Upload, Loader2 } from "lucide-react";
import { TeamDisplay } from "@/data/models/Team";

interface EditTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
  team: TeamDisplay | null;
}

const EditTeamModal = ({ isOpen, onClose, onSubmit, team }: EditTeamModalProps) => {
  const [formData, setFormData] = useState({
    name: "",
    coach: "",
    commune: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Initialiser le formulaire quand l'équipe change
  useEffect(() => {
    if (team) {
      setFormData({
        name: team.name,
        coach: team.coach,
        commune: team.commune,
      });
      // Use team.logo or team.logoUrl - check which property exists
      const logoUrl = team.logo || team.logoUrl;
      setLogoPreview(logoUrl || null);
      setLogoFile(null); // Reset file when team changes
    }
  }, [team]);

  if (!isOpen || !team) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    if (team) {
      setFormData({
        name: team.name,
        coach: team.coach,
        commune: team.commune,
      });
      const logoUrl = team.logo || team.logoUrl;
      setLogoPreview(logoUrl || null);
    }
    setLogoFile(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('name', formData.name);
      formDataToSend.append('coach', formData.coach);
      formDataToSend.append('commune', formData.commune);
      if (logoFile) {
        formDataToSend.append('logo', logoFile);
      }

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
          <button 
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Logo upload */}
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-24 h-24 rounded-xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                {logoPreview ? (
                  <img 
                    src={logoPreview} 
                    alt="Logo" 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Handle image loading error
                      console.error('Image failed to load:', logoPreview);
                      setLogoPreview(null);
                    }}
                  />
                ) : (
                  <Camera className="w-8 h-8 text-gray-400" />
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <button
                type="button"
                className="absolute -bottom-2 -right-2 p-1.5 bg-[#006B3F] text-white rounded-full hover:bg-[#007a47] transition-colors"
              >
                <Upload className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Nom de l'équipe */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom de l'équipe *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
              placeholder="Ex: ESPERANCE FC"
            />
          </div>

          {/* Coach */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Coach *
            </label>
            <input
              type="text"
              name="coach"
              value={formData.coach}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
              placeholder="Ex: Coach Esper"
            />
          </div>

          {/* Commune */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Commune *
            </label>
            <select
              name="commune"
              value={formData.commune}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
            >
              <option value="">Sélectionnez une commune</option>
              <option value="Golfe 1">Golfe 1</option>
              <option value="Golfe 2">Golfe 2</option>
              <option value="Golfe 3">Golfe 3</option>
              <option value="Golfe 4">Golfe 4</option>
              <option value="Golfe 5">Golfe 5</option>
              <option value="Golfe 6">Golfe 6</option>
              <option value="Golfe 7">Golfe 7</option>
            </select>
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
              className="px-4 py-2 text-sm bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors disabled:opacity-50 flex items-center gap-2"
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