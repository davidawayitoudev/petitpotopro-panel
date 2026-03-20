// components/admin/players/PlayerForm.tsx
import React, { useState, useEffect, useRef } from 'react';
import { X, Save, User, Phone, Goal, Award, ChevronDown, Upload, Search } from 'lucide-react';
import { PlayerDisplay } from '@/data/models/Player';
import teamService from '@/api/services/teamService';
import { Team } from '@/data/models/Team';

interface PlayerFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: FormData) => Promise<void>;
  initialData?: PlayerDisplay | null;
  title: string;
}

const PlayerForm: React.FC<PlayerFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title
}) => {
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    age: 18,
    phone: '',
    team: '',
    buts: 0,
    passes: 0
  });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [filteredTeams, setFilteredTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [isTeamSelectOpen, setIsTeamSelectOpen] = useState(false);
  const [teamSearch, setTeamSearch] = useState('');
  const teamSelectRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Charger la liste des équipes
  useEffect(() => {
    const loadTeams = async () => {
      try {
        const data = await teamService.getAllTeams();
        setTeams(data);
        setFilteredTeams(data);
      } catch (error) {
        console.error('Erreur chargement équipes:', error);
      } finally {
        setLoadingTeams(false);
      }
    };
    loadTeams();
  }, []);

  // Filtrer les équipes quand la recherche change
  useEffect(() => {
    if (teamSearch.trim() === '') {
      setFilteredTeams(teams);
    } else {
      const searchLower = teamSearch.toLowerCase();
      setFilteredTeams(
        teams.filter(team => 
          team.name.toLowerCase().includes(searchLower)
        )
      );
    }
  }, [teamSearch, teams]);

  // Fermer le select quand on clique dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (teamSelectRef.current && !teamSelectRef.current.contains(event.target as Node)) {
        setIsTeamSelectOpen(false);
        setTeamSearch(''); // Réinitialiser la recherche à la fermeture
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus sur l'input de recherche quand le dropdown s'ouvre
  useEffect(() => {
    if (isTeamSelectOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isTeamSelectOpen]);

  // Initialiser le formulaire avec les données existantes
  useEffect(() => {
    if (initialData) {
      setFormData({
        firstname: initialData.firstname,
        lastname: initialData.lastname,
        age: initialData.age || 18,
        phone: initialData.phone,
        team: initialData.team?.id || '',
        buts: initialData.buts || 0,
        passes: initialData.passes || 0
      });
      if (initialData.avatar) {
        setAvatarPreview(initialData.avatar);
      }
    } else {
      setFormData({
        firstname: '',
        lastname: '',
        age: 18,
        phone: '',
        team: '',
        buts: 0,
        passes: 0
      });
      setAvatar(null);
      setAvatarPreview(null);
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    // Pour les champs numériques
    if (name === 'age' || name === 'buts' || name === 'passes') {
      const intValue = parseInt(value, 10);
      setFormData(prev => ({
        ...prev,
        [name]: isNaN(intValue) ? 0 : intValue
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTeamSelect = (teamId: string) => {
    setFormData(prev => ({ ...prev, team: teamId }));
    setIsTeamSelectOpen(false);
    setTeamSearch('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Créer un FormData pour l'envoi
      const formDataToSend = new FormData();
      
      // Ajouter les champs textuels
      formDataToSend.append('firstname', formData.firstname);
      formDataToSend.append('lastname', formData.lastname);
      formDataToSend.append('age', formData.age.toString());
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('team', formData.team);
      formDataToSend.append('buts', formData.buts.toString());
      formDataToSend.append('passes', formData.passes.toString());

      // Ajouter l'avatar si présent
      if (avatar) {
        formDataToSend.append('avatar', avatar);
      }

      console.log('📤 Envoi des données:');
      for (let pair of formDataToSend.entries()) {
        console.log(`  ${pair[0]}: ${pair[1]}`);
      }

      await onSubmit(formDataToSend);
    } catch (error) {
      console.error('Erreur lors de la soumission:', error);
    } finally {
      setLoading(false);
    }
  };

  // Équipe sélectionnée
  const selectedTeam = teams.find(t => t.id === formData.team);

  // Render logo d'équipe
  const renderTeamLogo = (team: Team, size: 'sm' | 'md' = 'sm') => {
    const dim = size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
    const textSize = size === 'sm' ? 'text-[8px]' : 'text-xs';
    
    return team.logo ? (
      <img src={team.logo} alt={team.name} className={`${dim} object-contain rounded-full`} />
    ) : (
      <div className={`${dim} rounded-full bg-[#006B3F]/10 flex items-center justify-center`}>
        <span className={`${textSize} font-bold text-[#006B3F]`}>{team.name.charAt(0)}</span>
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* En-tête */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#006B3F]/10 flex items-center justify-center">
              <User className="w-5 h-5 text-[#006B3F]" />
            </div>
            <h2 className="text-xl font-bold text-[#1E293B]">{title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Avatar */}
            <div className="md:col-span-2 flex flex-col items-center mb-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#006B3F]/10 to-[#00925a]/10 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
                  ) : initialData ? (
                    <div className="w-full h-full bg-[#006B3F]/10 flex items-center justify-center">
                      <span className="text-3xl font-bold text-[#006B3F]">
                        {initialData.firstname[0]}{initialData.lastname[0]}
                      </span>
                    </div>
                  ) : (
                    <User className="w-8 h-8 text-gray-400" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-1.5 bg-[#006B3F] text-white rounded-full hover:bg-[#007a47] transition-colors"
                >
                  <Upload className="w-4 h-4" />
                </button>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarChange}
                accept="image/*"
                className="hidden"
              />
              <p className="text-xs text-gray-400 mt-2">Photo de profil (optionnel)</p>
            </div>

            {/* Prénom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prénom <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="firstname"
                value={formData.firstname}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
                placeholder="Ex: Jean"
              />
            </div>

            {/* Nom */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="lastname"
                value={formData.lastname}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
                placeholder="Ex: Dupont"
              />
            </div>

            {/* Âge */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Âge <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="age"
                value={formData.age}
                onChange={handleChange}
                required
                min="15"
                max="50"
                step="1"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
              />
            </div>

            {/* Téléphone */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Téléphone <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
                  placeholder="Ex: 77 123 45 67"
                />
              </div>
            </div>

            {/* Équipe - Combobox avec recherche */}
            <div className="md:col-span-2 relative" ref={teamSelectRef}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Équipe <span className="text-red-500">*</span>
              </label>
              
              {/* Bouton principal */}
              <button
                type="button"
                onClick={() => !loadingTeams && setIsTeamSelectOpen(!isTeamSelectOpen)}
                className={`w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-left flex items-center justify-between ${
                  loadingTeams ? 'opacity-50 cursor-not-allowed' : 'hover:border-[#006B3F]'
                }`}
                disabled={loadingTeams}
              >
                {selectedTeam ? (
                  <div className="flex items-center gap-2">
                    {renderTeamLogo(selectedTeam, 'md')}
                    <span className="text-sm text-[#1E293B]">{selectedTeam.name}</span>
                  </div>
                ) : (
                  <span className="text-sm text-gray-400">Sélectionner une équipe</span>
                )}
                <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isTeamSelectOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown de sélection avec recherche */}
              {isTeamSelectOpen && !loadingTeams && (
                <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                  {/* Barre de recherche */}
                  <div className="p-2 border-b border-gray-100">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={teamSearch}
                        onChange={(e) => setTeamSearch(e.target.value)}
                        placeholder="Rechercher une équipe..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
                      />
                    </div>
                  </div>

                  {/* Liste des équipes */}
                  <div className="max-h-60 overflow-y-auto">
                    {filteredTeams.length === 0 ? (
                      <div className="px-3 py-4 text-center text-sm text-gray-400">
                        Aucune équipe trouvée
                      </div>
                    ) : (
                      filteredTeams.map((team) => (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => handleTeamSelect(team.id)}
                          className={`w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center gap-2 ${
                            formData.team === team.id ? 'bg-[#006B3F]/5' : ''
                          }`}
                        >
                          {renderTeamLogo(team, 'md')}
                          <span className="text-sm text-[#1E293B]">{team.name}</span>
                          {formData.team === team.id && (
                            <span className="ml-auto text-xs text-[#006B3F]">✓</span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {loadingTeams && (
                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                  <div className="w-3 h-3 border-2 border-gray-300 border-t-[#006B3F] rounded-full animate-spin" />
                  Chargement des équipes...
                </p>
              )}
            </div>

            {/* Séparateur */}
            <div className="md:col-span-2 border-t border-gray-100 my-2"></div>

            {/* Buts */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <div className="flex items-center gap-1">
                  <Goal className="w-4 h-4 text-[#006B3F]" />
                  Buts
                </div>
              </label>
              <input
                type="number"
                name="buts"
                value={formData.buts}
                onChange={handleChange}
                min="0"
                step="1"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
              />
            </div>

            {/* Passes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <div className="flex items-center gap-1">
                  <Award className="w-4 h-4 text-[#FFCB00]" />
                  Passes
                </div>
              </label>
              <input
                type="number"
                name="passes"
                value={formData.passes}
                onChange={handleChange}
                min="0"
                step="1"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-[#006B3F] focus:ring-2 focus:ring-[#006B3F]/10"
              />
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  En cours...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {initialData ? 'Modifier' : 'Créer'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlayerForm;