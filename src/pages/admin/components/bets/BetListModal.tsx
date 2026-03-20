import { X, Plus, Eye, Power, Trash2, Trophy } from "lucide-react";
import { MatchDisplay } from "@/data/models/Match";
import { BetDisplay, getBetOptions, getCategoryLabel, getCategoryColor } from "@/data/models/Bet";

interface BetListModalProps {
  match: MatchDisplay;
  bets: BetDisplay[];
  loading: boolean;
  onClose: () => void;
  onCreateBet: () => void;
  onDeleteBet: (betId: string) => Promise<void>;
  onToggleState: (betId: string) => Promise<void>;
}

const BetListModal = ({
  match,
  bets,
  loading,
  onClose,
  onCreateBet,
  onDeleteBet,
  onToggleState,
}: BetListModalProps) => {
  
  const activeBets = bets.filter(b => b.isActive);
  const inactiveBets = bets.filter(b => !b.isActive);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* En-tête */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-[#1E293B]">Paris du match</h2>
              <p className="text-sm text-gray-500 mt-1">
                {match.homeName} vs {match.awayName}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Stats rapides */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-[#006B3F]">{bets.length}</p>
              <p className="text-xs text-gray-500">Total paris</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-green-600">{activeBets.length}</p>
              <p className="text-xs text-gray-500">Actifs</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-gray-600">{inactiveBets.length}</p>
              <p className="text-xs text-gray-500">Inactifs</p>
            </div>
          </div>

          {/* Bouton création */}
          <button
            onClick={onCreateBet}
            className="w-full mb-6 px-4 py-3 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <Plus className="w-4 h-4" />
            Créer un nouveau pari
          </button>

          {/* Liste des paris */}
          {loading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-[#006B3F] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-500">Chargement des paris...</p>
            </div>
          ) : bets.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun pari</h3>
              <p className="text-sm text-gray-500">
                Ce match n'a pas encore de paris. Cliquez sur "Créer un nouveau pari" pour commencer.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Paris actifs */}
              {activeBets.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    Paris actifs ({activeBets.length})
                  </h3>
                  <div className="space-y-3">
                    {activeBets.map((bet) => (
                      <BetCard
                        key={bet.id}
                        bet={bet}
                        onToggle={onToggleState}
                        onDelete={onDeleteBet}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Paris inactifs */}
              {inactiveBets.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    Paris inactifs ({inactiveBets.length})
                  </h3>
                  <div className="space-y-3 opacity-60">
                    {inactiveBets.map((bet) => (
                      <BetCard
                        key={bet.id}
                        bet={bet}
                        onToggle={onToggleState}
                        onDelete={onDeleteBet}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Sous-composant pour afficher un bet
const BetCard = ({ 
  bet, 
  onToggle, 
  onDelete 
}: { 
  bet: BetDisplay; 
  onToggle: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) => {
  const options = getBetOptions(bet);
  const categoryColor = getCategoryColor(bet.category);

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full border ${categoryColor}`}>
            {bet.categoryLabel}
          </span>
          <p className="text-xs text-gray-400 mt-1">ID: {bet.id.slice(0, 8)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggle(bet.id)}
            className={`p-1.5 rounded-lg transition-colors ${
              bet.isActive 
                ? 'bg-green-50 text-green-600 hover:bg-green-100' 
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
            title={bet.isActive ? 'Désactiver' : 'Activer'}
          >
            <Power className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(bet.id)}
            className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
            title="Supprimer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <div
            key={option.key}
            className="flex-1 min-w-[80px] p-2 bg-gray-50 rounded-lg text-center"
          >
            <p className="text-xs text-gray-500">{option.label}</p>
            <p className="text-sm font-bold text-[#006B3F]">{option.value.toFixed(2)}</p>
          </div>
        ))}
      </div>

      {bet.closedAt && (
        <p className="text-xs text-gray-400 mt-2">
          Fermé le: {new Date(bet.closedAt).toLocaleDateString('fr-FR')}
        </p>
      )}
    </div>
  );
};

export default BetListModal;