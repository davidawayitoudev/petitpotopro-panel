// components/admin/players/PlayerForm.tsx
import React, { useState, useEffect, useRef } from 'react';
import { X, Save, User, ChevronDown, Search, Plus, Trash2 } from 'lucide-react';
import { PlayerDisplay } from '@/data/models/Player';
import teamService from '@/api/services/teamService';
import { Team } from '@/data/models/Team';

interface PlayerFormProps {
  isOpen: boolean;
  tournoiId?: string;
  organizationId?: string;
  globalScope?: boolean;
  onClose: () => void;
  onSubmit: (data: FormData | FormData[]) => Promise<void>;
  initialData?: PlayerDisplay | null;
  title: string;
}

interface PlayerRow {
  id: string; // clé locale uniquement
  name: string;
  team: string;
}

const emptyRow = (): PlayerRow => ({
  id: crypto.randomUUID(),
  name: '',
  team: '',
});

const PlayerForm: React.FC<PlayerFormProps> = ({
  isOpen,
  tournoiId,
  organizationId,
  globalScope = false,
  onClose,
  onSubmit,
  initialData,
  title,
}) => {
  const isEditMode = Boolean(initialData);

  // --- Mode édition : formulaire simple ---
  const [editName, setEditName] = useState('');
  const [editTeam, setEditTeam] = useState('');

  // --- Mode création : liste de joueurs ---
  const [rows, setRows] = useState<PlayerRow[]>([emptyRow()]);

  // --- Équipes ---
  const [teams, setTeams] = useState<Team[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [loading, setLoading] = useState(false);

  // Dropdown par ligne (clé = row.id ou 'edit')
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [teamSearch, setTeamSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Charger les équipes
  useEffect(() => {
    if (!isOpen || (!tournoiId && !globalScope) || (!organizationId && !globalScope)) {
      setTeams([]);
      setLoadingTeams(false);
      return;
    }
    let current = true;
    setLoadingTeams(true);
    (globalScope
      ? teamService.getAllTeams()
      : teamService.getTeamsByTournoi(tournoiId!))
      .then((data) => { if (current) setTeams(data); })
      .catch((error: unknown) => console.error('Erreur chargement équipes du tournoi:', error))
      .finally(() => { if (current) setLoadingTeams(false); });
    return () => { current = false; };
  }, [globalScope, isOpen, organizationId, tournoiId]);

  // Initialiser en mode édition
  useEffect(() => {
    if (initialData) {
      setEditName(initialData.name);
      setEditTeam(initialData.team?.id || '');
    } else {
      setEditName('');
      setEditTeam('');
      setRows([emptyRow()]);
    }
  }, [initialData]);

  // Fermer dropdown au clic extérieur
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setTeamSearch('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Focus recherche à l'ouverture du dropdown
  useEffect(() => {
    if (openDropdown && searchRef.current) {
      setTimeout(() => searchRef.current?.focus(), 100);
    }
  }, [openDropdown]);

  // Équipes filtrées
  const filteredTeams = teamSearch.trim()
    ? teams.filter((t) => t.name.toLowerCase().includes(teamSearch.toLowerCase()))
    : teams;

  // --- Helpers rows ---
  const updateRow = (id: string, field: keyof Omit<PlayerRow, 'id'>, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  // --- Submit ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isEditMode) {
        const fd = new FormData();
        fd.append('name', editName.trim());
        fd.append('team', editTeam);

        await onSubmit(fd);
      } else {
        const validRows = rows.filter((r) => r.name.trim() && r.team);

        if (validRows.length === 0) return;

        await Promise.all(
          validRows.map((r) => {
            const fd = new FormData();
            fd.append('name', r.name.trim());
            fd.append('team', r.team);
            return onSubmit(fd); // ⚠️ doit retourner une Promise
          })
        );
      }

      onClose(); // ✅ ne se déclenche qu'après TOUT
    } catch (err) {
      console.error('Erreur lors de la soumission:', err);
    } finally {
      setLoading(false);
    }
  };

  // --- Render logo équipe ---
  const renderTeamLogo = (team: Team) => (
    team.logo ? (
      <img src={team.logo} alt={team.name} className="w-5 h-5 object-contain rounded-full" />
    ) : (
      <div className="w-5 h-5 rounded-full bg-[hsl(var(--primary))]/10 flex items-center justify-center">
        <span className="text-[8px] font-bold text-[hsl(var(--primary))]">{team.name.charAt(0)}</span>
      </div>
    )
  );

  // --- Dropdown réutilisable ---
  const TeamDropdown = ({
    dropdownKey,
    value,
    onChange,
    disabled = false,
  }: {
    dropdownKey: string;
    value: string;
    onChange: (teamId: string) => void;
    disabled?: boolean;
  }) => {
    const selected = teams.find((t) => t.id === value);
    const isOpen = openDropdown === dropdownKey;

    return (
      <div className="relative" ref={isOpen ? dropdownRef : undefined}>
        <button
          type="button"
          onClick={() => {
            setOpenDropdown(isOpen ? null : dropdownKey);
            setTeamSearch('');
          }}
          disabled={loadingTeams || disabled}
          className={`w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-left flex items-center justify-between text-sm
            ${loadingTeams ? 'opacity-50 cursor-not-allowed' : 'hover:border-[hsl(var(--primary))]'}`}
        >
          {selected ? (
            <span className="flex items-center gap-2">
              {renderTeamLogo(selected)}
              <span className="text-[#1E293B]">{selected.name}</span>
            </span>
          ) : (
            <span className="text-gray-400">Sélectionner une équipe</span>
          )}
          <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute z-30 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder="Rechercher..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[hsl(var(--primary))]"
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {filteredTeams.length === 0 ? (
                <p className="px-3 py-3 text-center text-sm text-gray-400">Aucune équipe trouvée</p>
              ) : (
                filteredTeams.map((team) => (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => {
                      onChange(team.id);
                      setOpenDropdown(null);
                      setTeamSearch('');
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-gray-50 text-sm
                      ${value === team.id ? 'bg-[hsl(var(--primary))]/5' : ''}`}
                  >
                    {renderTeamLogo(team)}
                    <span className="text-[#1E293B]">{team.name}</span>
                    {value === team.id && <span className="ml-auto text-xs text-[hsl(var(--primary))]">✓</span>}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  const canSubmit = isEditMode
    ? editName.trim() && editTeam
    : rows.some((r) => r.name.trim() && r.team);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

        {/* En-tête */}
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[hsl(var(--primary))]/10 flex items-center justify-center">
              <User className="w-5 h-5 text-[hsl(var(--primary))]" />
            </div>
            <h2 className="text-xl font-bold text-[#1E293B]">{title}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">

          {/* ---- MODE ÉDITION ---- */}
          {isEditMode && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  placeholder="Ex: Kofi Mensah"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Équipe <span className="text-red-500">*</span>
                </label>
                <TeamDropdown
                  dropdownKey="edit"
                  value={editTeam}
                  onChange={setEditTeam}
                  disabled={Boolean(initialData && !globalScope)}
                />
              </div>
            </>
          )}

          {/* ---- MODE CRÉATION MULTIPLE ---- */}
          {!isEditMode && (
            <div className="space-y-3">
              {/* En-tête colonnes */}
              <div className="grid grid-cols-[1fr_1fr_32px] gap-3 px-1">
                <span className="text-xs font-medium text-gray-500">Nom *</span>
                <span className="text-xs font-medium text-gray-500">Équipe *</span>
                <span />
              </div>

              {/* Lignes */}
              {rows.map((row, index) => (
                <div key={row.id} className="grid grid-cols-[1fr_1fr_32px] gap-3 items-center">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                    placeholder={`Joueur ${index + 1}`}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[hsl(var(--primary))] focus:ring-2 focus:ring-[hsl(var(--primary))]/10"
                  />
                  <TeamDropdown
                    dropdownKey={row.id}
                    value={row.team}
                    onChange={(teamId) => updateRow(row.id, 'team', teamId)}
                  />
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    disabled={rows.length === 1}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Ajouter une ligne */}
              <button
                type="button"
                onClick={addRow}
                className="mt-1 flex items-center gap-2 text-sm text-[hsl(var(--primary))] hover:text-[hsl(var(--primary-hover))] font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Ajouter un joueur
              </button>

              {/* Compteur */}
              {rows.length > 1 && (
                <p className="text-xs text-gray-400">
                  {rows.filter((r) => r.name.trim() && r.team).length} / {rows.length} joueur(s) prêt(s) à être créé(s)
                </p>
              )}
            </div>
          )}

          {/* Boutons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !canSubmit}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  En cours...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {isEditMode
                    ? 'Modifier'
                    : rows.filter((r) => r.name.trim() && r.team).length > 1
                    ? `Créer ${rows.filter((r) => r.name.trim() && r.team).length} joueurs`
                    : 'Créer'}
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