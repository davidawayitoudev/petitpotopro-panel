// components/admin/poules/PouleForm.tsx
import { useState, useEffect } from "react";
import { X, Trophy, Users } from "lucide-react";
import teamService from "@/api/services/teamService";
import { TeamDisplay } from "@/data/models/Team";

interface PouleFormProps {
  isOpen: boolean;
  tournoiId?: string;
  organizationId?: string;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: any;
  title: string;
  assignedTeamIds?: string[]; // ✅ IDs des équipes déjà dans une autre poule
}

const PouleForm = ({
  isOpen,
  tournoiId,
  organizationId,
  onClose,
  onSubmit,
  initialData,
  title,
  assignedTeamIds = [], // ✅ Par défaut tableau vide
}: PouleFormProps) => {
  const [formData, setFormData] = useState({
    name: "",
    equipes: [] as string[],
  });
  const [availableTeams, setAvailableTeams] = useState<TeamDisplay[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<TeamDisplay[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Charger les équipes disponibles
  useEffect(() => {
    if (!isOpen || !tournoiId || !organizationId) {
      setAvailableTeams([]);
      return;
    }
    let current = true;
    void loadTeams(organizationId, tournoiId, () => current);
    return () => { current = false; };
  }, [isOpen, organizationId, tournoiId]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || "",
        equipes: initialData.equipes || [],
      });

      // Charger les équipes sélectionnées
      if (initialData.equipes && availableTeams.length > 0) {
        const teams = availableTeams.filter(t =>
          initialData.equipes.includes(t.id)
        );
        setSelectedTeams(teams);
      }
    } else {
      resetForm();
    }
  }, [initialData, availableTeams]);

  const loadTeams = async (
    selectedOrganizationId: string,
    selectedTournamentId: string,
    isCurrent: () => boolean,
  ) => {
    try {
      const teams = await teamService.getTeamsByTournoi(selectedTournamentId);
      if (!isCurrent()) return;
      setAvailableTeams(teams);
    } catch (error) {
      console.error("Erreur chargement équipes:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      equipes: [],
    });
    setSelectedTeams([]);
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Le nom de la poule est requis";
    }

    if (formData.equipes.length === 0) {
      newErrors.equipes = "Sélectionnez au moins une équipe";
    } else if (formData.equipes.length !== 4) {
      newErrors.equipes = "Une poule doit contenir exactement 4 équipes";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const submitData = {
        name: formData.name,
        equipes: formData.equipes,
      };

      if (initialData?.id) {
        await onSubmit({ ...submitData, id: initialData.id });
      } else {
        await onSubmit(submitData);
      }

      handleClose();
    } catch (error) {
      console.error("Erreur:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTeamToggle = (team: TeamDisplay) => {
    let newEquipes = [...formData.equipes];
    let newSelectedTeams = [...selectedTeams];

    if (formData.equipes.includes(team.id)) {
      // Retirer l'équipe
      newEquipes = newEquipes.filter(id => id !== team.id);
      newSelectedTeams = newSelectedTeams.filter(t => t.id !== team.id);
    } else {
      // Ajouter l'équipe (max 4)
      if (formData.equipes.length < 4) {
        newEquipes.push(team.id);
        newSelectedTeams.push(team);
      }
    }

    setFormData({ ...formData, equipes: newEquipes });
    setSelectedTeams(newSelectedTeams);
  };

  // ✅ Filtrer les équipes déjà assignées à une autre poule
  const availableForSelection = availableTeams.filter(
    t => !assignedTeamIds.includes(t.id)
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-[#1E293B]">{title}</h2>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Nom de la poule */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Nom de la poule <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Trophy className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className={`w-full pl-9 pr-3 py-2 rounded-lg border ${
                  errors.name ? "border-red-300" : "border-gray-200"
                } focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10`}
                placeholder="Ex: POULE A"
              />
            </div>
            {errors.name && (
              <p className="text-xs text-red-500 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Sélection des équipes */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">
              Équipes (4 maximum) <span className="text-red-400">*</span>
            </label>

            {/* Équipes sélectionnées */}
            {selectedTeams.length > 0 && (
              <div className="mb-3 p-3 bg-[hsl(var(--primary))]/5 rounded-lg">
                <p className="text-xs font-medium text-[hsl(var(--primary))] mb-2">
                  Équipes sélectionnées ({selectedTeams.length}/4) :
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedTeams.map(team => (
                    <span
                      key={team.id}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-[hsl(var(--primary))] text-white text-xs rounded-lg"
                    >
                      <Users className="w-3 h-3" />
                      {team.name}
                      <button
                        type="button"
                        onClick={() => handleTeamToggle(team)}
                        className="ml-1 hover:text-red-200"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Liste des équipes disponibles */}
            <div className="border border-gray-200 rounded-lg max-h-60 overflow-y-auto">
              {availableTeams.length === 0 ? (
                // Chargement en cours
                <p className="text-center text-gray-500 py-4 text-sm">
                  Chargement des équipes...
                </p>
              ) : availableForSelection.length === 0 ? (
                // ✅ Toutes les équipes sont déjà dans une poule
                <div className="flex flex-col items-center justify-center py-8 px-4 gap-2">
                  <Users className="w-8 h-8 text-gray-300" />
                  <p className="text-center text-gray-400 text-sm font-medium">
                    Toutes les équipes sont déjà assignées à une poule.
                  </p>
                  <p className="text-center text-gray-300 text-xs">
                    Retirez une équipe d'une poule existante pour pouvoir la sélectionner ici.
                  </p>
                </div>
              ) : (
                // ✅ Afficher uniquement les équipes libres
                availableForSelection.map(team => (
                  <div
                    key={team.id}
                    onClick={() => handleTeamToggle(team)}
                    className={`flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0 ${
                      formData.equipes.includes(team.id) ? "bg-[hsl(var(--primary))]/5" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10 flex items-center justify-center text-[hsl(var(--primary))] font-bold text-xs border border-gray-200 overflow-hidden">
                        {team.logo ? (
                          <img
                            src={team.logo}
                            alt={team.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          team.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#1E293B]">{team.name}</p>
                        <p className="text-xs text-gray-400">{team.commune}</p>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded border ${
                        formData.equipes.includes(team.id)
                          ? "bg-[hsl(var(--primary))] border-[hsl(var(--primary))]"
                          : "border-gray-300"
                      } flex items-center justify-center`}
                    >
                      {formData.equipes.includes(team.id) && (
                        <svg
                          className="w-3 h-3 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* ✅ Info sur le nombre d'équipes disponibles */}
            {availableTeams.length > 0 && availableForSelection.length > 0 && (
              <p className="text-xs text-gray-400 mt-1">
                {availableForSelection.length} équipe
                {availableForSelection.length > 1 ? "s" : ""} disponible
                {availableForSelection.length > 1 ? "s" : ""} ·{" "}
                {availableTeams.length - availableForSelection.length} déjà assignée
                {availableTeams.length - availableForSelection.length > 1 ? "s" : ""}
              </p>
            )}

            {errors.equipes && (
              <p className="text-xs text-red-500 mt-1">{errors.equipes}</p>
            )}
          </div>

          {/* Boutons */}
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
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
              {loading ? "Enregistrement..." : initialData ? "Modifier" : "Créer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PouleForm;