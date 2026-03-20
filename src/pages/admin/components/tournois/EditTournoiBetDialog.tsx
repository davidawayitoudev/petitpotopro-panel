// pages/admin/components/tournois/EditTournoiBetDialog.tsx
import { useState, useEffect } from "react";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Plus, X, Target, Search } from "lucide-react";
import { toast } from "sonner";
import tournoiBetService from "@/api/services/tournoiBetService";
import playerService from "@/api/services/playerService";
import teamService from "@/api/services/teamService";
import { TournoiDisplay } from "@/data/models/Tournoi";
import { TournoiBetDisplay, TOURNOI_BET_CATEGORIES, TournoiBetCategory } from "@/data/models/TournoiBet";
import { PlayerDisplay } from "@/data/models/Player";
import { TeamDisplay } from "@/data/models/Team";

interface EditTournoiBetDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  bet: TournoiBetDisplay | null;
  tournois: TournoiDisplay[];
}

interface OddsItem {
  entityId: string;
  entityName: string;
  value: number;
}

const EditTournoiBetDialog = ({ isOpen, onClose, onSuccess, bet, tournois }: EditTournoiBetDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [loadingEntities, setLoadingEntities] = useState(false);
  const [category, setCategory] = useState<TournoiBetCategory | ''>('');
  const [competitionId, setCompetitionId] = useState("");
  const [odds, setOdds] = useState<OddsItem[]>([]);
  
  // États pour les listes déroulantes
  const [players, setPlayers] = useState<PlayerDisplay[]>([]);
  const [teams, setTeams] = useState<TeamDisplay[]>([]);
  const [searchEntity, setSearchEntity] = useState("");

  // Charger les joueurs ou équipes selon la catégorie
  useEffect(() => {
    if (category) {
      loadEntities();
    }
  }, [category]);

  // Initialiser le formulaire quand le bet change
  useEffect(() => {
    if (bet) {
      setCategory(bet.category as TournoiBetCategory);
      setCompetitionId(bet.competition?.id || "");
      
      // Convertir l'objet odds en tableau avec noms
      const loadOddsWithNames = async () => {
        await tournoiBetService.initializeCaches();
        
        const isPlayerCategory = bet.category === 'COMPETITION_TOP_SCORER' || bet.category === 'COMPETITION_TOP_ASSIST';
        const isTeamCategory = bet.category === 'COMPETITION_WINNER';
        
        const oddsArray: OddsItem[] = Object.entries(bet.odds).map(([key, value]) => {
          let entityName = key;
          if (isPlayerCategory) {
            entityName = tournoiBetService.getPlayerName(key);
          } else if (isTeamCategory) {
            entityName = tournoiBetService.getTeamName(key);
          }
          
          return {
            entityId: key,
            entityName,
            value: Number(value),
          };
        });
        
        setOdds(oddsArray);
      };
      
      loadOddsWithNames();
    }
  }, [bet]);

  const loadEntities = async () => {
    setLoadingEntities(true);
    try {
      if (category === 'COMPETITION_TOP_SCORER' || category === 'COMPETITION_TOP_ASSIST') {
        const playersData = await playerService.getAllPlayers();
        setPlayers(playersData);
      } else if (category === 'COMPETITION_WINNER') {
        const teamsData = await teamService.getAllTeams();
        setTeams(teamsData);
      }
    } catch (error) {
      console.error('Erreur chargement entités:', error);
      toast.error("Erreur lors du chargement des entités");
    } finally {
      setLoadingEntities(false);
    }
  };

  const handleAddOdds = () => {
    setOdds([...odds, { entityId: "", entityName: "", value: 0 }]);
  };

  const handleRemoveOdds = (index: number) => {
    setOdds(odds.filter((_, i) => i !== index));
  };

  const handleEntitySelect = (index: number, entityId: string, entityName: string) => {
    const newOdds = [...odds];
    newOdds[index].entityId = entityId;
    newOdds[index].entityName = entityName;
    setOdds(newOdds);
  };

  const handleValueChange = (index: number, value: number) => {
    const newOdds = [...odds];
    newOdds[index].value = value;
    setOdds(newOdds);
  };

  const validateForm = () => {
    if (!category) {
      toast.error("Veuillez sélectionner une catégorie");
      return false;
    }
    if (!competitionId) {
      toast.error("Veuillez sélectionner un tournoi");
      return false;
    }
    
    for (const item of odds) {
      if (!item.entityId) {
        toast.error("Veuillez sélectionner une entité pour chaque cote");
        return false;
      }
      if (item.value <= 0) {
        toast.error("Toutes les cotes doivent être supérieures à 0");
        return false;
      }
    }
    
    return true;
  };

  const handleSubmit = async () => {
    if (!bet || !validateForm()) return;

    setLoading(true);
    try {
      const oddsObject: Record<string, number> = {};
      odds.forEach(item => {
        oddsObject[item.entityId] = item.value;
      });

      await tournoiBetService.updateTournoiBet(bet.id, {
        category: category as TournoiBetCategory,
        competitionId,
        odds: oddsObject,
      });
      
      toast.success("Pari modifié avec succès");
      onSuccess();
    } catch (error) {
      toast.error("Erreur lors de la modification du pari");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les entités par recherche
  const filteredEntities = () => {
    if (category === 'COMPETITION_TOP_SCORER' || category === 'COMPETITION_TOP_ASSIST') {
      return players.filter(p => 
        `${p.lastname} ${p.firstname}`.toLowerCase().includes(searchEntity.toLowerCase()) ||
        p.firstname?.toLowerCase().includes(searchEntity.toLowerCase()) ||
        p.lastname?.toLowerCase().includes(searchEntity.toLowerCase())
      );
    } else if (category === 'COMPETITION_WINNER') {
      return teams.filter(t => 
        t.name.toLowerCase().includes(searchEntity.toLowerCase())
      );
    }
    return [];
  };

  const getEntityDisplayName = (entity: PlayerDisplay | TeamDisplay): string => {
    if ('firstname' in entity) {
      const player = entity as PlayerDisplay;
      return `${player.lastname} ${player.firstname}`;
    } else {
      const team = entity as TeamDisplay;
      return team.name;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-primary" />
            Modifier le pari
          </DialogTitle>
          <DialogDescription>
            Modifiez les informations du pari pour tournoi.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
          {/* Catégorie */}
          <div className="space-y-2">
            <Label htmlFor="category">Catégorie *</Label>
            <Select value={category} onValueChange={(value) => setCategory(value as TournoiBetCategory)}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une catégorie" />
              </SelectTrigger>
              <SelectContent>
                {TOURNOI_BET_CATEGORIES.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.icon} {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tournoi */}
          <div className="space-y-2">
            <Label htmlFor="tournoi">Tournoi *</Label>
            <Select value={competitionId} onValueChange={setCompetitionId}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un tournoi" />
              </SelectTrigger>
              <SelectContent>
                {tournois.map(tournoi => (
                  <SelectItem key={tournoi.id} value={tournoi.id}>
                    {tournoi.editionDisplay}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Cotes */}
          {category && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Cotes *</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddOdds}
                  className="h-8"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Ajouter une cote
                </Button>
              </div>

              {/* Barre de recherche pour les entités */}
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Rechercher une entité..."
                  className="pl-8"
                  value={searchEntity}
                  onChange={(e) => setSearchEntity(e.target.value)}
                />
              </div>

              {odds.map((item, index) => (
                <div key={index} className="space-y-2 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Option {index + 1}</span>
                    {odds.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveOdds(index)}
                        className="h-6 w-6 text-red-500 hover:bg-red-50"
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <Select
                        value={item.entityId}
                        onValueChange={(value) => {
                          const entity = category === 'COMPETITION_TOP_SCORER' || category === 'COMPETITION_TOP_ASSIST'
                            ? players.find(p => p.id === value)
                            : teams.find(t => t.id === value);
                          if (entity) {
                            handleEntitySelect(index, value, getEntityDisplayName(entity));
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner une entité">
                            {item.entityName || "Sélectionner..."}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {loadingEntities ? (
                            <div className="p-2 text-center text-gray-500">Chargement...</div>
                          ) : filteredEntities().length === 0 ? (
                            <div className="p-2 text-center text-gray-500">Aucune entité trouvée</div>
                          ) : (
                            filteredEntities().map(entity => {
                              const displayName = getEntityDisplayName(entity);
                              const icon = category === 'COMPETITION_TOP_SCORER' || category === 'COMPETITION_TOP_ASSIST' ? '👤' : '🏆';
                              return (
                                <SelectItem key={entity.id} value={entity.id}>
                                  <span className="flex items-center gap-2">
                                    <span>{icon}</span>
                                    <span>{displayName}</span>
                                  </span>
                                </SelectItem>
                              );
                            })
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24">
                      <Input
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="Cote"
                        value={item.value || ''}
                        onChange={(e) => handleValueChange(index, parseFloat(e.target.value) || 0)}
                      />
                    </div>
                  </div>
                </div>
              ))}

              <p className="text-xs text-gray-500 mt-1">
                Sélectionnez les équipes ou joueurs et attribuez-leur une cote
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !category}>
            {loading ? "Modification..." : "Modifier le pari"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditTournoiBetDialog;