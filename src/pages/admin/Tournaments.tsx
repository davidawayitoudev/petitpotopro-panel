// pages/admin/AdminTournois.tsx
import { useState, useEffect } from "react";
import { 
  Plus, Edit, Trash2, MoreVertical, Trophy, Calendar, Users,
  Search, Loader, AlertCircle, MapPin, Clock, Target, Award,
  ChevronDown, ChevronUp, Eye, TrendingUp, Star
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { useTournament } from "@/contexts/TournamentContext";
import { getTournamentPath } from "@/lib/tournamentRoutes";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

// Services & Types
import tournoiService from "@/api/services/tournoiService";
import tournoiBetService from "@/api/services/tournoiBetService";
import mvpService from "@/api/services/mvpService";
import { Tournoi, TournoiDisplay } from "@/data/models/Tournoi";
import { TournoiBet, TournoiBetDisplay, TOURNOI_BET_CATEGORIES } from "@/data/models/TournoiBet";
import { MVPStats, MVPDisplay } from "@/data/models/MVP";

// Composants CRUD
import CreateTournoiDialog from "./components/tournois/CreateTournoiDialog";
import DeleteTournoiModal from "./components/tournois/DeleteTournoiModal";
import EditTournoiDialog from "./components/tournois/EditTournoiDialog";
import CreateTournoiBetDialog from "./components/tournois/CreateTournoiBetDialog";
import DeleteTournoiBetModal from "./components/tournois/DeleteTournoiBetModal";
import EditTournoiBetDialog from "./components/tournois/EditTournoiBetDialog";
import MVPLeaderboard from "./components/tournois/MVPLeaderboard";
import MVPVotesList from "./components/tournois/MVPVotesListe";

const TournamentLogo = ({ name, logo }: { name: string; logo?: string | null }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logo]);

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10">
      {logo && !failed ? (
        <img
          src={logo}
          alt={`Logo de ${name}`}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Trophy className="h-8 w-8 text-primary" />
      )}
    </div>
  );
};

const AdminTournois = () => {
  const navigate = useNavigate();
  const { selectTournoi, organizations } = useTournament();

  // États pour les tournois
  const [tournois, setTournois] = useState<TournoiDisplay[]>([]);
  const [filteredTournois, setFilteredTournois] = useState<TournoiDisplay[]>([]);
  const [loadingTournois, setLoadingTournois] = useState(true);
  const [errorTournois, setErrorTournois] = useState<string | null>(null);
  const [searchTournois, setSearchTournois] = useState("");

  // États pour les bets
  const [bets, setBets] = useState<TournoiBetDisplay[]>([]);
  const [filteredBets, setFilteredBets] = useState<TournoiBetDisplay[]>([]);
  const [loadingBets, setLoadingBets] = useState(true);
  const [errorBets, setErrorBets] = useState<string | null>(null);
  const [searchBets, setSearchBets] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // États pour MVP
  const [mvpVotes, setMvpVotes] = useState<MVPDisplay[]>([]);
  const [mvpStats, setMvpStats] = useState<MVPStats | null>(null);
  const [loadingMVP, setLoadingMVP] = useState(true);
  const [errorMVP, setErrorMVP] = useState<string | null>(null);

  // États pour les modals (tournois)
  const [selectedTournoi, setSelectedTournoi] = useState<TournoiDisplay | null>(null);
  const [showCreateTournoiDialog, setShowCreateTournoiDialog] = useState(false);
  const [showEditTournoiDialog, setShowEditTournoiDialog] = useState(false);
  const [showDeleteTournoiModal, setShowDeleteTournoiModal] = useState(false);

  // États pour les modals (bets)
  const [selectedBet, setSelectedBet] = useState<TournoiBetDisplay | null>(null);
  const [showCreateBetDialog, setShowCreateBetDialog] = useState(false);
  const [showEditBetDialog, setShowEditBetDialog] = useState(false);
  const [showDeleteBetModal, setShowDeleteBetModal] = useState(false);

  // Onglet actif
  const [activeTab, setActiveTab] = useState("tournois");

  // Charger les données
  useEffect(() => {
    loadTournois();
    loadBets();
    loadMVPData();
  }, []);

  // Filtrer les tournois
  useEffect(() => {
    if (searchTournois) {
      const filtered = tournois.filter(t => 
        t.name.toLowerCase().includes(searchTournois.toLowerCase()) ||
        t.editionName?.toLowerCase().includes(searchTournois.toLowerCase()) ||
        t.editionDisplay.toLowerCase().includes(searchTournois.toLowerCase())
      );
      setFilteredTournois(filtered);
    } else {
      setFilteredTournois(tournois);
    }
  }, [searchTournois, tournois]);

  // Filtrer les bets
  useEffect(() => {
    let filtered = bets;
    
    // Filtre par recherche
    if (searchBets) {
      filtered = filtered.filter(b => 
        b.competitionDisplay.toLowerCase().includes(searchBets.toLowerCase()) ||
        b.categoryLabel.toLowerCase().includes(searchBets.toLowerCase())
      );
    }
    
    // Filtre par catégorie
    if (selectedCategory !== "all") {
      filtered = filtered.filter(b => b.category === selectedCategory);
    }
    
    setFilteredBets(filtered);
  }, [searchBets, selectedCategory, bets]);

  const loadTournois = async () => {
    setLoadingTournois(true);
    setErrorTournois(null);
    try {
      const data = await tournoiService.getAllTournois();
      const formatted = data.map(t => tournoiService.formatForDisplay(t));
      setTournois(formatted);
    } catch (err) {
      setErrorTournois("Erreur lors du chargement des tournois");
      console.error(err);
    } finally {
      setLoadingTournois(false);
    }
  };

  const loadBets = async () => {
    setLoadingBets(true);
    setErrorBets(null);
    try {
      const data = await tournoiBetService.getAllTournoiBets();
      const formatted = await tournoiBetService.formatManyForDisplay(data);
      setBets(formatted);
    } catch (err) {
      setErrorBets("Erreur lors du chargement des paris");
      console.error(err);
    } finally {
      setLoadingBets(false);
    }
  };

  const loadMVPData = async () => {
    setLoadingMVP(true);
    setErrorMVP(null);
    try {
      const data = await mvpService.getAllMVPs();
      const formattedVotes = mvpService.formatManyForDisplay(data);
      const stats = mvpService.calculateMVPStats(data);
      setMvpVotes(formattedVotes);
      setMvpStats(stats);
    } catch (err) {
      setErrorMVP("Erreur lors du chargement des données MVP");
      console.error(err);
    } finally {
      setLoadingMVP(false);
    }
  };

  const handleDeleteVote = async (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce vote ?')) {
      try {
        await mvpService.deleteMVP(id);
        await loadMVPData(); // Recharger les données
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
      }
    }
  };

  // Handlers pour les modals (tournois)
  const handleEditTournoi = (tournoi: TournoiDisplay) => {
    setSelectedTournoi(tournoi);
    setShowEditTournoiDialog(true);
  };

  const handleDeleteTournoi = (tournoi: TournoiDisplay) => {
    setSelectedTournoi(tournoi);
    setShowDeleteTournoiModal(true);
  };

  const handleCreateTournoiSuccess = () => {
    loadTournois();
    setShowCreateTournoiDialog(false);
  };

  const handleEditTournoiSuccess = () => {
    loadTournois();
    setShowEditTournoiDialog(false);
    setSelectedTournoi(null);
  };

  const handleDeleteTournoiSuccess = () => {
    loadTournois();
    setShowDeleteTournoiModal(false);
    setSelectedTournoi(null);
  };

  // Handlers pour les modals (bets)
  const handleEditBet = (bet: TournoiBetDisplay) => {
    setSelectedBet(bet);
    setShowEditBetDialog(true);
  };

  const handleDeleteBet = (bet: TournoiBetDisplay) => {
    setSelectedBet(bet);
    setShowDeleteBetModal(true);
  };

  const handleCreateBetSuccess = () => {
    loadBets();
    setShowCreateBetDialog(false);
  };

  const handleEditBetSuccess = () => {
    loadBets();
    setShowEditBetDialog(false);
    setSelectedBet(null);
  };

  const handleDeleteBetSuccess = () => {
    loadBets();
    setShowDeleteBetModal(false);
    setSelectedBet(null);
  };

  // Statistiques
  const stats = {
    totalTournois: tournois.length,
    totalBets: bets.length,
    totalMVPVotes: mvpVotes.length,
    betsByCategory: bets.reduce((acc, bet) => {
      acc[bet.category] = (acc[bet.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  };

  return (
    <div className="space-y-6 p-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Gestion des Tournois & Paris</h1>
          <p className="text-sm text-gray-500 mt-1">
            {stats.totalTournois} tournoi{stats.totalTournois > 1 ? 's' : ''} • {stats.totalBets} pari{stats.totalBets > 1 ? 's' : ''} associés • {stats.totalMVPVotes} vote{stats.totalMVPVotes > 1 ? 's' : ''} MVP
          </p>
        </div>
      </div>

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Total tournois</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.totalTournois}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">Total paris</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.totalBets}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">🏆 Vainqueur</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.betsByCategory['COMPETITION_WINNER'] || 0}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">⚽ Meilleur buteur</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.betsByCategory['COMPETITION_TOP_SCORER'] || 0}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <p className="text-sm text-gray-500 mb-1">⭐ Votes MVP</p>
          <p className="text-2xl font-bold text-[#1E293B]">{stats.totalMVPVotes}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-gray-100/50 p-1 flex flex-wrap">
          <TabsTrigger value="tournois" className="data-[state=active]:bg-white">
            <Trophy className="w-4 h-4 mr-2" />
            Tournois
          </TabsTrigger>
          <TabsTrigger value="bets" className="data-[state=active]:bg-white">
            <Target className="w-4 h-4 mr-2" />
            Paris associés
          </TabsTrigger>
          <TabsTrigger value="mvp_votes" className="data-[state=active]:bg-white">
            <Award className="w-4 h-4 mr-2" />
            Votes MVP
          </TabsTrigger>
          <TabsTrigger value="mvp_ranking" className="data-[state=active]:bg-white">
            <TrendingUp className="w-4 h-4 mr-2" />
            Classement MVP
          </TabsTrigger>
        </TabsList>

        {/* Onglet Tournois */}
        <TabsContent value="tournois" className="space-y-6">
          {/* Barre d'actions et recherche */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <Button onClick={() => setShowCreateTournoiDialog(true)} className="bg-primary text-white">
                <Plus className="w-4 h-4 mr-2" />
                Nouveau tournoi
              </Button>
              
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input 
                  placeholder="Rechercher un tournoi..." 
                  className="pl-9"
                  value={searchTournois}
                  onChange={(e) => setSearchTournois(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Liste des tournois */}
          {loadingTournois ? (
            <div className="flex justify-center py-12">
              <Loader className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : errorTournois ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 font-medium">{errorTournois}</p>
              <Button onClick={loadTournois} className="mt-4 bg-primary text-white">
                Réessayer
              </Button>
            </div>
          ) : filteredTournois.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun tournoi trouvé</h3>
              <p className="text-sm text-gray-500 mb-6">
                {searchTournois ? "Aucun tournoi ne correspond à votre recherche." : "Commencez par créer votre premier tournoi."}
              </p>
              {searchTournois ? (
                <Button onClick={() => setSearchTournois("")} variant="outline">
                  Effacer la recherche
                </Button>
              ) : (
                <Button onClick={() => setShowCreateTournoiDialog(true)} className="bg-primary text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  Créer un tournoi
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredTournois.map((tournoi) => (
                <div key={tournoi.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <TournamentLogo name={tournoi.name} logo={tournoi.logoUrl ?? tournoi.logo} />
                      
                      {/* Infos */}
                      <div>
                        <h3 className="font-bold text-lg text-[#1E293B]">{tournoi.editionDisplay}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          {tournoi.annee && (
                            <Badge variant="outline" className="bg-primary/5 text-xs">
                              {tournoi.annee.toString()}
                            </Badge>
                          )}
                          <span className="text-xs text-gray-400">
                            Créé le {format(new Date(tournoi.createdAt), 'dd MMM yyyy', { locale: fr })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            selectTournoi(tournoi);
                            navigate(getTournamentPath(tournoi, organizations));
                          }}
                        >
                          <Trophy className="w-4 h-4 mr-2 text-primary" />
                          Gérer le tournoi
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEditTournoi(tournoi)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-red-500"
                          onClick={() => handleDeleteTournoi(tournoi)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Statistiques */}
                  <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Édition {tournoi.edition || 1}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">{tournoi.editionName || 'Édition standard'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {bets.filter(b => b.competition?.id === tournoi.id).length} pari(s)
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Onglet Paris associés */}
        <TabsContent value="bets" className="space-y-6">
          {/* Barre d'actions et filtres */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <Button onClick={() => setShowCreateBetDialog(true)} className="bg-primary text-white">
                <Plus className="w-4 h-4 mr-2" />
                Nouveau pari
              </Button>
              
              <div className="flex items-center gap-3">
                {/* Filtre par catégorie */}
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="all">Toutes catégories</option>
                  {TOURNOI_BET_CATEGORIES.map(cat => (
                    <option key={cat.value} value={cat.value}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
                
                {/* Recherche */}
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input 
                    placeholder="Rechercher..." 
                    className="pl-9"
                    value={searchBets}
                    onChange={(e) => setSearchBets(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Liste des bets */}
          {loadingBets ? (
            <div className="flex justify-center py-12">
              <Loader className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : errorBets ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 font-medium">{errorBets}</p>
              <Button onClick={loadBets} className="mt-4 bg-primary text-white">
                Réessayer
              </Button>
            </div>
          ) : filteredBets.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-[#1E293B] mb-2">Aucun pari trouvé</h3>
              <p className="text-sm text-gray-500 mb-6">
                {searchBets || selectedCategory !== "all" 
                  ? "Aucun pari ne correspond aux filtres." 
                  : "Commencez par créer un pari pour un tournoi."}
              </p>
              {(searchBets || selectedCategory !== "all") ? (
                <Button 
                  onClick={() => {
                    setSearchBets("");
                    setSelectedCategory("all");
                  }} 
                  variant="outline"
                >
                  Effacer les filtres
                </Button>
              ) : (
                <Button onClick={() => setShowCreateBetDialog(true)} className="bg-primary text-white">
                  <Plus className="w-4 h-4 mr-2" />
                  Créer un pari
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredBets.map((bet) => (
                <div key={bet.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      {/* Icône catégorie */}
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">
                        {bet.categoryIcon || '🎯'}
                      </div>
                      
                      {/* Infos */}
                      <div>
                        <h3 className="font-bold text-lg text-[#1E293B]">{bet.categoryLabel}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <Badge variant="outline" className="bg-primary/5 text-xs">
                            {bet.competitionDisplay}
                          </Badge>
                          <span className="text-xs text-gray-400">
                            {bet.oddsCount} option(s)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditBet(bet)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-red-500"
                          onClick={() => handleDeleteBet(bet)}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Supprimer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Détails des cotes */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-sm text-gray-500 mb-2">Cotes disponibles :</p>
                    <div className="flex flex-wrap gap-2">
                      {bet.oddsWithNames && Object.entries(bet.oddsWithNames).map(([key, item]) => (
                        <Badge 
                          key={key} 
                          variant="outline" 
                          className="bg-gray-50 px-3 py-1.5 flex items-center gap-1"
                        >
                          {item.type === 'player' && '👤'}
                          {item.type === 'team' && '🏆'}
                          <span className="font-medium">{item.name}:</span>
                          <span className="font-bold text-primary ml-1">{item.value}</span>
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Onglet Votes MVP */}
        <TabsContent value="mvp_votes" className="space-y-6">
          <MVPVotesList 
            votes={mvpVotes}
            loading={loadingMVP}
            error={errorMVP}
            onDelete={handleDeleteVote}
          />
        </TabsContent>

        {/* Onglet Classement MVP */}
        <TabsContent value="mvp_ranking" className="space-y-6">
          <MVPLeaderboard 
            stats={mvpStats} 
            loading={loadingMVP} 
            error={errorMVP} 
          />
        </TabsContent>
      </Tabs>

      {/* Modals CRUD Tournois */}
      <CreateTournoiDialog
        isOpen={showCreateTournoiDialog}
        onClose={() => setShowCreateTournoiDialog(false)}
        onSuccess={handleCreateTournoiSuccess}
      />

      <EditTournoiDialog
        isOpen={showEditTournoiDialog}
        onClose={() => {
          setShowEditTournoiDialog(false);
          setSelectedTournoi(null);
        }}
        onSuccess={handleEditTournoiSuccess}
        tournoi={selectedTournoi}
      />

      <DeleteTournoiModal
        isOpen={showDeleteTournoiModal}
        onClose={() => {
          setShowDeleteTournoiModal(false);
          setSelectedTournoi(null);
        }}
        onSuccess={handleDeleteTournoiSuccess}
        tournoi={selectedTournoi}
      />

      {/* Modals CRUD Bets */}
      <CreateTournoiBetDialog
        isOpen={showCreateBetDialog}
        onClose={() => setShowCreateBetDialog(false)}
        onSuccess={handleCreateBetSuccess}
        tournois={tournois}
      />

      <EditTournoiBetDialog
        isOpen={showEditBetDialog}
        onClose={() => {
          setShowEditBetDialog(false);
          setSelectedBet(null);
        }}
        onSuccess={handleEditBetSuccess}
        bet={selectedBet}
        tournois={tournois}
      />

      <DeleteTournoiBetModal
        isOpen={showDeleteBetModal}
        onClose={() => {
          setShowDeleteBetModal(false);
          setSelectedBet(null);
        }}
        onSuccess={handleDeleteBetSuccess}
        bet={selectedBet}
      />
    </div>
  );
};

export default AdminTournois;