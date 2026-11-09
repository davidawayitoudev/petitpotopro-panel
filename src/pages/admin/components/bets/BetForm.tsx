// components/bets/BetFormModal.tsx
import { useState, useEffect } from "react";
import { X, Plus, Trash2, Ticket, AlertCircle } from "lucide-react";
import { MatchDisplay } from "@/data/models/Match";
import { CategoryName, getCategoryLabel, getCategoryColor } from "@/data/models/Bet";
import { CreateBetDTO } from "@/data/models/Bet";
import { toast } from "sonner";

// Configuration des champs d'odds par catégorie
interface OddsFieldConfig {
  key: string;
  label: string;
  placeholder: string;
}

const CATEGORY_ODDS_FIELDS: Record<string, OddsFieldConfig[]> = {
  [CategoryName.MATCH_RESULT]: [
    { key: "V1", label: "Victoire Domicile (1)", placeholder: "ex: 2.10" },
    { key: "X", label: "Match Nul (X)", placeholder: "ex: 3.20" },
    { key: "V2", label: "Victoire Extérieur (2)", placeholder: "ex: 3.50" },
  ],
  [CategoryName.FIRST_HALF_RESULT]: [
    { key: "V1", label: "1ère mi-temps Domicile", placeholder: "ex: 2.40" },
    { key: "X", label: "1ère mi-temps Nul", placeholder: "ex: 2.80" },
    { key: "V2", label: "1ère mi-temps Extérieur", placeholder: "ex: 4.00" },
  ],
  [CategoryName.SECOND_HALF_RESULT]: [
    { key: "V1", label: "2ème mi-temps Domicile", placeholder: "ex: 2.30" },
    { key: "X", label: "2ème mi-temps Nul", placeholder: "ex: 2.70" },
    { key: "V2", label: "2ème mi-temps Extérieur", placeholder: "ex: 3.80" },
  ],
  [CategoryName.BOTH_TEAMS_SCORE]: [
    { key: "OUI", label: "Les deux équipes marquent (OUI)", placeholder: "ex: 1.70" },
    { key: "NON", label: "Les deux équipes marquent (NON)", placeholder: "ex: 2.05" },
  ],
  [CategoryName.MATCH_TEAM_QUALIFY]: [
    { key: "home", label: "Équipe Domicile se qualifie", placeholder: "ex: 1.60" },
    { key: "away", label: "Équipe Extérieure se qualifie", placeholder: "ex: 2.40" },
  ],
  [CategoryName.YELLOW_CARD]: [
    { key: "over_0.5", label: "Au moins 1 carton jaune (OUI)", placeholder: "ex: 1.40" },
    { key: "under_0.5", label: "Aucun carton jaune (NON)", placeholder: "ex: 2.80" },
    { key: "OUI", label: "Au moins 1 carton jaune (OUI)", placeholder: "ex: 1.40" },
    { key: "NON", label: "Aucun carton jaune (NON)", placeholder: "ex: 2.80" },
  ],
  [CategoryName.RED_CARD]: [
    { key: "over_0.5", label: "Au moins 1 carton rouge (OUI)", placeholder: "ex: 2.20" },
    { key: "under_0.5", label: "Aucun carton rouge (NON)", placeholder: "ex: 1.60" },
    { key: "OUI", label: "Au moins 1 carton rouge (OUI)", placeholder: "ex: 2.20" },
    { key: "NON", label: "Aucun carton rouge (NON)", placeholder: "ex: 1.60" },
  ],
  [CategoryName.MATCH_GOAL_SCORER]: [], // Géré dynamiquement
};

// Catégories disponibles pour un match
const AVAILABLE_CATEGORIES: CategoryName[] = [
  CategoryName.MATCH_RESULT,
  CategoryName.BOTH_TEAMS_SCORE,
  CategoryName.MATCH_GOAL_SCORER,
  CategoryName.MATCH_TEAM_QUALIFY,
  CategoryName.FIRST_HALF_RESULT,
  CategoryName.SECOND_HALF_RESULT,
  CategoryName.YELLOW_CARD,
  CategoryName.RED_CARD,
];

interface BetFormEntry {
  id: string;
  category: CategoryName | "";
  odds: Record<string, string>;
}

interface BetFormModalProps {
  isOpen: boolean;
  match: MatchDisplay;
  onClose: () => void;
  onSubmit: (bets: CreateBetDTO[]) => Promise<void>;
}

const BetFormModal = ({ isOpen, match, onClose, onSubmit }: BetFormModalProps) => {
  const [bets, setBets] = useState<BetFormEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});

  // Récupérer les joueurs des équipes (pour MATCH_GOAL_SCORER)
  const homePlayers = (match.home as any)?.joueurs || [];
  const awayPlayers = (match.away as any)?.joueurs || [];
  const allPlayers = [...homePlayers, ...awayPlayers];

  // Initialiser avec un bet vide
  useEffect(() => {
    if (isOpen && bets.length === 0) {
      addBet();
    }
  }, [isOpen]);

  const addBet = () => {
    setBets(prev => [...prev, {
      id: Math.random().toString(36).slice(2),
      category: "",
      odds: {},
    }]);
  };

  const removeBet = (id: string) => {
    if (bets.length > 1) {
      setBets(prev => prev.filter(b => b.id !== id));
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[id];
        return newErrors;
      });
    }
  };

  const updateBetCategory = (id: string, category: CategoryName) => {
    setBets(prev => prev.map(bet => {
      if (bet.id !== id) return bet;

      // Initialiser les odds selon la catégorie
      let newOdds: Record<string, string> = {};

      if (category === CategoryName.MATCH_GOAL_SCORER) {
        // Pour les buteurs, créer un champ par joueur
        allPlayers.forEach(player => {
          newOdds[player.id] = "";
        });
      } else {
        const fields = CATEGORY_ODDS_FIELDS[category];
        if (fields) {
          fields.forEach(f => {
            newOdds[f.key] = "";
          });
        }
      }

      return { ...bet, category, odds: newOdds };
    }));

    // Effacer les erreurs pour ce bet
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[id];
      return newErrors;
    });
  };

  const updateBetOdd = (betId: string, key: string, value: string) => {
    // Validation : seulement les nombres décimaux
    if (value && !/^\d*\.?\d*$/.test(value)) return;

    setBets(prev => prev.map(bet =>
      bet.id === betId
        ? { ...bet, odds: { ...bet.odds, [key]: value } }
        : bet
    ));

    // Effacer l'erreur pour ce champ
    if (errors[betId]?.[key]) {
      setErrors(prev => ({
        ...prev,
        [betId]: { ...prev[betId], [key]: "" }
      }));
    }
  };

  const validateBets = (): boolean => {
    const newErrors: Record<string, Record<string, string>> = {};
    let isValid = true;

    bets.forEach(bet => {
      const betErrors: Record<string, string> = {};

      if (!bet.category) {
        betErrors._category = "Catégorie requise";
        isValid = false;
      } else {
        // Vérifier chaque cote
        Object.entries(bet.odds).forEach(([key, value]) => {
          if (!value || value.trim() === "") {
            betErrors[key] = "Cote requise";
            isValid = false;
          } else {
            const num = parseFloat(value);
            if (isNaN(num) || num <= 1) {
              betErrors[key] = "Doit être > 1";
              isValid = false;
            }
          }
        });

        if (Object.keys(bet.odds).length === 0) {
          betErrors._odds = "Aucune cote définie";
          isValid = false;
        }
      }

      if (Object.keys(betErrors).length > 0) {
        newErrors[bet.id] = betErrors;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateBets()) {
      toast.error("Veuillez corriger les erreurs dans les bets");
      return;
    }

    setLoading(true);
    try {
      // Convertir les bets du formulaire en CreateBetDTO
      const betsToCreate: CreateBetDTO[] = bets
        .filter(bet => bet.category)
        .map(bet => {
          const parsedOdds: Record<string, number> = {};
          Object.entries(bet.odds).forEach(([key, value]) => {
            parsedOdds[key] = parseFloat(value);
          });

          return {
            category: bet.category as CategoryName,
            matchId: match.id,
            odds: parsedOdds,
          };
        });

      await onSubmit(betsToCreate);
      onClose();
    } catch (error) {
      console.error("Erreur création bets:", error);
      toast.error("Erreur lors de la création des bets");
    } finally {
      setLoading(false);
    }
  };

  const renderBetFields = (bet: BetFormEntry) => {
    const betErrors = errors[bet.id] || {};
    const isGoalScorer = bet.category === CategoryName.MATCH_GOAL_SCORER;

    if (!bet.category) {
      return (
        <div className="p-4 text-center text-gray-400">
          Sélectionnez une catégorie pour configurer les cotes
        </div>
      );
    }

    if (isGoalScorer) {
      if (allPlayers.length === 0) {
        return (
          <div className="p-4 bg-amber-50 rounded-lg text-amber-600 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            Aucun joueur trouvé pour ce match
          </div>
        );
      }

      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Joueurs domicile */}
          {homePlayers.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[hsl(var(--primary))] mb-2">
                {match.homeName}
              </p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {homePlayers.map(player => (
                  <div key={player.id} className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 flex-1">
                      {player.firstname} {player.lastname}
                    </span>
                    <input
                      type="text"
                      value={bet.odds[player.id] || ""}
                      onChange={(e) => updateBetOdd(bet.id, player.id, e.target.value)}
                      placeholder="Cote"
                      className={`w-20 px-2 py-1 text-xs rounded-lg border text-center
                        ${betErrors[player.id] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Joueurs extérieur */}
          {awayPlayers.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-blue-600 mb-2">
                {match.awayName}
              </p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {awayPlayers.map(player => (
                  <div key={player.id} className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 flex-1">
                      {player.firstname} {player.lastname}
                    </span>
                    <input
                      type="text"
                      value={bet.odds[player.id] || ""}
                      onChange={(e) => updateBetOdd(bet.id, player.id, e.target.value)}
                      placeholder="Cote"
                      className={`w-20 px-2 py-1 text-xs rounded-lg border text-center
                        ${betErrors[player.id] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Catégories avec champs fixes
    const fields = CATEGORY_ODDS_FIELDS[bet.category];
    if (!fields) return null;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {fields.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="block text-xs text-gray-500 mb-1">{label}</label>
            <input
              type="text"
              value={bet.odds[key] || ""}
              onChange={(e) => updateBetOdd(bet.id, key, e.target.value)}
              placeholder={placeholder}
              className={`w-full px-3 py-2 rounded-lg border text-sm
                ${betErrors[key] ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
            />
            {betErrors[key] && (
              <p className="text-red-500 text-xs mt-1">{betErrors[key]}</p>
            )}
          </div>
        ))}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#1E293B]">
                Créer des bets
              </h2>
              <p className="text-sm text-gray-500">
                {match.homeName} vs {match.awayName}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Liste des bets */}
          {bets.map((bet, index) => (
            <div key={bet.id} className="border border-gray-200 rounded-xl overflow-hidden">
              {/* Header du bet */}
              <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs flex items-center justify-center font-bold">
                    {index + 1}
                  </span>
                  <select
                    value={bet.category}
                    onChange={(e) => updateBetCategory(bet.id, e.target.value as CategoryName)}
                    className="text-sm font-medium bg-transparent border-none focus:ring-0 p-0"
                  >
                    <option value="">Sélectionner une catégorie</option>
                    {AVAILABLE_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>
                        {getCategoryLabel(cat)}
                      </option>
                    ))}
                  </select>
                  {bet.category && (
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${getCategoryColor(bet.category)}`}>
                      {bet.category}
                    </span>
                  )}
                </div>
                {bets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBet(bet.id)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Corps du bet */}
              <div className="p-4">
                {errors[bet.id]?._category && (
                  <p className="text-red-500 text-xs mb-3">{errors[bet.id]._category}</p>
                )}
                {renderBetFields(bet)}
                {errors[bet.id]?._odds && (
                  <p className="text-red-500 text-xs mt-3">{errors[bet.id]._odds}</p>
                )}
              </div>
            </div>
          ))}

          {/* Bouton ajouter un bet */}
          {bets.length < AVAILABLE_CATEGORIES.length && (
            <button
              type="button"
              onClick={addBet}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-amber-300 text-amber-600 hover:bg-amber-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Ajouter un bet
            </button>
          )}

          {/* Footer */}
          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || bets.length === 0}
              className="px-4 py-2 text-sm bg-[hsl(var(--primary))] text-white rounded-lg hover:bg-[hsl(var(--primary-hover))] disabled:opacity-50"
            >
              {loading ? "Création..." : `Créer ${bets.length} bet${bets.length > 1 ? 's' : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BetFormModal;