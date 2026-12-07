// AdminTeams.tsx - Version avec useAdminToast()
import { useState, useEffect, useMemo } from "react";
import {
  Search, Plus, Edit, Trash2, Trophy, Users,
  ChevronLeft, ChevronRight, Shield, X, ArrowUp, ArrowDown,
  MoreVertical, Eye, UserPlus
} from "lucide-react";
import { LoadingData } from "@/components/ui/LoadingData";
import { usePlayers, useTeams } from "@/hooks/useAdminQueries";
import teamService from "@/api/services/teamService";
import playerService from "@/api/services/playerService";
import { TeamDisplay } from "@/data/models/Team";
import { CreateTournamentPlayerInput } from "@/data/models/Player";
import CreateTeamModal from "./components/teams/CreateTeamModal";
import EditTeamModal from "./components/teams/EditTeamModal";
import DeleteTeamModal from "./components/teams/DeleteTeamModal";
import AddTeamPlayerModal from "./components/teams/AddTeamPlayerModal";
import { useTournament } from "@/contexts/TournamentContext";
import { useAdminToast } from "@/components/ui/AdminToast"; // ✅ Import useAdminToast
import { StatCard, StatsGrid } from "@/components/admin/StatCard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ─────────────────────────── styles ─────────────────────────── */
const css = `
  .at-wrap * { font-family: var(--app-font); box-sizing: border-box; }

  /* ── table card ── */
  .at-card {
    background: #fff;
    border: 1px solid #E8EAED;
    border-radius: 14px;
    overflow: hidden;
  }

  /* ── table ── */
  .at-table { width: 100%; min-width: 900px; border-collapse: collapse; table-layout: fixed; }

  .at-thead { background: #F7F8FA; }
  .at-th {
    padding: 10px 14px;
    font-size: 10.5px; font-weight: 600;
    color: #8C919E; text-transform: uppercase; letter-spacing: 0.08em;
    border-bottom: 1px solid #E8EAED;
    white-space: nowrap; user-select: none; text-align: left;
  }
  .at-th.center { text-align: center; }
  .at-th.right { text-align: right; }
  .at-th.sortable { cursor: pointer; }
  .at-th.sortable:hover { color: #4B5260; }
  .at-th-inner { display: flex; align-items: center; gap: 4px; }
  .at-th-inner.center { justify-content: center; }
  .at-th-inner.right  { justify-content: flex-end; }

  .at-tr { transition: background 0.12s; border-bottom: 1px solid #F0F1F3; }
  .at-tr:last-child { border-bottom: none; }
  .at-tr:hover { background: #F7F8FA; }
  .at-tr.deleted { background: #FEF2F2; opacity: 0.75; }
  .at-tr.deleted:hover { background: #FEE2E2; }

  .at-td {
    padding: 11px 14px;
    font-size: 12.5px; color: #1E293B;
    vertical-align: middle;
  }
  .at-td.center { text-align: center; }
  .at-td.right  { text-align: right; }

  /* ── team cell ── */
  .at-team-cell { display: flex; align-items: center; gap: 10px; }
  .at-logo {
    width: 34px; height: 34px; flex-shrink: 0;
    border-radius: 9px; background: #F0F1F3;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden; border: 1px solid #E8EAED;
  }
  .at-logo img { width: 100%; height: 100%; object-fit: contain; }
  .at-team-name { font-size: 12.5px; font-weight: 600; color: #111318; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .at-team-name.deleted { color: #9CA3AF; text-decoration: line-through; }

  /* ── deleted badge ── */
  .at-deleted-badge {
    display: inline-flex; align-items: center; gap: 4px;
    padding: 2px 8px; border-radius: 12px;
    background: #FEE2E2; color: #DC2626;
    font-size: 10px; font-weight: 600;
  }

  /* ── action btns ── */
  .at-actions { display: flex; align-items: center; justify-content: flex-end; gap: 2px; }
  .at-btn {
    width: 28px; height: 28px; border-radius: 7px; border: none;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: background 0.12s, color 0.12s;
    background: none; color: #8C919E; flex-shrink: 0;
  }
  .at-btn:hover { background: #F0F1F3; color: #111318; }
  .at-btn.danger:hover { background: #FEE2E2; color: #dc2626; }
  .at-btn.restore:hover { background: #DCFCE7; color: #16a34a; }
  .at-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* ── stat cards ── */
  .at-statcard {
    background: #fff; border: 1px solid #E8EAED; border-radius: 12px;
    padding: 16px; display: flex; align-items: flex-start; gap: 12px;
  }
  .at-statcard__icon {
    width: 36px; height: 36px; border-radius: 9px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
  }
  .at-statcard__label { font-size: 11px; color: #8C919E; margin-bottom: 3px; }
  .at-statcard__value { font-size: 20px; font-weight: 700; color: #111318; line-height: 1; }
  .at-statcard__sub   { font-size: 11px; color: #8C919E; margin-top: 3px; }

  /* ── toolbar ── */
  .at-toolbar {
    background: #fff; border: 1px solid #E8EAED; border-radius: 12px;
    padding: 12px 16px; display: flex; align-items: center;
    justify-content: space-between; gap: 12px; flex-wrap: wrap;
  }
  .at-search-wrap { position: relative; }
  .at-search-wrap svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 13px; height: 13px; color: #8C919E; pointer-events: none; }
  .at-search {
    padding: 7px 10px 7px 30px; border-radius: 8px;
    border: 1px solid #E8EAED; font-size: 12.5px; color: #111318;
    outline: none; width: 220px; transition: border-color 0.15s, box-shadow 0.15s;
    font-family: var(--app-font);
  }
  .at-search:focus { border-color: hsl(var(--primary)); box-shadow: 0 0 0 3px rgba(0,98,58,.08); }
  .at-search::placeholder { color: #B0B4BC; }

  /* ── filter tabs ── */
  .at-filter-tabs {
    display: flex; align-items: center; gap: 4px;
    background: #F7F8FA; border-radius: 10px;
    padding: 2px;
  }
  .at-filter-tab {
    padding: 5px 12px; border-radius: 8px;
    font-size: 11.5px; font-weight: 500;
    border: none; background: none;
    cursor: pointer; transition: all 0.12s;
    color: #6B7280;
  }
  .at-filter-tab:hover { color: hsl(var(--primary)); }
  .at-filter-tab.active {
    background: #fff; color: hsl(var(--primary));
    box-shadow: 0 1px 3px rgba(0,0,0,.05);
  }

  /* ── pagination ── */
  .at-pager {
    background: #fff; border: 1px solid #E8EAED; border-radius: 12px;
    padding: 10px 16px; display: flex; align-items: center;
    justify-content: space-between; gap: 12px; flex-wrap: wrap;
  }
  .at-pager__info { font-size: 11.5px; color: #8C919E; }
  .at-pager__info b { color: #111318; font-weight: 600; }
  .at-pager__btns { display: flex; align-items: center; gap: 3px; }
  .at-page-btn {
    min-width: 28px; height: 28px; padding: 0 6px; border-radius: 7px;
    border: 1px solid #E8EAED; font-size: 12px; font-weight: 500;
    color: #4B5260; background: #fff; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.12s; font-family: var(--app-font);
  }
  .at-page-btn:hover:not(:disabled) { border-color: hsl(var(--primary)); color: hsl(var(--primary)); }
  .at-page-btn.active { background: hsl(var(--primary)); border-color: hsl(var(--primary)); color: #fff; font-weight: 700; }
  .at-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* ── header ── */
  .at-page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
  .at-page-title { font-size: 15px; font-weight: 700; color: #111318; letter-spacing: -0.02em; }
  .at-page-sub   { font-size: 11.5px; color: #8C919E; margin-top: 2px; }

  .at-btn-primary {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 8px 14px; border-radius: 9px; border: none;
    background: hsl(var(--primary)); color: #fff;
    font-size: 12.5px; font-weight: 600; cursor: pointer;
    transition: background 0.15s, box-shadow 0.15s;
    font-family: var(--app-font);
    box-shadow: 0 2px 8px rgba(0,98,58,.2);
  }
  .at-btn-primary:hover { background: hsl(var(--primary-hover)); box-shadow: 0 4px 12px rgba(0,98,58,.3); }
  .at-btn-primary svg { width: 13px; height: 13px; }

  /* ── modal ── */
  .at-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.4); display: flex; align-items: center; justify-content: center; z-index: 50; padding: 16px; backdrop-filter: blur(2px); }
  .at-modal { background: #fff; border-radius: 16px; width: 100%; max-width: 420px; padding: 20px; box-shadow: 0 20px 60px rgba(0,0,0,.15); }
  .at-modal__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
  .at-modal__title { font-size: 14px; font-weight: 700; color: #111318; }
  .at-modal__close { width: 28px; height: 28px; border-radius: 7px; border: none; background: none; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #8C919E; transition: background 0.12s; }
  .at-modal__close:hover { background: #F0F1F3; color: #111318; }
  .at-modal__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
  .at-modal__stat { background: #F7F8FA; border-radius: 9px; padding: 10px 12px; }
  .at-modal__stat-label { font-size: 10px; color: #8C919E; font-weight: 500; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.06em; }
  .at-modal__stat-value { font-size: 16px; font-weight: 700; color: #111318; }
  .at-modal__footer { display: flex; justify-content: flex-end; gap: 8px; }
  .at-modal__btn-sec {
    padding: 7px 12px; border-radius: 8px; border: 1px solid #E8EAED;
    font-size: 12px; font-weight: 500; color: #4B5260; background: #fff; cursor: pointer;
    font-family: var(--app-font); transition: background 0.12s;
  }
  .at-modal__btn-sec:hover { background: #F7F8FA; }
  .at-modal__btn-pri {
    padding: 7px 12px; border-radius: 8px; border: none;
    font-size: 12px; font-weight: 600; color: #fff; background: hsl(var(--primary)); cursor: pointer;
    font-family: var(--app-font); transition: background 0.12s;
  }
  .at-modal__btn-pri:hover { background: hsl(var(--primary-hover)); }
  .at-modal__btn-danger {
    background: #DC2626;
  }
  .at-modal__btn-danger:hover { background: #B91C1C; }

  /* ── empty ── */
  .at-empty { padding: 48px 24px; text-align: center; }
  .at-empty__icon { width: 48px; height: 48px; border-radius: 12px; background: #F0F1F3; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; }
  .at-empty__title { font-size: 13.5px; font-weight: 600; color: #111318; margin-bottom: 4px; }
  .at-empty__sub   { font-size: 12px; color: #8C919E; margin-bottom: 16px; }
`;
/* ───────────────────────── component ─────────────────────────── */
const AdminTeams = () => {
  const [search, setSearch] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTeam, setSelectedTeam] = useState<TeamDisplay | null>(null);
  const [showTeamDetails, setShowTeamDetails] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);

  const toast = useAdminToast(); // ✅ Utilisation de useAdminToast
  const { activeTournoi, activeOrganization } = useTournament();
  const effectiveTournoiId = activeTournoi?.id;
  const effectiveOrganizationId = activeTournoi?.id === effectiveTournoiId
    ? activeTournoi.organizationId || activeTournoi.organization?.id || activeOrganization?.id
    : activeOrganization?.id;

  const { data: teams = [] as TeamDisplay[], isLoading, isError, error, refetch } =
    useTeams(effectiveTournoiId, effectiveOrganizationId);
  const playersQuery = usePlayers(effectiveTournoiId, false, effectiveOrganizationId);
  const playerCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const player of playersQuery.data ?? []) {
      if (player.team?.id) counts.set(player.team.id, (counts.get(player.team.id) ?? 0) + 1);
    }
    return counts;
  }, [playersQuery.data]);

  const itemsPerPage = 8;

  const handleSort = () => setSortDir((direction) => direction === "asc" ? "desc" : "asc");
  const SortIcon = () => sortDir === "asc"
    ? <ArrowUp style={{ width: 11, height: 11, color: "hsl(var(--primary))" }} />
    : <ArrowDown style={{ width: 11, height: 11, color: "hsl(var(--primary))" }} />;

  const filteredTeams = teams
    .filter(t => {
      const query = search.trim().toLocaleLowerCase();
      return !query || [t.name, t.coach, t.commune].some((value) => value?.toLocaleLowerCase().includes(query));
    })
    .sort((a, b) => {
      const comparison = a.name.localeCompare(b.name, "fr");
      return sortDir === "asc" ? comparison : -comparison;
    });

  const totalPages = Math.ceil(filteredTeams.length / itemsPerPage);
  const paginatedTeams = filteredTeams.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [search, sortDir]);

  // ✅ Handlers avec useAdminToast
  const handleCreateTeam = async (team: {
    name: string;
    coach: string;
    commune: string;
    logo?: File;
  }) => {
    try { 
      const organizationId = effectiveOrganizationId;
      if (!organizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cette équipe.');
      }
      await teamService.createOrganizationTournamentTeam(
        organizationId,
        effectiveTournoiId,
        {
          name: team.name,
          coach: team.coach,
          commune: team.commune,
        },
        team.logo,
      );
      await refetch(); 
      toast.success('Équipe créée avec succès');
    } catch (err) { 
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la création');
      throw err; 
    }
  };

  const handleAddPlayer = async (player: CreateTournamentPlayerInput, image?: File) => {
    if (!selectedTeam) return;
    try {
      const organizationId = effectiveOrganizationId;
      if (!organizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de ce joueur.');
      }
      await playerService.createOrganizationTournamentTeamPlayer(
        organizationId,
        effectiveTournoiId,
        selectedTeam.id,
        player,
        image,
      );
      await Promise.all([playersQuery.refetch(), refetch()]);
      toast.success(`Joueur ajouté à "${selectedTeam.name}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de l’ajout du joueur');
      throw err;
    }
  };
  
  const handleUpdateTeam = async (formData: FormData) => {
    if (!selectedTeam) return;
    try { 
      const organizationId = effectiveOrganizationId;
      if (!organizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cette équipe.');
      }
      await teamService.updateOrganizationTournamentTeam(
        organizationId,
        effectiveTournoiId,
        selectedTeam.id,
        formData,
      );
      await refetch(); 
      toast.success('Équipe modifiée avec succès');
    } catch (err) { 
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la modification');
      throw err; 
    }
  };
  
  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;
    try { 
      const organizationId = effectiveOrganizationId;
      if (!organizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cette équipe.');
      }
      await teamService.deleteOrganizationTournamentTeam(
        organizationId,
        effectiveTournoiId,
        selectedTeam.id,
      );
      await refetch(); 
      toast.success(`Équipe "${selectedTeam.name}" retirée du tournoi`);
      setShowDeleteModal(false);
      setSelectedTeam(null);
    } catch (err) { 
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la suppression');
      throw err; 
    }
  };

  if (isLoading) return <LoadingData message="Chargement des équipes..." />;
  if (isError) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 400 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
          <Shield style={{ width: 22, height: 22, color: "#dc2626" }} />
        </div>
        <p style={{ fontSize: 13, color: "#dc2626", fontWeight: 500, marginBottom: 12 }}>{error?.message ?? 'Erreur chargement'}</p>
        <button className="at-btn-primary" onClick={() => refetch()}>Réessayer</button>
      </div>
    </div>
  );

  const statCards = [
    { label: "Équipes", value: teams.length, sub: "inscrites au tournoi", icon: <Trophy style={{ width: 16, height: 16, color: "hsl(var(--primary))" }} />, iconBg: "hsl(var(--sand-100))" },
    { label: "Joueurs", value: playersQuery.data?.length ?? "—", sub: "inscrits au tournoi", icon: <Users style={{ width: 16, height: 16, color: "#2563eb" }} />, iconBg: "#DBEAFE" },
  ];

  return (
    <div className="at-wrap" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{css}</style>

      {/* ── Header ── */}
      <div className="at-page-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "hsl(var(--primary))", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(0,98,58,.25)", flexShrink: 0 }}>
            <Trophy style={{ width: 18, height: 18, color: "#fff" }} />
          </div>
          <div>
            <h1 className="at-page-title">Équipes</h1>
            <p className="at-page-sub">{filteredTeams.length} / {teams.length} équipe{teams.length > 1 ? "s" : ""}</p>
          </div>
        </div>
        <button className="at-btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus /> Nouvelle équipe
        </button>
      </div>

      {/* ── Stat cards ── */}
      <StatsGrid className="sm:grid-cols-2">
        {statCards.map(({ label, value, sub, icon }) => (
          <StatCard
            key={label}
            label={label}
            value={value}
            description={sub}
            icon={icon}
            accentClassName="bg-muted"
          />
        ))}
      </StatsGrid>

      {/* ── Toolbar ── */}
      <div className="at-toolbar">
        <div className="at-search-wrap">
          <Search />
          <input
            className="at-search"
            aria-label="Rechercher une équipe"
            placeholder="Rechercher une équipe…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {playersQuery.isError && (
          <p role="alert" style={{ color: "#dc2626", fontSize: 12 }}>
            Impossible de charger le nombre de joueurs : {playersQuery.error.message}
          </p>
        )}
      </div>

      {/* ── Table or empty ── */}
      {filteredTeams.length === 0 ? (
        <div className="at-card">
          <div className="at-empty">
            <div className="at-empty__icon"><Trophy style={{ width: 22, height: 22, color: "#B0B4BC" }} /></div>
            <p className="at-empty__title">Aucune équipe trouvée</p>
            <p className="at-empty__sub">Modifiez votre recherche ou ajoutez une équipe.</p>
            <button className="at-btn-primary" onClick={() => setShowCreateModal(true)}>
              <Plus /> Nouvelle équipe
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="at-card" style={{ overflowX: "auto" }}>
            <table className="at-table">
              <colgroup>
                <col style={{ width: "34%" }} />
                <col style={{ width: "20%" }} />
                <col style={{ width: "20%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "14%" }} />
              </colgroup>
              <thead className="at-thead">
                <tr>
                  <th className="at-th sortable" onClick={handleSort}>
                    <div className="at-th-inner">Équipe <SortIcon /></div>
                  </th>
                  <th className="at-th">Entraîneur</th>
                  <th className="at-th">Commune</th>
                  <th className="at-th center"><div className="at-th-inner center">Joueurs</div></th>
                  <th className="at-th right"><div className="at-th-inner right">Actions</div></th>
                </tr>
              </thead>
              <tbody>
                {paginatedTeams.map((team) => {
                  const playerCount = playerCounts.get(team.id) ?? team.players?.length;
                  
                  return (
                    <tr key={team.id} className="at-tr">
                      <td className="at-td">
                        <div className="at-team-cell">
                          <div className="at-logo">
                            {team.logo
                              ? <img src={team.logo} alt={team.name} />
                              : <Trophy style={{ width: 14, height: 14, color: "#B0B4BC" }} />}
                          </div>
                          <div>
                            <span className="at-team-name">{team.name}</span>
                          </div>
                        </div>
                       </td>
                      <td className="at-td">{team.coach || "—"}</td>
                      <td className="at-td">{team.commune || "—"}</td>
                      <td className="at-td center">
                        <span className="at-stat">{playersQuery.isLoading ? "…" : playersQuery.isError ? "—" : playerCount ?? 0}</span>
                       </td>
                      <td className="at-td right">
                         <div className="flex justify-end">
                           <DropdownMenu>
                             <DropdownMenuTrigger asChild>
                               <button
                                 type="button"
                                 className="at-btn"
                                 aria-label={`Actions pour ${team.name}`}
                               >
                                 <MoreVertical style={{ width: 16, height: 16 }} />
                               </button>
                             </DropdownMenuTrigger>
                             <DropdownMenuContent align="end">
                               <DropdownMenuItem onSelect={() => { setSelectedTeam(team); setShowTeamDetails(true); }}>
                                 <Eye className="mr-2 h-4 w-4" />
                                 Voir l’équipe
                               </DropdownMenuItem>
                               <DropdownMenuItem onSelect={() => { setSelectedTeam(team); setShowEditModal(true); }}>
                                 <Edit className="mr-2 h-4 w-4" />
                                 Modifier l’équipe
                               </DropdownMenuItem>
                               <DropdownMenuItem onSelect={() => { setSelectedTeam(team); setShowAddPlayerModal(true); }}>
                                 <UserPlus className="mr-2 h-4 w-4" />
                                 Ajouter des joueurs
                               </DropdownMenuItem>
                               <DropdownMenuSeparator />
                               <DropdownMenuItem
                                 className="text-destructive focus:text-destructive"
                                 onSelect={() => { setSelectedTeam(team); setShowDeleteModal(true); }}
                               >
                                 <Trash2 className="mr-2 h-4 w-4" />
                                 Supprimer
                               </DropdownMenuItem>
                             </DropdownMenuContent>
                           </DropdownMenu>
                         </div>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="at-pager">
              <p className="at-pager__info">
                <b>{(currentPage - 1) * itemsPerPage + 1}</b>–<b>{Math.min(currentPage * itemsPerPage, filteredTeams.length)}</b> sur <b>{filteredTeams.length}</b> équipes
              </p>
              <div className="at-pager__btns">
                <button className="at-page-btn" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                  <ChevronLeft style={{ width: 14, height: 14 }} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let p: number;
                  if (totalPages <= 5) p = i + 1;
                  else if (currentPage <= 3) p = i + 1;
                  else if (currentPage >= totalPages - 2) p = totalPages - 4 + i;
                  else p = currentPage - 2 + i;
                  return (
                    <button key={p} className={`at-page-btn${currentPage === p ? " active" : ""}`} onClick={() => setCurrentPage(p)}>{p}</button>
                  );
                })}
                <button className="at-page-btn" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                  <ChevronRight style={{ width: 14, height: 14 }} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Modal détails ── */}
      {showTeamDetails && selectedTeam && (
        <div className="at-modal-overlay" onClick={() => setShowTeamDetails(false)}>
          <div className="at-modal" onClick={e => e.stopPropagation()}>
            <div className="at-modal__head">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "#F0F1F3", border: "1px solid #E8EAED", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                  {selectedTeam.logo
                    ? <img src={selectedTeam.logo} alt={selectedTeam.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    : <Trophy style={{ width: 18, height: 18, color: "hsl(var(--primary))" }} />}
                </div>
                <div>
                  <p className="at-modal__title">{selectedTeam.name}</p>
                </div>
              </div>
              <button className="at-modal__close" onClick={() => setShowTeamDetails(false)}><X style={{ width: 14, height: 14 }} /></button>
            </div>

            <div className="at-modal__grid">
              {[
                {
                  label: "Joueurs",
                  value: playersQuery.isLoading
                    ? "Chargement…"
                    : playersQuery.isError
                      ? "Indisponible"
                      : playerCounts.get(selectedTeam.id) ?? selectedTeam.players?.length ?? 0,
                  color: "#111318",
                },
                { label: "Entraîneur", value: selectedTeam.coach || "Non renseigné", color: "#111318" },
                { label: "Commune", value: selectedTeam.commune || "Non renseignée", color: "#111318" },
                {
                  label: "Créée le",
                  value: selectedTeam.createdAt
                    ? new Date(selectedTeam.createdAt).toLocaleDateString("fr-FR")
                    : "Non renseignée",
                  color: "#111318",
                },
              ].map(({ label, value, color }) => (
                <div className="at-modal__stat" key={label}>
                  <p className="at-modal__stat-label">{label}</p>
                  <p className="at-modal__stat-value" style={{ color }}>{value}</p>
                </div>
              ))}
            </div>

            <div className="at-modal__footer">
              <button className="at-modal__btn-sec" onClick={() => setShowTeamDetails(false)}>Fermer</button>
              <button className="at-modal__btn-pri" onClick={() => { setShowTeamDetails(false); setShowEditModal(true); }}>Modifier</button>
            </div>
          </div>
        </div>
      )}

      {/* ── CRUD Modals ── */}
      <CreateTeamModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSubmit={handleCreateTeam} />
      {selectedTeam && (
        <AddTeamPlayerModal
          isOpen={showAddPlayerModal}
          teamName={selectedTeam.name}
          onClose={() => setShowAddPlayerModal(false)}
          onSubmit={handleAddPlayer}
        />
      )}
      <EditTeamModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedTeam(null); }} onSubmit={handleUpdateTeam} team={selectedTeam} />
      <DeleteTeamModal isOpen={showDeleteModal} onClose={() => { setShowDeleteModal(false); setSelectedTeam(null); }} onConfirm={handleDeleteTeam} team={selectedTeam} />
    </div>
  );
};

export default AdminTeams;