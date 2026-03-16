// components/admin/matches/MatchForm.tsx
import { useState, useEffect, useRef } from "react";
import {
  X, Calendar, MapPin, Clock, Users, Trophy,
  ChevronDown, Plus, Trash2, Ticket, ChevronUp
} from "lucide-react";
import { MatchType, MatchState, HalfPauseState } from "@/data/models/Match";
import { CategoryName, getCategoryLabel, getCategoryColor } from "@/data/models/Bet";
import teamService from "@/api/services/teamService";
import arbitreService from "@/api/services/refereeService";
import pouleService from "@/api/services/pouleService";
import { toast } from "sonner";

// Interface pour le joueur
interface ApiPlayer {
  id: string;
  firstname: string;
  lastname: string;
  age: number;
  buts: number;
  passes: number;
  phone: string;
  avatar?: string;
}

// Interface pour l'équipe avec joueurs
interface TeamWithPlayers {
  id: string;
  name: string;
  logo?: string;
  joueurs?: ApiPlayer[]; // Les joueurs sont déjà inclus !
  commune?: string;
}

interface MatchFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: any;
  title: string;
}

// ─── Config des clés d'odds par catégorie ────────────────────────────────────
type OddsFieldConfig = { key: string; label: string; placeholder: string };

const CATEGORY_ODDS_FIELDS: Record<string, OddsFieldConfig[]> = {
  [CategoryName.MATCH_RESULT]: [
    { key: "V1", label: "Victoire Domicile (1)", placeholder: "ex: 2.10" },
    { key: "X",  label: "Match Nul (X)",         placeholder: "ex: 3.20" },
    { key: "V2", label: "Victoire Extérieur (2)", placeholder: "ex: 3.50" },
  ],
  [CategoryName.FIRST_HALF_RESULT]: [
    { key: "V1", label: "1ère mi-temps Domicile",  placeholder: "ex: 2.40" },
    { key: "X",  label: "1ère mi-temps Nul",       placeholder: "ex: 2.80" },
    { key: "V2", label: "1ère mi-temps Extérieur", placeholder: "ex: 4.00" },
  ],
  [CategoryName.SECOND_HALF_RESULT]: [
    { key: "V1", label: "2ème mi-temps Domicile",  placeholder: "ex: 2.30" },
    { key: "X",  label: "2ème mi-temps Nul",       placeholder: "ex: 2.70" },
    { key: "V2", label: "2ème mi-temps Extérieur", placeholder: "ex: 3.80" },
  ],
  [CategoryName.BOTH_TEAMS_SCORE]: [
    { key: "OUI", label: "Les deux équipes marquent (OUI)", placeholder: "ex: 1.70" },
    { key: "NON", label: "Les deux équipes marquent (NON)", placeholder: "ex: 2.05" },
  ],
  [CategoryName.MATCH_TEAM_QUALIFY]: [
    { key: "home", label: "Équipe Domicile se qualifie",   placeholder: "ex: 1.60" },
    { key: "away", label: "Équipe Extérieure se qualifie", placeholder: "ex: 2.40" },
  ],
  [CategoryName.YELLOW_CARD]: [
    { key: "over_0.5",  label: "Au moins 1 carton jaune (OUI)", placeholder: "ex: 1.40" },
    { key: "under_0.5", label: "Aucun carton jaune (NON)",      placeholder: "ex: 2.80" },
    { key: "OUI",  label: "Au moins 1 carton jaune (OUI)", placeholder: "ex: 1.40" },
    { key: "NON", label: "Aucun carton jaune (NON)",      placeholder: "ex: 2.80" },
  ],
  [CategoryName.RED_CARD]: [
    { key: "over_0.5",  label: "Au moins 1 carton rouge (OUI)", placeholder: "ex: 2.20" },
    { key: "under_0.5", label: "Aucun carton rouge (NON)",      placeholder: "ex: 1.60" },
    { key: "OUI",  label: "Au moins 1 carton rouge (OUI)", placeholder: "ex: 2.20" },
    { key: "NON", label: "Aucun carton rouge (NON)",      placeholder: "ex: 1.60" },
  ],
};

// Catégories disponibles pour un match
const MATCH_CATEGORIES: CategoryName[] = [
  CategoryName.MATCH_RESULT,
  CategoryName.BOTH_TEAMS_SCORE,
  CategoryName.MATCH_GOAL_SCORER,
  CategoryName.MATCH_TEAM_QUALIFY,
  CategoryName.FIRST_HALF_RESULT,
  CategoryName.SECOND_HALF_RESULT
];

// Structure d'un bet dans le formulaire
interface BetFormEntry {
  id: string; // ID local pour React key
  category: CategoryName | "";
  odds: Record<string, string>; // valeurs string pour les inputs
}

const createEmptyBet = (): BetFormEntry => ({
  id: Math.random().toString(36).slice(2),
  category: "",
  odds: {},
});

const MatchForm = ({ isOpen, onClose, onSubmit, initialData, title }: MatchFormProps) => {
  const [formData, setFormData] = useState({
    lieu: "",
    type: MatchType.POULE,
    etat: MatchState.A_VENIR,
    journee: "",
    date: "",
    time: "",
    home: "",
    away: "",
    arbitres: [] as string[],
    poule: "",
    scores: { home: 0, away: 0 },
    isProlongation: false,
    isTirAuxButs: false,
    homePenalty: 0,
    awayPenalty: 0,
    halfPauseState: HalfPauseState.FIRST_HALF,
  });

  const [teams, setTeams] = useState<TeamWithPlayers[]>([]);
  const [arbitres, setArbitres] = useState<any[]>([]);
  const [poules, setPoules] = useState<any[]>([]);

  // ✅ Joueurs des deux équipes sélectionnées (directement depuis teams)
  const [homePlayers, setHomePlayers] = useState<ApiPlayer[]>([]);
  const [awayPlayers, setAwayPlayers] = useState<ApiPlayer[]>([]);

  // ✅ Section bets
  const [bets, setBets] = useState<BetFormEntry[]>([]);
  const [showBetsSection, setShowBetsSection] = useState(false);
  const [betErrors, setBetErrors] = useState<Record<string, Record<string, string>>>({});

  const [searchHomeTeam, setSearchHomeTeam] = useState("");
  const [searchAwayTeam, setSearchAwayTeam] = useState("");
  const [searchArbitre, setSearchArbitre] = useState("");

  const [showHomeDropdown, setShowHomeDropdown] = useState(false);
  const [showAwayDropdown, setShowAwayDropdown] = useState(false);
  const [showArbitreDropdown, setShowArbitreDropdown] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const homeDropdownRef = useRef<HTMLDivElement>(null);
  const awayDropdownRef = useRef<HTMLDivElement>(null);
  const arbitreDropdownRef = useRef<HTMLDivElement>(null);

  // ==================== CHARGEMENT INITIAL ====================
  useEffect(() => {
    if (isOpen) loadData();
  }, [isOpen]);

  // ==================== CLICK OUTSIDE ====================
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (homeDropdownRef.current && !homeDropdownRef.current.contains(event.target as Node))
        setShowHomeDropdown(false);
      if (awayDropdownRef.current && !awayDropdownRef.current.contains(event.target as Node))
        setShowAwayDropdown(false);
      if (arbitreDropdownRef.current && !arbitreDropdownRef.current.contains(event.target as Node))
        setShowArbitreDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ==================== CHARGEMENT DES DONNÉES ====================
  const loadData = async () => {
    try {
      const [teamsData, arbitresData, poulesData] = await Promise.all([
        teamService.getAllTeams(),
        arbitreService.getAllReferees(),
        pouleService.getAllPoules()
      ]);
      setTeams(teamsData);
      setArbitres(arbitresData);
      setPoules(poulesData);
    } catch (error) {
      console.error('Erreur chargement données:', error);
      toast.error('Erreur lors du chargement des données');
    }
  };

  // ✅ Mettre à jour les joueurs quand l'équipe home change
  useEffect(() => {
    if (formData.home) {
      const selectedTeam = teams.find(t => t.id === formData.home);
      setHomePlayers(selectedTeam?.joueurs || []);
      console.log('Joueurs domicile:', selectedTeam?.joueurs?.length || 0);
    } else {
      setHomePlayers([]);
    }
  }, [formData.home, teams]);

  // ✅ Mettre à jour les joueurs quand l'équipe away change
  useEffect(() => {
    if (formData.away) {
      const selectedTeam = teams.find(t => t.id === formData.away);
      setAwayPlayers(selectedTeam?.joueurs || []);
      console.log('Joueurs extérieur:', selectedTeam?.joueurs?.length || 0);
    } else {
      setAwayPlayers([]);
    }
  }, [formData.away, teams]);

  // ✅ Mettre à jour les bets MATCH_GOAL_SCORER quand les joueurs changent
  useEffect(() => {
    if (homePlayers.length === 0 && awayPlayers.length === 0) return;
    
    console.log('Mise à jour des bets avec joueurs:', {
      home: homePlayers.length,
      away: awayPlayers.length
    });
    
    setBets(prev => prev.map(bet => {
      if (bet.category !== CategoryName.MATCH_GOAL_SCORER) return bet;
      
      const allPlayers = [...homePlayers, ...awayPlayers];
      const newOdds: Record<string, string> = {};
      
      // Garder les valeurs existantes si possible
      allPlayers.forEach(p => {
        newOdds[p.id] = bet.odds[p.id] ?? "";
      });
      
      return { ...bet, odds: newOdds };
    }));
  }, [homePlayers, awayPlayers]);

  // ==================== INITIALISATION ÉDITION ====================
  useEffect(() => {
    if (initialData && teams.length > 0) {
      const date = initialData.date ? new Date(initialData.date) : new Date();
      const homeTeam = teams.find(t => t.id === (initialData.home?.id || initialData.home));
      const awayTeam = teams.find(t => t.id === (initialData.away?.id || initialData.away));
      
      setFormData({
        lieu: initialData.lieu || "",
        type: initialData.type || MatchType.POULE,
        etat: initialData.etat || MatchState.A_VENIR,
        journee: initialData.journee?.toString() || "",
        date: date.toISOString().split('T')[0],
        time: date.toTimeString().slice(0, 5),
        home: initialData.home?.id || initialData.home || "",
        away: initialData.away?.id || initialData.away || "",
        arbitres: initialData.arbitres?.map((a: any) => a.id || a) || [],
        poule: initialData.poule?.id || initialData.poule || "",
        scores: initialData.scores || { home: 0, away: 0 },
        isProlongation: initialData.isProlongation || false,
        isTirAuxButs: initialData.isTirAuxButs || false,
        homePenalty: initialData.homePenalty || 0,
        awayPenalty: initialData.awayPenalty || 0,
        halfPauseState: initialData.halfPauseState || HalfPauseState.FIRST_HALF,
      });
      
      if (homeTeam) {
        setSearchHomeTeam(homeTeam.name);
        setHomePlayers(homeTeam.joueurs || []);
      }
      if (awayTeam) {
        setSearchAwayTeam(awayTeam.name);
        setAwayPlayers(awayTeam.joueurs || []);
      }
    } else {
      resetForm();
    }
  }, [initialData, teams]);

  const resetForm = () => {
    setFormData({
      lieu: "", type: MatchType.POULE, etat: MatchState.A_VENIR,
      journee: "", date: "", time: "", home: "", away: "",
      arbitres: [], poule: "", scores: { home: 0, away: 0 },
      isProlongation: false, isTirAuxButs: false,
      homePenalty: 0, awayPenalty: 0, halfPauseState: HalfPauseState.FIRST_HALF,
    });
    setSearchHomeTeam(""); setSearchAwayTeam(""); setSearchArbitre("");
    setBets([]); setShowBetsSection(false);
    setHomePlayers([]); setAwayPlayers([]);
    setErrors({}); setBetErrors({});
  };

  const handleClose = () => { resetForm(); onClose(); };

  // ─── Gestion des bets ──────────────────────────────────────────────────────
  const addBet = () => setBets(prev => [...prev, createEmptyBet()]);

  const removeBet = (id: string) => {
    setBets(prev => prev.filter(b => b.id !== id));
    setBetErrors(prev => { const e = { ...prev }; delete e[id]; return e; });
  };

  const updateBetCategory = (id: string, category: CategoryName) => {
    setBets(prev => prev.map(b => {
      if (b.id !== id) return b;
      // Initialiser les odds selon la catégorie
      const fields = CATEGORY_ODDS_FIELDS[category];
      const newOdds: Record<string, string> = {};
      
      if (fields) {
        fields.forEach(f => { newOdds[f.key] = ""; });
      } else if (category === CategoryName.MATCH_GOAL_SCORER) {
        // Générer les champs avec les joueurs déjà chargés
        [...homePlayers, ...awayPlayers].forEach(p => { newOdds[p.id] = ""; });
      }
      
      return { ...b, category, odds: newOdds };
    }));
    // Clear errors for this bet
    setBetErrors(prev => { const e = { ...prev }; delete e[id]; return e; });
  };

  const updateBetOdd = (betId: string, key: string, value: string) => {
    if (value && !/^\d*\.?\d*$/.test(value)) return;
    setBets(prev => prev.map(b =>
      b.id === betId ? { ...b, odds: { ...b.odds, [key]: value } } : b
    ));
    // Clear inline error
    if (betErrors[betId]?.[key]) {
      setBetErrors(prev => ({
        ...prev,
        [betId]: { ...prev[betId], [key]: "" }
      }));
    }
  };

  // Vérifie si une catégorie est déjà utilisée dans un autre bet
  const isCategoryUsed = (cat: CategoryName, currentBetId: string) =>
    bets.some(b => b.id !== currentBetId && b.category === cat);

  // ─── Validation ───────────────────────────────────────────────────────────
  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.lieu.trim()) newErrors.lieu = "Le lieu est requis";
    if (!formData.date) newErrors.date = "La date est requise";
    if (!formData.time) newErrors.time = "L'heure est requise";
    if (!formData.home) newErrors.home = "L'équipe à domicile est requise";
    if (!formData.away) newErrors.away = "L'équipe à l'extérieur est requise";
    if (formData.home === formData.away) newErrors.away = "Les équipes doivent être différentes";
    if (formData.arbitres.length === 0) newErrors.arbitres = "Au moins un arbitre est requis";
    if (formData.type === MatchType.POULE && !formData.poule)
      newErrors.poule = "La poule est requise pour les matchs de phase de poule";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateBets = (): boolean => {
    const newBetErrors: Record<string, Record<string, string>> = {};
    let valid = true;

    bets.forEach(bet => {
      const errs: Record<string, string> = {};
      if (!bet.category) { errs._category = "Catégorie requise"; valid = false; }
      else {
        Object.entries(bet.odds).forEach(([key, val]) => {
          const num = parseFloat(val);
          if (!val || isNaN(num) || num <= 1) {
            errs[key] = "Cote > 1 requise";
            valid = false;
          }
        });
        if (Object.keys(bet.odds).length === 0) {
          errs._odds = "Aucun champ de cote disponible";
          valid = false;
        }
      }
      if (Object.keys(errs).length > 0) newBetErrors[bet.id] = errs;
    });

    setBetErrors(newBetErrors);
    return valid;
  };

  // ─── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (bets.length > 0 && !validateBets()) return;

    setLoading(true);
    try {
      const dateTime = new Date(`${formData.date}T${formData.time}`);

      // ✅ Construire le tableau bets pour le payload
      const betsPayload = bets
        .filter(b => b.category)
        .map(b => {
          const parsedOdds: Record<string, number> = {};
          Object.entries(b.odds).forEach(([k, v]) => {
            parsedOdds[k] = parseFloat(v);
          });
          return {
            category: b.category,
            odds: { odds: parsedOdds }, // ← structure attendue par le backend
          };
        });

      const submitData: any = {
        lieu: formData.lieu,
        type: formData.type,
        etat: formData.etat,
        journee: formData.journee ? parseInt(formData.journee) : undefined,
        date: dateTime.toISOString(),
        home: formData.home,
        away: formData.away,
        arbitres: formData.arbitres,
        scores: formData.etat !== MatchState.A_VENIR ? formData.scores : undefined,
        isProlongation: formData.isProlongation,
        isTirAuxButs: formData.isTirAuxButs,
        homePenalty: formData.homePenalty || undefined,
        awayPenalty: formData.awayPenalty || undefined,
        halfPauseState: formData.halfPauseState,
      };

      if (formData.type === MatchType.POULE && formData.poule)
        submitData.poule = formData.poule;

      // ✅ Ajouter les bets uniquement s'il y en a
      if (betsPayload.length > 0) submitData.bets = betsPayload;

      if (initialData?.id) await onSubmit({ ...submitData, id: initialData.id });
      else await onSubmit(submitData);

      handleClose();
      toast.success(initialData ? 'Match modifié avec succès' : 'Match créé avec succès');
    } catch (error) {
      console.error('Erreur:', error);
      toast.error('Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  // ─── Handlers équipes / arbitres ──────────────────────────────────────────
  const handleHomeTeamSelect = (team: TeamWithPlayers) => {
    console.log('Équipe domicile sélectionnée:', team.name);
    setFormData({ ...formData, home: team.id });
    setSearchHomeTeam(team.name);
    setShowHomeDropdown(false);
    // Les joueurs sont automatiquement mis à jour via le useEffect
  };

  const handleAwayTeamSelect = (team: TeamWithPlayers) => {
    console.log('Équipe extérieur sélectionnée:', team.name);
    setFormData({ ...formData, away: team.id });
    setSearchAwayTeam(team.name);
    setShowAwayDropdown(false);
    // Les joueurs sont automatiquement mis à jour via le useEffect
  };

  const handleArbitreSelect = (arbitreId: string) => {
    if (!formData.arbitres.includes(arbitreId))
      setFormData({ ...formData, arbitres: [...formData.arbitres, arbitreId] });
    setSearchArbitre(""); setShowArbitreDropdown(false);
  };

  const handleArbitreRemove = (arbitreId: string) =>
    setFormData({ ...formData, arbitres: formData.arbitres.filter(id => id !== arbitreId) });

  const filteredHomeTeams = teams.filter(t =>
    t.name.toLowerCase().includes(searchHomeTeam.toLowerCase()) && t.id !== formData.away
  );
  const filteredAwayTeams = teams.filter(t =>
    t.name.toLowerCase().includes(searchAwayTeam.toLowerCase()) && t.id !== formData.home
  );
  const filteredArbitres = arbitres.filter(a =>
    a.name.toLowerCase().includes(searchArbitre.toLowerCase())
  );

  const isPouleMatch = formData.type === MatchType.POULE;
  
  if (!isOpen) return null;

  // ─── Render d'un bet ──────────────────────────────────────────────────────
  const renderBetEntry = (bet: BetFormEntry, index: number) => {
    const errs = betErrors[bet.id] || {};
    const oddsFields = bet.category
      ? (CATEGORY_ODDS_FIELDS[bet.category] || null)
      : null;
    const isGoalScorer = bet.category === CategoryName.MATCH_GOAL_SCORER;
    const allPlayers = [...homePlayers, ...awayPlayers];

    return (
      <div key={bet.id} className="border border-gray-200 rounded-xl overflow-hidden">
        {/* Header du bet */}
        <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#006B3F] text-white text-xs flex items-center justify-center font-bold">
              {index + 1}
            </span>
            <span className="text-sm font-medium text-[#1E293B]">
              {bet.category ? getCategoryLabel(bet.category as CategoryName) : "Nouveau bet"}
            </span>
            {bet.category && (
              <span className={`text-xs px-2 py-0.5 rounded-full border ${getCategoryColor(bet.category as CategoryName)}`}>
                {bet.category}
              </span>
            )}
          </div>
          <button type="button" onClick={() => removeBet(bet.id)}
            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Choix de la catégorie */}
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-2">Catégorie</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MATCH_CATEGORIES.map(cat => {
                const isSelected = bet.category === cat;
                const isDisabled = isCategoryUsed(cat, bet.id);
                return (
                  <button key={cat} type="button"
                    disabled={isDisabled}
                    onClick={() => updateBetCategory(bet.id, cat)}
                    className={`
                      text-left px-2.5 py-2 rounded-lg border text-xs font-medium transition-all
                      ${isSelected
                        ? `${getCategoryColor(cat)} ring-2 ring-offset-1 ring-current`
                        : isDisabled
                          ? "border-gray-100 text-gray-300 cursor-not-allowed bg-gray-50"
                          : "border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50"
                      }
                    `}
                    title={isDisabled ? "Déjà ajouté" : getCategoryLabel(cat)}
                  >
                    {getCategoryLabel(cat)}
                  </button>
                );
              })}
            </div>
            {errs._category && <p className="text-red-500 text-xs mt-1">{errs._category}</p>}
          </div>

          {/* Champs d'odds — catégories fixes */}
          {oddsFields && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">
                Cotes <span className="text-gray-400 font-normal">(toutes &gt; 1)</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {oddsFields.map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs text-gray-400 mb-1">{label}</label>
                    <div className="relative">
                      <input
                        type="text" inputMode="decimal"
                        value={bet.odds[key] ?? ""}
                        onChange={e => updateBetOdd(bet.id, key, e.target.value)}
                        placeholder={placeholder}
                        className={`w-full px-3 py-2 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2
                          ${errs[key]
                            ? "border-red-300 bg-red-50 focus:border-red-400 focus:ring-red-100"
                            : "border-gray-200 focus:border-[#006B3F] focus:ring-[#006B3F]/10"
                          }`}
                      />
                      {bet.odds[key] && !errs[key] && parseFloat(bet.odds[key]) > 1 && (
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-green-500 text-xs">✓</span>
                      )}
                    </div>
                    {errs[key] && <p className="text-red-500 text-xs mt-0.5">{errs[key]}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Champs d'odds — MATCH_GOAL_SCORER avec joueurs réels */}
          {isGoalScorer && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-2">
                Cotes buteurs
                {(!formData.home || !formData.away) && (
                  <span className="text-amber-500 ml-2 font-normal">⚠ Sélectionnez d'abord les deux équipes</span>
                )}
              </label>
              
              {(!formData.home || !formData.away) ? (
                <p className="text-sm text-gray-400 text-center py-4 bg-gray-50 rounded-lg">
                  {!formData.home && !formData.away 
                    ? "Sélectionnez les deux équipes pour voir les joueurs"
                    : !formData.home 
                      ? "Sélectionnez l'équipe à domicile"
                      : "Sélectionnez l'équipe à l'extérieur"
                  }
                </p>
              ) : allPlayers.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4 bg-gray-50 rounded-lg">
                  Aucun joueur trouvé pour ces équipes
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Domicile */}
                  {homePlayers.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#006B3F] mb-2 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#006B3F] inline-block" />
                        {teams.find(t => t.id === formData.home)?.name ?? "Domicile"}
                      </p>
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {homePlayers.map(p => (
                          <div key={p.id} className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-[#006B3F]/10 flex items-center justify-center shrink-0">
                              <span className="text-[10px] font-bold text-[#006B3F]">
                                {p.firstname?.charAt(0)}{p.lastname?.charAt(0)}
                              </span>
                            </div>
                            <span className="text-xs text-gray-600 flex-1 truncate">
                              {p.firstname} {p.lastname}
                            </span>
                            <input
                              type="text" inputMode="decimal"
                              value={bet.odds[p.id] ?? ""}
                              onChange={e => updateBetOdd(bet.id, p.id, e.target.value)}
                              placeholder="ex: 3.50"
                              className={`w-20 px-2 py-1.5 rounded-lg border text-xs text-center focus:outline-none focus:ring-1
                                ${errs[p.id]
                                  ? "border-red-300 bg-red-50"
                                  : "border-gray-200 focus:border-[#006B3F] focus:ring-[#006B3F]/20"
                                }`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Extérieur */}
                  {awayPlayers.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-blue-600 mb-2 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" />
                        {teams.find(t => t.id === formData.away)?.name ?? "Extérieur"}
                      </p>
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {awayPlayers.map(p => (
                          <div key={p.id} className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                              <span className="text-[10px] font-bold text-blue-600">
                                {p.firstname?.charAt(0)}{p.lastname?.charAt(0)}
                              </span>
                            </div>
                            <span className="text-xs text-gray-600 flex-1 truncate">
                              {p.firstname} {p.lastname}
                            </span>
                            <input
                              type="text" inputMode="decimal"
                              value={bet.odds[p.id] ?? ""}
                              onChange={e => updateBetOdd(bet.id, p.id, e.target.value)}
                              placeholder="ex: 4.00"
                              className={`w-20 px-2 py-1.5 rounded-lg border text-xs text-center focus:outline-none focus:ring-1
                                ${errs[p.id]
                                  ? "border-red-300 bg-red-50"
                                  : "border-gray-200 focus:border-[#006B3F] focus:ring-[#006B3F]/20"
                                }`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {errs._odds && <p className="text-red-500 text-xs mt-1">{errs._odds}</p>}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-[#1E293B]">{title}</h2>
          <button onClick={handleClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-6">
          {/* ── Infos générales ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Lieu */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Lieu <span className="text-red-400">*</span></label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={formData.lieu}
                  onChange={e => setFormData({ ...formData, lieu: e.target.value })}
                  className={`w-full pl-9 pr-3 py-2 rounded-lg border ${errors.lieu ? 'border-red-300' : 'border-gray-200'} focus:outline-none focus:border-[#006B3F]`}
                  placeholder="Stade Municipal" />
              </div>
              {errors.lieu && <p className="text-xs text-red-500 mt-1">{errors.lieu}</p>}
            </div>

            {/* Type */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Type <span className="text-red-400">*</span></label>
              <select value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as MatchType, poule: "" })}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]">
                <option value={MatchType.POULE}>Phase de poule</option>
                <option value={MatchType.HUITIEME}>1/8 finale</option>
                <option value={MatchType.QUART}>1/4 finale</option>
                <option value={MatchType.DEMI}>1/2 finale</option>
                <option value={MatchType.FINALE}>Finale</option>
                <option value={MatchType.AMICAL}>Amical</option>
              </select>
            </div>

            {isPouleMatch && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Journée</label>
                <input type="number" value={formData.journee}
                  onChange={e => setFormData({ ...formData, journee: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
                  placeholder="1" min="1" />
              </div>
            )}

            {/* État */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">État</label>
              <select value={formData.etat}
                onChange={e => setFormData({ ...formData, etat: e.target.value as MatchState })}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]">
                <option value={MatchState.A_VENIR}>À venir</option>
                <option value={MatchState.EN_COURS}>En cours</option>
                <option value={MatchState.TERMINER}>Terminé</option>
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Date <span className="text-red-400">*</span></label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="date" value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className={`w-full pl-9 pr-3 py-2 rounded-lg border ${errors.date ? 'border-red-300' : 'border-gray-200'} focus:outline-none focus:border-[#006B3F]`} />
              </div>
              {errors.date && <p className="text-xs text-red-500 mt-1">{errors.date}</p>}
            </div>

            {/* Heure */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Heure <span className="text-red-400">*</span></label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="time" value={formData.time}
                  onChange={e => setFormData({ ...formData, time: e.target.value })}
                  className={`w-full pl-9 pr-3 py-2 rounded-lg border ${errors.time ? 'border-red-300' : 'border-gray-200'} focus:outline-none focus:border-[#006B3F]`} />
              </div>
              {errors.time && <p className="text-xs text-red-500 mt-1">{errors.time}</p>}
            </div>
          </div>

          {/* Poule */}
          {isPouleMatch && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Poule <span className="text-red-400">*</span></label>
              <select value={formData.poule}
                onChange={e => setFormData({ ...formData, poule: e.target.value })}
                className={`w-full px-3 py-2 rounded-lg border ${errors.poule ? 'border-red-300' : 'border-gray-200'} focus:outline-none focus:border-[#006B3F]`}>
                <option value="">Sélectionner une poule</option>
                {poules.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {errors.poule && <p className="text-xs text-red-500 mt-1">{errors.poule}</p>}
            </div>
          )}

          {/* ── Équipes ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Domicile */}
            <div ref={homeDropdownRef} className="relative">
              <label className="block text-xs font-medium text-gray-500 mb-1">Équipe domicile <span className="text-red-400">*</span></label>
              <div className="relative">
                <Trophy className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" placeholder="Rechercher une équipe..." value={searchHomeTeam}
                  onChange={e => { setSearchHomeTeam(e.target.value); setShowHomeDropdown(true); }}
                  onFocus={() => setShowHomeDropdown(true)}
                  className="w-full pl-9 pr-10 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
                  autoComplete="off" />
                <button type="button" onClick={() => setShowHomeDropdown(!showHomeDropdown)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1">
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
              </div>
              {showHomeDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredHomeTeams.length > 0 ? filteredHomeTeams.map(team => (
                    <button key={team.id} type="button" onClick={() => handleHomeTeamSelect(team)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#006B3F]/10 flex items-center justify-center">
                        {team.logo ? <img src={team.logo} alt={team.name} className="w-6 h-6 object-contain" />
                          : <span className="text-xs font-bold text-[#006B3F]">{team.name.charAt(0)}</span>}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{team.name}</p>
                        <p className="text-xs text-gray-500">{team.joueurs?.length || 0} joueurs</p>
                      </div>
                    </button>
                  )) : <div className="px-4 py-2 text-sm text-gray-500 text-center">Aucune équipe trouvée</div>}
                </div>
              )}
              {errors.home && <p className="text-xs text-red-500 mt-1">{errors.home}</p>}
            </div>

            {/* Extérieur */}
            <div ref={awayDropdownRef} className="relative">
              <label className="block text-xs font-medium text-gray-500 mb-1">Équipe extérieur <span className="text-red-400">*</span></label>
              <div className="relative">
                <Trophy className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" placeholder="Rechercher une équipe..." value={searchAwayTeam}
                  onChange={e => { setSearchAwayTeam(e.target.value); setShowAwayDropdown(true); }}
                  onFocus={() => setShowAwayDropdown(true)}
                  className="w-full pl-9 pr-10 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
                  autoComplete="off" />
                <button type="button" onClick={() => setShowAwayDropdown(!showAwayDropdown)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1">
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
              </div>
              {showAwayDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {filteredAwayTeams.length > 0 ? filteredAwayTeams.map(team => (
                    <button key={team.id} type="button" onClick={() => handleAwayTeamSelect(team)}
                      className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#006B3F]/10 flex items-center justify-center">
                        {team.logo ? <img src={team.logo} alt={team.name} className="w-6 h-6 object-contain" />
                          : <span className="text-xs font-bold text-[#006B3F]">{team.name.charAt(0)}</span>}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{team.name}</p>
                        <p className="text-xs text-gray-500">{team.joueurs?.length || 0} joueurs</p>
                      </div>
                    </button>
                  )) : <div className="px-4 py-2 text-sm text-gray-500 text-center">Aucune équipe trouvée</div>}
                </div>
              )}
              {errors.away && <p className="text-xs text-red-500 mt-1">{errors.away}</p>}
            </div>
          </div>

          {/* ── Arbitres ── */}
          <div ref={arbitreDropdownRef} className="relative">
            <label className="block text-xs font-medium text-gray-500 mb-1">Arbitres <span className="text-red-400">*</span></label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Rechercher des arbitres..." value={searchArbitre}
                onChange={e => { setSearchArbitre(e.target.value); setShowArbitreDropdown(true); }}
                onFocus={() => setShowArbitreDropdown(true)}
                className="w-full pl-9 pr-10 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#006B3F]"
                autoComplete="off" />
              <button type="button" onClick={() => setShowArbitreDropdown(!showArbitreDropdown)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1">
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            {formData.arbitres.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.arbitres.map(id => {
                  const a = arbitres.find(x => x.id === id);
                  return a ? (
                    <span key={id} className="inline-flex items-center gap-1 px-2 py-1 bg-[#006B3F]/10 text-[#006B3F] text-xs rounded-lg">
                      {a.name}
                      <button type="button" onClick={() => handleArbitreRemove(id)} className="ml-1 hover:text-red-600">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ) : null;
                })}
              </div>
            )}
            {showArbitreDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {filteredArbitres.length > 0 ? filteredArbitres.map(a => (
                  <button key={a.id} type="button" onClick={() => handleArbitreSelect(a.id)}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#006B3F]/10 flex items-center justify-center text-xs font-bold text-[#006B3F]">
                        {a.initiales}
                      </div>
                      <span className="text-sm">{a.name}</span>
                    </div>
                    {formData.arbitres.includes(a.id) && <span className="text-xs text-green-600">✓</span>}
                  </button>
                )) : <div className="px-4 py-2 text-sm text-gray-500 text-center">Aucun arbitre trouvé</div>}
              </div>
            )}
            {errors.arbitres && <p className="text-xs text-red-500 mt-1">{errors.arbitres}</p>}
          </div>

          {/* ── Scores ── */}
          {formData.etat !== MatchState.A_VENIR && (
            <div className="border-t border-gray-100 pt-4">
              <h3 className="text-sm font-semibold text-[#1E293B] mb-3">Scores</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Score domicile</label>
                  <input type="number" value={formData.scores.home}
                    onChange={e => setFormData({ ...formData, scores: { ...formData.scores, home: parseInt(e.target.value) || 0 } })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200" min="0" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Score extérieur</label>
                  <input type="number" value={formData.scores.away}
                    onChange={e => setFormData({ ...formData, scores: { ...formData.scores, away: parseInt(e.target.value) || 0 } })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200" min="0" />
                </div>
              </div>
              {formData.etat === MatchState.EN_COURS && (
                <div className="mt-4">
                  <label className="block text-xs font-medium text-gray-500 mb-1">État de la mi-temps</label>
                  <select value={formData.halfPauseState}
                    onChange={e => setFormData({ ...formData, halfPauseState: e.target.value as HalfPauseState })}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200">
                    <option value={HalfPauseState.FIRST_HALF}>Première mi-temps</option>
                    <option value={HalfPauseState.HALF_TIME}>Mi-temps</option>
                    <option value={HalfPauseState.SECOND_HALF}>Deuxième mi-temps</option>
                  </select>
                </div>
              )}
              <div className="mt-4 space-y-3">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={formData.isProlongation}
                    onChange={e => setFormData({ ...formData, isProlongation: e.target.checked })}
                    className="rounded border-gray-300 text-[#006B3F]" />
                  <span className="text-sm text-gray-700">Prolongation</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={formData.isTirAuxButs}
                    onChange={e => setFormData({ ...formData, isTirAuxButs: e.target.checked })}
                    className="rounded border-gray-300 text-[#006B3F]" />
                  <span className="text-sm text-gray-700">Tirs au but</span>
                </label>
                {(formData.isProlongation || formData.isTirAuxButs) && (
                  <div className="grid grid-cols-2 gap-4 mt-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Penalty domicile</label>
                      <input type="number" value={formData.homePenalty}
                        onChange={e => setFormData({ ...formData, homePenalty: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200" min="0" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Penalty extérieur</label>
                      <input type="number" value={formData.awayPenalty}
                        onChange={e => setFormData({ ...formData, awayPenalty: parseInt(e.target.value) || 0 })}
                        className="w-full px-3 py-2 rounded-lg border border-gray-200" min="0" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Section Bets ── */}
          <div className="border-t border-gray-100 pt-4">
            {/* Toggle header */}
            <button type="button" onClick={() => setShowBetsSection(s => !s)}
              className="w-full flex items-center justify-between py-2 group">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
                  <Ticket className="w-4 h-4 text-amber-600" />
                </div>
                <span className="text-sm font-semibold text-[#1E293B]">
                  Bets associés
                </span>
                {bets.length > 0 && (
                  <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 rounded-full font-medium">
                    {bets.length} bet{bets.length > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-gray-400 group-hover:text-[#006B3F] transition-colors">
                <span className="text-xs">{showBetsSection ? "Masquer" : "Afficher"}</span>
                {showBetsSection ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showBetsSection && (
              <div className="mt-3 space-y-3">
                {bets.length === 0 ? (
                  <div className="text-center py-6 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                    <Ticket className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Aucun bet ajouté</p>
                    <p className="text-xs text-gray-400 mt-1">Cliquez sur "Ajouter un bet" pour commencer</p>
                  </div>
                ) : (
                  bets.map((bet, index) => renderBetEntry(bet, index))
                )}

                {/* Bouton ajouter un bet */}
                {bets.length < MATCH_CATEGORIES.length && (
                  <button type="button" onClick={addBet}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-amber-300 text-amber-600 hover:bg-amber-50 hover:border-amber-400 transition-all text-sm font-medium">
                    <Plus className="w-4 h-4" /> Ajouter un bet
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ── Footer boutons ── */}
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <button type="button" onClick={handleClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={loading}
              className="px-4 py-2 text-sm bg-[#006B3F] text-white rounded-lg hover:bg-[#007a47] transition-colors disabled:opacity-50">
              {loading ? 'Enregistrement...' : initialData ? 'Modifier' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MatchForm;