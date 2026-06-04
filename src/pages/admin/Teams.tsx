// import { useState, useEffect } from "react";
// import {
//   Search, Plus, Edit, Trash2, Trophy,
//   ChevronLeft, ChevronRight, TrendingUp, Target,
//   Shield, Award, X, ArrowUpDown, ArrowUp, ArrowDown
// } from "lucide-react";
// import toast from 'react-hot-toast';
// import { LoadingData } from "@/components/ui/LoadingData";
// import { useTeams } from "@/hooks/useAdminQueries";
// import teamService from "@/api/services/teamService";
// import { TeamDisplay } from "@/data/models/Team";
// import CreateTeamModal from "./components/teams/CreateTeamModal";
// import EditTeamModal from "./components/teams/EditTeamModal";
// import DeleteTeamModal from "./components/teams/DeleteTeamModal";

// /* ─────────────────────────── styles ─────────────────────────── */
// const css = `
//   @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=DM+Mono:wght@400;500&display=swap');

//   .at-wrap * { font-family: 'DM Sans', sans-serif; box-sizing: border-box; }

//   /* ── table card ── */
//   .at-card {
//     background: #fff;
//     border: 1px solid #E8EAED;
//     border-radius: 14px;
//     overflow: hidden;
//   }

//   /* ── table ── */
//   .at-table { width: 100%; border-collapse: collapse; table-layout: fixed; }

//   .at-thead { background: #F7F8FA; }
//   .at-th {
//     padding: 10px 14px;
//     font-size: 10.5px; font-weight: 600;
//     color: #8C919E; text-transform: uppercase; letter-spacing: 0.08em;
//     border-bottom: 1px solid #E8EAED;
//     white-space: nowrap; user-select: none;
//   }
//   .at-th.sortable { cursor: pointer; }
//   .at-th.sortable:hover { color: #4B5260; }
//   .at-th-inner { display: flex; align-items: center; gap: 4px; }
//   .at-th-inner.center { justify-content: center; }
//   .at-th-inner.right  { justify-content: flex-end; }

//   .at-tr { transition: background 0.12s; border-bottom: 1px solid #F0F1F3; }
//   .at-tr:last-child { border-bottom: none; }
//   .at-tr:hover { background: #F7F8FA; }

//   .at-td {
//     padding: 11px 14px;
//     font-size: 12.5px; color: #1E293B;
//     vertical-align: middle;
//   }
//   .at-td.center { text-align: center; }
//   .at-td.right  { text-align: right; }

//   /* ── team cell ── */
//   .at-team-cell { display: flex; align-items: center; gap: 10px; }
//   .at-logo {
//     width: 34px; height: 34px; flex-shrink: 0;
//     border-radius: 9px; background: #F0F1F3;
//     display: flex; align-items: center; justify-content: center;
//     overflow: hidden; border: 1px solid #E8EAED;
//   }
//   .at-logo img { width: 100%; height: 100%; object-fit: contain; }
//   .at-team-name { font-size: 12.5px; font-weight: 600; color: #111318; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

//   /* ── stat badges ── */
//   .at-pts {
//     display: inline-flex; align-items: center; justify-content: center;
//     min-width: 28px; height: 22px; padding: 0 6px;
//     border-radius: 6px; background: #E6F4EE;
//     font-size: 12px; font-weight: 700; color: #00623A;
//     font-family: 'DM Mono', monospace;
//   }
//   .at-stat { font-size: 12px; font-weight: 500; font-family: 'DM Mono', monospace; }
//   .at-stat.green { color: #16a34a; }
//   .at-stat.red   { color: #dc2626; }
//   .at-stat.gray  { color: #6b7280; }

//   .at-diff {
//     display: inline-flex; align-items: center; justify-content: center;
//     min-width: 36px; height: 20px; padding: 0 6px;
//     border-radius: 5px; font-size: 11px; font-weight: 600;
//     font-family: 'DM Mono', monospace;
//   }
//   .at-diff.pos { background: #dcfce7; color: #15803d; }
//   .at-diff.neg { background: #fee2e2; color: #b91c1c; }
//   .at-diff.neu { background: #f1f5f9; color: #64748b; }

//   /* ── rank badge ── */
//   .at-rank {
//     display: inline-flex; align-items: center; justify-content: center;
//     width: 22px; height: 22px; border-radius: 6px;
//     font-size: 11px; font-weight: 700; font-family: 'DM Mono', monospace;
//     color: #8C919E; background: #F0F1F3;
//   }
//   .at-rank.gold   { background: #FEF9C3; color: #A16207; }
//   .at-rank.silver { background: #F1F5F9; color: #475569; }
//   .at-rank.bronze { background: #FEF3C7; color: #92400E; }

//   /* ── form bar ── */
//   .at-form { display: flex; gap: 2px; }
//   .at-form-dot {
//     width: 7px; height: 7px; border-radius: 50%;
//   }
//   .at-form-dot.w { background: #16a34a; }
//   .at-form-dot.d { background: #d97706; }
//   .at-form-dot.l { background: #dc2626; }
//   .at-form-dot.x { background: #E8EAED; }

//   /* ── action btns ── */
//   .at-actions { display: flex; align-items: center; justify-content: flex-end; gap: 2px; }
//   .at-btn {
//     width: 28px; height: 28px; border-radius: 7px; border: none;
//     display: flex; align-items: center; justify-content: center;
//     cursor: pointer; transition: background 0.12s, color 0.12s;
//     background: none; color: #8C919E; flex-shrink: 0;
//   }
//   .at-btn:hover { background: #F0F1F3; color: #111318; }
//   .at-btn.danger:hover { background: #FEE2E2; color: #dc2626; }

//   /* ── stat cards ── */
//   .at-statcard {
//     background: #fff; border: 1px solid #E8EAED; border-radius: 12px;
//     padding: 16px; display: flex; align-items: flex-start; gap: 12px;
//   }
//   .at-statcard__icon {
//     width: 36px; height: 36px; border-radius: 9px; flex-shrink: 0;
//     display: flex; align-items: center; justify-content: center;
//   }
//   .at-statcard__label { font-size: 11px; color: #8C919E; margin-bottom: 3px; }
//   .at-statcard__value { font-size: 20px; font-weight: 700; color: #111318; line-height: 1; }
//   .at-statcard__sub   { font-size: 11px; color: #8C919E; margin-top: 3px; }

//   /* ── toolbar ── */
//   .at-toolbar {
//     background: #fff; border: 1px solid #E8EAED; border-radius: 12px;
//     padding: 12px 16px; display: flex; align-items: center;
//     justify-content: space-between; gap: 12px; flex-wrap: wrap;
//   }
//   .at-search-wrap { position: relative; }
//   .at-search-wrap svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 13px; height: 13px; color: #8C919E; pointer-events: none; }
//   .at-search {
//     padding: 7px 10px 7px 30px; border-radius: 8px;
//     border: 1px solid #E8EAED; font-size: 12.5px; color: #111318;
//     outline: none; width: 220px; transition: border-color 0.15s, box-shadow 0.15s;
//     font-family: 'DM Sans', sans-serif;
//   }
//   .at-search:focus { border-color: #00623A; box-shadow: 0 0 0 3px rgba(0,98,58,.08); }
//   .at-search::placeholder { color: #B0B4BC; }

//   .at-select {
//     padding: 7px 10px; border-radius: 8px;
//     border: 1px solid #E8EAED; font-size: 12.5px; color: #4B5260;
//     outline: none; cursor: pointer; font-family: 'DM Sans', sans-serif;
//     background: #fff; transition: border-color 0.15s;
//   }
//   .at-select:focus { border-color: #00623A; }

//   /* ── pagination ── */
//   .at-pager {
//     background: #fff; border: 1px solid #E8EAED; border-radius: 12px;
//     padding: 10px 16px; display: flex; align-items: center;
//     justify-content: space-between; gap: 12px; flex-wrap: wrap;
//   }
//   .at-pager__info { font-size: 11.5px; color: #8C919E; }
//   .at-pager__info b { color: #111318; font-weight: 600; }
//   .at-pager__btns { display: flex; align-items: center; gap: 3px; }
//   .at-page-btn {
//     min-width: 28px; height: 28px; padding: 0 6px; border-radius: 7px;
//     border: 1px solid #E8EAED; font-size: 12px; font-weight: 500;
//     color: #4B5260; background: #fff; cursor: pointer;
//     display: flex; align-items: center; justify-content: center;
//     transition: all 0.12s; font-family: 'DM Mono', monospace;
//   }
//   .at-page-btn:hover:not(:disabled) { border-color: #00623A; color: #00623A; }
//   .at-page-btn.active { background: #00623A; border-color: #00623A; color: #fff; font-weight: 700; }
//   .at-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

//   /* ── header ── */
//   .at-page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
//   .at-page-title { font-size: 15px; font-weight: 700; color: #111318; letter-spacing: -0.02em; }
//   .at-page-sub   { font-size: 11.5px; color: #8C919E; margin-top: 2px; }

//   .at-btn-primary {
//     display: inline-flex; align-items: center; gap: 6px;
//     padding: 8px 14px; border-radius: 9px; border: none;
//     background: #00623A; color: #fff;
//     font-size: 12.5px; font-weight: 600; cursor: pointer;
//     transition: background 0.15s, box-shadow 0.15s;
//     font-family: 'DM Sans', sans-serif;
//     box-shadow: 0 2px 8px rgba(0,98,58,.2);
//   }
//   .at-btn-primary:hover { background: #007B48; box-shadow: 0 4px 12px rgba(0,98,58,.3); }
//   .at-btn-primary svg { width: 13px; height: 13px; }

//   /* ── modal ── */
//   .at-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.4); display: flex; align-items: center; justify-content: center; z-index: 50; padding: 16px; backdrop-filter: blur(2px); }
//   .at-modal { background: #fff; border-radius: 16px; width: 100%; max-width: 420px; padding: 20px; box-shadow: 0 20px 60px rgba(0,0,0,.15); }
//   .at-modal__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
//   .at-modal__title { font-size: 14px; font-weight: 700; color: #111318; }
//   .at-modal__close { width: 28px; height: 28px; border-radius: 7px; border: none; background: none; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #8C919E; transition: background 0.12s; }
//   .at-modal__close:hover { background: #F0F1F3; color: #111318; }
//   .at-modal__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
//   .at-modal__stat { background: #F7F8FA; border-radius: 9px; padding: 10px 12px; }
//   .at-modal__stat-label { font-size: 10px; color: #8C919E; font-weight: 500; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.06em; }
//   .at-modal__stat-value { font-size: 16px; font-weight: 700; color: #111318; }
//   .at-modal__footer { display: flex; justify-content: flex-end; gap: 8px; }
//   .at-modal__btn-sec {
//     padding: 7px 12px; border-radius: 8px; border: 1px solid #E8EAED;
//     font-size: 12px; font-weight: 500; color: #4B5260; background: #fff; cursor: pointer;
//     font-family: 'DM Sans', sans-serif; transition: background 0.12s;
//   }
//   .at-modal__btn-sec:hover { background: #F7F8FA; }
//   .at-modal__btn-pri {
//     padding: 7px 12px; border-radius: 8px; border: none;
//     font-size: 12px; font-weight: 600; color: #fff; background: #00623A; cursor: pointer;
//     font-family: 'DM Sans', sans-serif; transition: background 0.12s;
//   }
//   .at-modal__btn-pri:hover { background: #007B48; }

//   /* ── empty ── */
//   .at-empty { padding: 48px 24px; text-align: center; }
//   .at-empty__icon { width: 48px; height: 48px; border-radius: 12px; background: #F0F1F3; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; }
//   .at-empty__title { font-size: 13.5px; font-weight: 600; color: #111318; margin-bottom: 4px; }
//   .at-empty__sub   { font-size: 12px; color: #8C919E; margin-bottom: 16px; }
// `;

// /* ─────────────────────── helpers ─────────────────────────────── */
// const rankClass = (i: number) =>
//   i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : "";

// // fake form history from match data (W/D/L) — shows last 5 placeholders
// const formDots = (team: TeamDisplay) => {
//   const w = team.victoires ?? 0;
//   const d = team.nuls ?? 0;
//   const l = team.defaites ?? 0;
//   const seq: string[] = [];
//   for (let i = 0; i < Math.min(w, 5); i++) seq.push("w");
//   for (let i = 0; i < Math.min(d, 5 - seq.length); i++) seq.push("d");
//   for (let i = 0; i < Math.min(l, 5 - seq.length); i++) seq.push("l");
//   while (seq.length < 5) seq.push("x");
//   return seq.slice(0, 5).sort(() => Math.random() - 0.5); // shuffle for visual variety
// };

// /* ───────────────────────── component ─────────────────────────── */
// const AdminTeams = () => {
//   const [search, setSearch] = useState("");
//   const [sortBy, setSortBy] = useState<"points" | "goals" | "name">("points");
//   const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
//   const [currentPage, setCurrentPage] = useState(1);
//   const [selectedTeam, setSelectedTeam] = useState<TeamDisplay | null>(null);
//   const [showTeamDetails, setShowTeamDetails] = useState(false);
//   const [showCreateModal, setShowCreateModal] = useState(false);
//   const [showEditModal, setShowEditModal] = useState(false);
//   const [showDeleteModal, setShowDeleteModal] = useState(false);

//   const { data: teams = [], isLoading, isError, error, refetch } = useTeams();
//   const [stats, setStats] = useState({
//     totalTeams: 0, totalPoints: 0, totalGoals: 0,
//     averageGoalsPerMatch: "0",
//     bestAttack: null as TeamDisplay | null,
//     bestDefense: null as TeamDisplay | null,
//   });

//   const itemsPerPage = 8;

//   useEffect(() => { setStats(teamService.calculateGlobalStats(teams)); }, [teams]);

//   const handleSort = (col: "points" | "goals" | "name") => {
//     if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc");
//     else { setSortBy(col); setSortDir("desc"); }
//   };

//   const SortIcon = ({ col }: { col: string }) => {
//     if (sortBy !== col) return <ArrowUpDown style={{ width: 11, height: 11, opacity: .4 }} />;
//     return sortDir === "asc"
//       ? <ArrowUp style={{ width: 11, height: 11, color: "#00623A" }} />
//       : <ArrowDown style={{ width: 11, height: 11, color: "#00623A" }} />;
//   };

//   const filteredTeams = teams
//     .filter(t => !search.trim() || t.name.toLowerCase().includes(search.toLowerCase()))
//     .sort((a, b) => {
//       let cmp = 0;
//       if (sortBy === "points") cmp = (b.points ?? 0) - (a.points ?? 0);
//       else if (sortBy === "goals") cmp = (b.butMarques ?? 0) - (a.butMarques ?? 0);
//       else cmp = a.name.localeCompare(b.name);
//       return sortDir === "asc" ? -cmp : cmp;
//     });

//   const totalPages = Math.ceil(filteredTeams.length / itemsPerPage);
//   const paginatedTeams = filteredTeams.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

//   useEffect(() => { setCurrentPage(1); }, [search, sortBy]);

//   const handleCreateTeam = async (formData: FormData) => {
//     try { await teamService.createTeam(formData); await refetch(); toast.success('Équipe créée !', { icon: '🎉' }); }
//     catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur création'); throw err; }
//   };
//   const handleUpdateTeam = async (formData: FormData) => {
//     if (!selectedTeam) return;
//     try { await teamService.updateTeam(selectedTeam.id, formData); await refetch(); toast.success('Équipe modifiée !', { icon: '✏️' }); }
//     catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur modification'); throw err; }
//   };
//   const handleDeleteTeam = async () => {
//     if (!selectedTeam) return;
//     try { await teamService.deleteTeam(selectedTeam.id); await refetch(); toast.success('Équipe supprimée !', { icon: '🗑️' }); }
//     catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur suppression'); throw err; }
//   };

//   if (isLoading) return <LoadingData message="Chargement des équipes..." />;
//   if (isError) return (
//     <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 400 }}>
//       <div style={{ textAlign: "center" }}>
//         <div style={{ width: 48, height: 48, borderRadius: 12, background: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
//           <Shield style={{ width: 22, height: 22, color: "#dc2626" }} />
//         </div>
//         <p style={{ fontSize: 13, color: "#dc2626", fontWeight: 500, marginBottom: 12 }}>{error?.message ?? 'Erreur chargement'}</p>
//         <button className="at-btn-primary" onClick={() => refetch()}>Réessayer</button>
//       </div>
//     </div>
//   );

//   const statCards = [
//     { label: "Équipes", value: stats.totalTeams, sub: "inscrites", icon: <Trophy style={{ width: 16, height: 16, color: "#00623A" }} />, iconBg: "#E6F4EE" },
//     { label: "Total pts", value: stats.totalPoints, sub: "cumulés", icon: <TrendingUp style={{ width: 16, height: 16, color: "#d97706" }} />, iconBg: "#FEF3C7" },
//     { label: "Total buts", value: stats.totalGoals, sub: "marqués", icon: <Target style={{ width: 16, height: 16, color: "#16a34a" }} />, iconBg: "#DCFCE7" },
//     { label: "Meilleure attaque", value: stats.bestAttack?.name ?? "N/A", sub: `${stats.bestAttack?.butMarques ?? 0} buts`, icon: <Award style={{ width: 16, height: 16, color: "#7c3aed" }} />, iconBg: "#EDE9FE" },
//   ];

//   return (
//     <div className="at-wrap" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
//       <style>{css}</style>

//       {/* ── Header ── */}
//       <div className="at-page-header">
//         <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
//           <div style={{ width: 38, height: 38, borderRadius: 10, background: "#00623A", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(0,98,58,.25)", flexShrink: 0 }}>
//             <Trophy style={{ width: 18, height: 18, color: "#fff" }} />
//           </div>
//           <div>
//             <h1 className="at-page-title">Équipes</h1>
//             <p className="at-page-sub">{filteredTeams.length} / {stats.totalTeams} équipe{stats.totalTeams > 1 ? "s" : ""}</p>
//           </div>
//         </div>
//         <button className="at-btn-primary" onClick={() => setShowCreateModal(true)}>
//           <Plus /> Nouvelle équipe
//         </button>
//       </div>

//       {/* ── Stat cards ── */}
//       <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
//         {statCards.map(({ label, value, sub, icon, iconBg }) => (
//           <div className="at-statcard" key={label}>
//             <div className="at-statcard__icon" style={{ background: iconBg }}>{icon}</div>
//             <div>
//               <p className="at-statcard__label">{label}</p>
//               <p className="at-statcard__value" style={{ fontSize: typeof value === "string" && value.length > 8 ? 13 : 20 }}>{value}</p>
//               <p className="at-statcard__sub">{sub}</p>
//             </div>
//           </div>
//         ))}
//       </div>

//       {/* ── Toolbar ── */}
//       <div className="at-toolbar">
//         <select className="at-select" value={sortBy} onChange={e => { setSortBy(e.target.value as any); setSortDir("desc"); }}>
//           <option value="points">Par points</option>
//           <option value="goals">Par buts</option>
//           <option value="name">Par nom</option>
//         </select>
//         <div className="at-search-wrap">
//           <Search />
//           <input className="at-search" placeholder="Rechercher une équipe…" value={search} onChange={e => setSearch(e.target.value)} />
//         </div>
//       </div>

//       {/* ── Table or empty ── */}
//       {filteredTeams.length === 0 ? (
//         <div className="at-card">
//           <div className="at-empty">
//             <div className="at-empty__icon"><Trophy style={{ width: 22, height: 22, color: "#B0B4BC" }} /></div>
//             <p className="at-empty__title">Aucune équipe trouvée</p>
//             <p className="at-empty__sub">Modifiez votre recherche ou ajoutez une équipe.</p>
//             <button className="at-btn-primary" onClick={() => setSearch("")}>Réinitialiser</button>
//           </div>
//         </div>
//       ) : (
//         <>
//           <div className="at-card">
//             <table className="at-table">
//               <colgroup>
//                 <col style={{ width: 36 }} />  {/* # */}
//                 <col style={{ width: "28%" }} /> {/* Team */}
//                 <col style={{ width: 52 }} />  {/* MJ */}
//                 <col style={{ width: 64 }} />  {/* Pts */}
//                 <col style={{ width: 52 }} />  {/* BP */}
//                 <col style={{ width: 52 }} />  {/* BC */}
//                 <col style={{ width: 64 }} />  {/* Diff */}
//                 <col style={{ width: 80 }} />  {/* Forme */}
//                 <col style={{ width: 88 }} />  {/* Actions */}
//               </colgroup>
//               <thead className="at-thead">
//                 <tr>
//                   <th className="at-th" style={{ paddingLeft: 16, width: 36 }}>#</th>
//                   <th className="at-th sortable" onClick={() => handleSort("name")}>
//                     <div className="at-th-inner">Équipe <SortIcon col="name" /></div>
//                   </th>
//                   <th className="at-th"><div className="at-th-inner center">MJ</div></th>
//                   <th className="at-th sortable" onClick={() => handleSort("points")}>
//                     <div className="at-th-inner center">Pts <SortIcon col="points" /></div>
//                   </th>
//                   <th className="at-th sortable" onClick={() => handleSort("goals")}>
//                     <div className="at-th-inner center">BP <SortIcon col="goals" /></div>
//                   </th>
//                   <th className="at-th"><div className="at-th-inner center">BC</div></th>
//                   <th className="at-th"><div className="at-th-inner center">Diff</div></th>
//                   <th className="at-th"><div className="at-th-inner center">Forme</div></th>
//                   <th className="at-th"><div className="at-th-inner right" style={{ paddingRight: 4 }}>Actions</div></th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {paginatedTeams.map((team, idx) => {
//                   const globalIdx = (currentPage - 1) * itemsPerPage + idx;
//                   const diff = team.difference ?? 0;
//                   return (
//                     <tr key={team.id} className="at-tr">
//                       {/* Rank */}
//                       <td className="at-td" style={{ paddingLeft: 16 }}>
//                         <span className={`at-rank ${rankClass(globalIdx)}`}>{globalIdx + 1}</span>
//                       </td>
//                       {/* Team */}
//                       <td className="at-td">
//                         <div className="at-team-cell">
//                           <div className="at-logo">
//                             {team.logo
//                               ? <img src={team.logo} alt={team.name} />
//                               : <Trophy style={{ width: 14, height: 14, color: "#B0B4BC" }} />}
//                           </div>
//                           <span className="at-team-name">{team.name}</span>
//                         </div>
//                       </td>
//                       {/* MJ */}
//                       <td className="at-td center">
//                         <span className="at-stat gray">{team.matchJoues ?? 0}</span>
//                       </td>
//                       {/* Pts */}
//                       <td className="at-td center">
//                         <span className="at-pts">{team.points ?? 0}</span>
//                       </td>
//                       {/* BP */}
//                       <td className="at-td center">
//                         <span className="at-stat green">{team.butMarques ?? 0}</span>
//                       </td>
//                       {/* BC */}
//                       <td className="at-td center">
//                         <span className="at-stat red">{team.butConcedes ?? 0}</span>
//                       </td>
//                       {/* Diff */}
//                       <td className="at-td center">
//                         <span className={`at-diff ${diff > 0 ? "pos" : diff < 0 ? "neg" : "neu"}`}>
//                           {diff > 0 ? `+${diff}` : diff}
//                         </span>
//                       </td>
//                       {/* Forme */}
//                       <td className="at-td center">
//                         <div className="at-form" style={{ justifyContent: "center" }}>
//                           {formDots(team).map((d, i) => (
//                             <span key={i} className={`at-form-dot ${d}`} title={d === "w" ? "V" : d === "d" ? "N" : d === "l" ? "D" : "—"} />
//                           ))}
//                         </div>
//                       </td>
//                       {/* Actions */}
//                       <td className="at-td right">
//                         <div className="at-actions">
//                           <button className="at-btn" title="Détails" onClick={() => { setSelectedTeam(team); setShowTeamDetails(true); }}>
//                             <Shield style={{ width: 13, height: 13 }} />
//                           </button>
//                           <button className="at-btn" title="Modifier" onClick={() => { setSelectedTeam(team); setShowEditModal(true); }}>
//                             <Edit style={{ width: 13, height: 13 }} />
//                           </button>
//                           <button className="at-btn danger" title="Supprimer" onClick={() => { setSelectedTeam(team); setShowDeleteModal(true); }}>
//                             <Trash2 style={{ width: 13, height: 13 }} />
//                           </button>
//                         </div>
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>

//           {/* Pagination */}
//           {totalPages > 1 && (
//             <div className="at-pager">
//               <p className="at-pager__info">
//                 <b>{(currentPage - 1) * itemsPerPage + 1}</b>–<b>{Math.min(currentPage * itemsPerPage, filteredTeams.length)}</b> sur <b>{filteredTeams.length}</b> équipes
//               </p>
//               <div className="at-pager__btns">
//                 <button className="at-page-btn" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
//                   <ChevronLeft style={{ width: 14, height: 14 }} />
//                 </button>
//                 {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
//                   let p: number;
//                   if (totalPages <= 5) p = i + 1;
//                   else if (currentPage <= 3) p = i + 1;
//                   else if (currentPage >= totalPages - 2) p = totalPages - 4 + i;
//                   else p = currentPage - 2 + i;
//                   return (
//                     <button key={p} className={`at-page-btn${currentPage === p ? " active" : ""}`} onClick={() => setCurrentPage(p)}>{p}</button>
//                   );
//                 })}
//                 <button className="at-page-btn" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
//                   <ChevronRight style={{ width: 14, height: 14 }} />
//                 </button>
//               </div>
//             </div>
//           )}
//         </>
//       )}

//       {/* ── Modal détails ── */}
//       {showTeamDetails && selectedTeam && (
//         <div className="at-modal-overlay" onClick={() => setShowTeamDetails(false)}>
//           <div className="at-modal" onClick={e => e.stopPropagation()}>
//             <div className="at-modal__head">
//               <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
//                 <div style={{ width: 40, height: 40, borderRadius: 10, background: "#F0F1F3", border: "1px solid #E8EAED", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
//                   {selectedTeam.logo
//                     ? <img src={selectedTeam.logo} alt={selectedTeam.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
//                     : <Trophy style={{ width: 18, height: 18, color: "#00623A" }} />}
//                 </div>
//                 <p className="at-modal__title">{selectedTeam.name}</p>
//               </div>
//               <button className="at-modal__close" onClick={() => setShowTeamDetails(false)}><X style={{ width: 14, height: 14 }} /></button>
//             </div>

//             <div className="at-modal__grid">
//               {[
//                 { label: "Matchs joués", value: selectedTeam.matchJoues ?? 0, color: "#111318" },
//                 { label: "Points", value: selectedTeam.points ?? 0, color: "#00623A" },
//                 { label: "Buts marqués", value: selectedTeam.butMarques ?? 0, color: "#16a34a" },
//                 { label: "Buts concédés", value: selectedTeam.butConcedes ?? 0, color: "#dc2626" },
//                 { label: "Différence", value: (selectedTeam.difference ?? 0) > 0 ? `+${selectedTeam.difference}` : (selectedTeam.difference ?? 0), color: (selectedTeam.difference ?? 0) >= 0 ? "#16a34a" : "#dc2626" },
//                 { label: "Victoires", value: selectedTeam.victoires ?? 0, color: "#111318" },
//               ].map(({ label, value, color }) => (
//                 <div className="at-modal__stat" key={label}>
//                   <p className="at-modal__stat-label">{label}</p>
//                   <p className="at-modal__stat-value" style={{ color }}>{value}</p>
//                 </div>
//               ))}
//             </div>

//             <div className="at-modal__footer">
//               <button className="at-modal__btn-sec" onClick={() => setShowTeamDetails(false)}>Fermer</button>
//               <button className="at-modal__btn-pri" onClick={() => { setShowTeamDetails(false); setShowEditModal(true); }}>Modifier</button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* ── CRUD Modals ── */}
//       <CreateTeamModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSubmit={handleCreateTeam} />
//       <EditTeamModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedTeam(null); }} onSubmit={handleUpdateTeam} team={selectedTeam} />
//       <DeleteTeamModal isOpen={showDeleteModal} onClose={() => { setShowDeleteModal(false); setSelectedTeam(null); }} onConfirm={handleDeleteTeam} team={selectedTeam} />
//     </div>
//   );
// };

// export default AdminTeams;


import { useState, useEffect } from "react";
import {
  Search, Plus, Edit, Trash2, Trophy,
  ChevronLeft, ChevronRight, TrendingUp, Target,
  Shield, Award, X, ArrowUpDown, ArrowUp, ArrowDown, Archive, RotateCcw
} from "lucide-react";
import toast from 'react-hot-toast';
import { LoadingData } from "@/components/ui/LoadingData";
import { useTeams } from "@/hooks/useAdminQueries";
import teamService from "@/api/services/teamService";
import { TeamDisplay } from "@/data/models/Team";
import CreateTeamModal from "./components/teams/CreateTeamModal";
import EditTeamModal from "./components/teams/EditTeamModal";
import DeleteTeamModal from "./components/teams/DeleteTeamModal";

/* ─────────────────────────── styles ─────────────────────────── */
const css = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=DM+Mono:wght@400;500&display=swap');

  .at-wrap * { font-family: 'DM Sans', sans-serif; box-sizing: border-box; }

  /* ── table card ── */
  .at-card {
    background: #fff;
    border: 1px solid #E8EAED;
    border-radius: 14px;
    overflow: hidden;
  }

  /* ── table ── */
  .at-table { width: 100%; border-collapse: collapse; table-layout: fixed; }

  .at-thead { background: #F7F8FA; }
  .at-th {
    padding: 10px 14px;
    font-size: 10.5px; font-weight: 600;
    color: #8C919E; text-transform: uppercase; letter-spacing: 0.08em;
    border-bottom: 1px solid #E8EAED;
    white-space: nowrap; user-select: none;
  }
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

  /* ── stat badges ── */
  .at-pts {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 28px; height: 22px; padding: 0 6px;
    border-radius: 6px; background: #E6F4EE;
    font-size: 12px; font-weight: 700; color: #00623A;
    font-family: 'DM Mono', monospace;
  }
  .at-stat { font-size: 12px; font-weight: 500; font-family: 'DM Mono', monospace; }
  .at-stat.green { color: #16a34a; }
  .at-stat.red   { color: #dc2626; }
  .at-stat.gray  { color: #6b7280; }
  .at-stat.deleted { color: #9CA3AF; }

  .at-diff {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 36px; height: 20px; padding: 0 6px;
    border-radius: 5px; font-size: 11px; font-weight: 600;
    font-family: 'DM Mono', monospace;
  }
  .at-diff.pos { background: #dcfce7; color: #15803d; }
  .at-diff.neg { background: #fee2e2; color: #b91c1c; }
  .at-diff.neu { background: #f1f5f9; color: #64748b; }
  .at-diff.deleted { background: #F3F4F6; color: #9CA3AF; }

  /* ── rank badge ── */
  .at-rank {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; border-radius: 6px;
    font-size: 11px; font-weight: 700; font-family: 'DM Mono', monospace;
    color: #8C919E; background: #F0F1F3;
  }
  .at-rank.gold   { background: #FEF9C3; color: #A16207; }
  .at-rank.silver { background: #F1F5F9; color: #475569; }
  .at-rank.bronze { background: #FEF3C7; color: #92400E; }
  .at-rank.deleted { background: #F3F4F6; color: #9CA3AF; }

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
    font-family: 'DM Sans', sans-serif;
  }
  .at-search:focus { border-color: #00623A; box-shadow: 0 0 0 3px rgba(0,98,58,.08); }
  .at-search::placeholder { color: #B0B4BC; }

  .at-select {
    padding: 7px 10px; border-radius: 8px;
    border: 1px solid #E8EAED; font-size: 12.5px; color: #4B5260;
    outline: none; cursor: pointer; font-family: 'DM Sans', sans-serif;
    background: #fff; transition: border-color 0.15s;
  }
  .at-select:focus { border-color: #00623A; }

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
  .at-filter-tab:hover { color: #00623A; }
  .at-filter-tab.active {
    background: #fff; color: #00623A;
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
    transition: all 0.12s; font-family: 'DM Mono', monospace;
  }
  .at-page-btn:hover:not(:disabled) { border-color: #00623A; color: #00623A; }
  .at-page-btn.active { background: #00623A; border-color: #00623A; color: #fff; font-weight: 700; }
  .at-page-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* ── header ── */
  .at-page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
  .at-page-title { font-size: 15px; font-weight: 700; color: #111318; letter-spacing: -0.02em; }
  .at-page-sub   { font-size: 11.5px; color: #8C919E; margin-top: 2px; }

  .at-btn-primary {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 8px 14px; border-radius: 9px; border: none;
    background: #00623A; color: #fff;
    font-size: 12.5px; font-weight: 600; cursor: pointer;
    transition: background 0.15s, box-shadow 0.15s;
    font-family: 'DM Sans', sans-serif;
    box-shadow: 0 2px 8px rgba(0,98,58,.2);
  }
  .at-btn-primary:hover { background: #007B48; box-shadow: 0 4px 12px rgba(0,98,58,.3); }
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
    font-family: 'DM Sans', sans-serif; transition: background 0.12s;
  }
  .at-modal__btn-sec:hover { background: #F7F8FA; }
  .at-modal__btn-pri {
    padding: 7px 12px; border-radius: 8px; border: none;
    font-size: 12px; font-weight: 600; color: #fff; background: #00623A; cursor: pointer;
    font-family: 'DM Sans', sans-serif; transition: background 0.12s;
  }
  .at-modal__btn-pri:hover { background: #007B48; }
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
const rankClass = (i: number) =>
  i === 0 ? "gold" : i === 1 ? "silver" : i === 2 ? "bronze" : "";
type FilterType = "all" | "active" | "deleted";

/* ───────────────────────── component ─────────────────────────── */
const AdminTeams = () => {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"points" | "goals" | "name">("points");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState<FilterType>("active");
  const [selectedTeam, setSelectedTeam] = useState<TeamDisplay | null>(null);
  const [showTeamDetails, setShowTeamDetails] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);

  const { data: teams = [], isLoading, isError, error, refetch } = useTeams();
  const [stats, setStats] = useState({
    totalTeams: 0, totalPoints: 0, totalGoals: 0,
    averageGoalsPerMatch: "0",
    bestAttack: null as TeamDisplay | null,
    bestDefense: null as TeamDisplay | null,
    deletedTeams: 0,
  });

  const itemsPerPage = 8;

  useEffect(() => { 
    const globalStats = teamService.calculateGlobalStats(teams);
    const deletedCount = teams.filter(t => t.deletedAt).length;
    setStats({ ...globalStats, deletedTeams: deletedCount });
  }, [teams]);

  const handleSort = (col: "points" | "goals" | "name") => {
    if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(col); setSortDir("desc"); }
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortBy !== col) return <ArrowUpDown style={{ width: 11, height: 11, opacity: .4 }} />;
    return sortDir === "asc"
      ? <ArrowUp style={{ width: 11, height: 11, color: "#00623A" }} />
      : <ArrowDown style={{ width: 11, height: 11, color: "#00623A" }} />;
  };

  const filteredTeams = teams
    .filter(t => {
      // Filtre par statut (supprimé ou non)
      if (filterType === "active") return !t.deletedAt;
      if (filterType === "deleted") return !!t.deletedAt;
      return true;
    })
    .filter(t => !search.trim() || t.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      let cmp = 0;
      if (sortBy === "points") cmp = (b.points ?? 0) - (a.points ?? 0);
      else if (sortBy === "goals") cmp = (b.butMarques ?? 0) - (a.butMarques ?? 0);
      else cmp = a.name.localeCompare(b.name);
      return sortDir === "asc" ? -cmp : cmp;
    });

  const totalPages = Math.ceil(filteredTeams.length / itemsPerPage);
  const paginatedTeams = filteredTeams.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => { setCurrentPage(1); }, [search, sortBy, filterType]);

  const handleCreateTeam = async (formData: FormData) => {
    try { await teamService.createTeam(formData); await refetch(); toast.success('Équipe créée !', { icon: '🎉' }); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur création'); throw err; }
  };
  
  const handleUpdateTeam = async (formData: FormData) => {
    if (!selectedTeam) return;
    try { await teamService.updateTeam(selectedTeam.id, formData); await refetch(); toast.success('Équipe modifiée !', { icon: '✏️' }); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur modification'); throw err; }
  };
  
  const handleDeleteTeam = async () => {
    if (!selectedTeam) return;
    try { await teamService.deleteTeam(selectedTeam.id); await refetch(); toast.success('Équipe supprimée !', { icon: '🗑️' }); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur suppression'); throw err; }
  };

  const handleRestoreTeam = async () => {
    if (!selectedTeam) return;
    try { 
      await teamService.restoreTeam(selectedTeam.id); 
      await refetch(); 
      toast.success('Équipe restaurée !', { icon: '♻️' });
      setShowRestoreModal(false);
      setSelectedTeam(null);
    }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Erreur restauration'); throw err; }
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
    { label: "Équipes", value: stats.totalTeams, sub: "inscrites", icon: <Trophy style={{ width: 16, height: 16, color: "#00623A" }} />, iconBg: "#E6F4EE" },
    { label: "Total pts", value: stats.totalPoints, sub: "cumulés", icon: <TrendingUp style={{ width: 16, height: 16, color: "#d97706" }} />, iconBg: "#FEF3C7" },
    { label: "Total buts", value: stats.totalGoals, sub: "marqués", icon: <Target style={{ width: 16, height: 16, color: "#16a34a" }} />, iconBg: "#DCFCE7" },
    { label: "Supprimées", value: stats.deletedTeams, sub: "équipes archivées", icon: <Archive style={{ width: 16, height: 16, color: "#DC2626" }} />, iconBg: "#FEE2E2" },
  ];

  return (
    <div className="at-wrap" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{css}</style>

      {/* ── Header ── */}
      <div className="at-page-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "#00623A", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(0,98,58,.25)", flexShrink: 0 }}>
            <Trophy style={{ width: 18, height: 18, color: "#fff" }} />
          </div>
          <div>
            <h1 className="at-page-title">Équipes</h1>
            <p className="at-page-sub">{filteredTeams.length} / {filterType === "deleted" ? stats.deletedTeams : stats.totalTeams} équipe{stats.totalTeams > 1 ? "s" : ""}</p>
          </div>
        </div>
        <button className="at-btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus /> Nouvelle équipe
        </button>
      </div>

      {/* ── Stat cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
        {statCards.map(({ label, value, sub, icon, iconBg }) => (
          <div className="at-statcard" key={label}>
            <div className="at-statcard__icon" style={{ background: iconBg }}>{icon}</div>
            <div>
              <p className="at-statcard__label">{label}</p>
              <p className="at-statcard__value" style={{ fontSize: typeof value === "string" && value.length > 8 ? 13 : 20 }}>{value}</p>
              <p className="at-statcard__sub">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className="at-toolbar">
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div className="at-filter-tabs">
            <button 
              className={`at-filter-tab ${filterType === "all" ? "active" : ""}`}
              onClick={() => setFilterType("all")}
            >
              Toutes
            </button>
            <button 
              className={`at-filter-tab ${filterType === "active" ? "active" : ""}`}
              onClick={() => setFilterType("active")}
            >
              Actives
            </button>
            <button 
              className={`at-filter-tab ${filterType === "deleted" ? "active" : ""}`}
              onClick={() => setFilterType("deleted")}
            >
              Supprimées
            </button>
          </div>
          <select className="at-select" value={sortBy} onChange={e => { setSortBy(e.target.value as any); setSortDir("desc"); }}>
            <option value="points">Par points</option>
            <option value="goals">Par buts</option>
            <option value="name">Par nom</option>
          </select>
        </div>
        <div className="at-search-wrap">
          <Search />
          <input className="at-search" placeholder="Rechercher une équipe…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* ── Table or empty ── */}
      {filteredTeams.length === 0 ? (
        <div className="at-card">
          <div className="at-empty">
            <div className="at-empty__icon"><Trophy style={{ width: 22, height: 22, color: "#B0B4BC" }} /></div>
            <p className="at-empty__title">
              {filterType === "deleted" ? "Aucune équipe supprimée" : "Aucune équipe trouvée"}
            </p>
            <p className="at-empty__sub">
              {filterType === "deleted" 
                ? "Aucune équipe n'a été supprimée pour le moment."
                : "Modifiez votre recherche ou ajoutez une équipe."}
            </p>
            {filterType !== "deleted" && (
              <button className="at-btn-primary" onClick={() => setShowCreateModal(true)}>
                <Plus /> Nouvelle équipe
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="at-card">
            <table className="at-table">
              <colgroup>
                <col style={{ width: 36 }} />  {/* # */}
                <col style={{ width: "32%" }} /> {/* Team */}
                <col style={{ width: 52 }} />  {/* MJ */}
                <col style={{ width: 64 }} />  {/* Pts */}
                <col style={{ width: 52 }} />  {/* BP */}
                <col style={{ width: 52 }} />  {/* BC */}
                <col style={{ width: 64 }} />  {/* Diff */}
                <col style={{ width: 88 }} />  {/* Actions */}
              </colgroup>
              <thead className="at-thead">
                <tr>
                  <th className="at-th" style={{ paddingLeft: 16, width: 36 }}>#</th>
                  <th className="at-th sortable" onClick={() => handleSort("name")}>
                    <div className="at-th-inner">Équipe <SortIcon col="name" /></div>
                  </th>
                  <th className="at-th"><div className="at-th-inner center">MJ</div></th>
                  <th className="at-th sortable" onClick={() => handleSort("points")}>
                    <div className="at-th-inner center">Pts <SortIcon col="points" /></div>
                  </th>
                  <th className="at-th sortable" onClick={() => handleSort("goals")}>
                    <div className="at-th-inner center">BP <SortIcon col="goals" /></div>
                  </th>
                  <th className="at-th"><div className="at-th-inner center">BC</div></th>
                  <th className="at-th"><div className="at-th-inner center">Diff</div></th>
                  <th className="at-th"><div className="at-th-inner right" style={{ paddingRight: 4 }}>Actions</div></th>
                </tr>
              </thead>
              <tbody>
                {paginatedTeams.map((team, idx) => {
                  const globalIdx = (currentPage - 1) * itemsPerPage + idx;
                  const diff = team.difference ?? 0;
                  const isDeleted = !!team.deletedAt;
                  
                  return (
                    <tr key={team.id} className={`at-tr ${isDeleted ? "deleted" : ""}`}>
                      {/* Rank */}
                      <td className="at-td" style={{ paddingLeft: 16 }}>
                        <span className={`at-rank ${rankClass(globalIdx)} ${isDeleted ? "deleted" : ""}`}>
                          {globalIdx + 1}
                        </span>
                       </td>
                      {/* Team */}
                      <td className="at-td">
                        <div className="at-team-cell">
                          <div className="at-logo">
                            {team.logo
                              ? <img src={team.logo} alt={team.name} />
                              : <Trophy style={{ width: 14, height: 14, color: "#B0B4BC" }} />}
                          </div>
                          <div>
                            <span className={`at-team-name ${isDeleted ? "deleted" : ""}`}>{team.name}</span>
                            {isDeleted && (
                              <div className="at-deleted-badge" style={{ marginTop: 4 }}>
                                <Archive style={{ width: 10, height: 10 }} /> Supprimée
                              </div>
                            )}
                          </div>
                        </div>
                       </td>
                      {/* MJ */}
                      <td className="at-td center">
                        <span className={`at-stat gray ${isDeleted ? "deleted" : ""}`}>{team.matchJoues ?? 0}</span>
                       </td>
                      {/* Pts */}
                      <td className="at-td center">
                        <span className={`at-pts ${isDeleted ? "deleted" : ""}`}>{team.points ?? 0}</span>
                       </td>
                      {/* BP */}
                      <td className="at-td center">
                        <span className={`at-stat green ${isDeleted ? "deleted" : ""}`}>{team.butMarques ?? 0}</span>
                       </td>
                      {/* BC */}
                      <td className="at-td center">
                        <span className={`at-stat red ${isDeleted ? "deleted" : ""}`}>{team.butConcedes ?? 0}</span>
                       </td>
                      {/* Diff */}
                      <td className="at-td center">
                        <span className={`at-diff ${diff > 0 ? "pos" : diff < 0 ? "neg" : "neu"} ${isDeleted ? "deleted" : ""}`}>
                          {diff > 0 ? `+${diff}` : diff}
                        </span>
                       </td>
                      {/* Actions */}
                      <td className="at-td right">
                        <div className="at-actions">
                          <button className="at-btn" title="Détails" onClick={() => { setSelectedTeam(team); setShowTeamDetails(true); }}>
                            <Shield style={{ width: 13, height: 13 }} />
                          </button>
                          {!isDeleted ? (
                            <>
                              <button className="at-btn" title="Modifier" onClick={() => { setSelectedTeam(team); setShowEditModal(true); }}>
                                <Edit style={{ width: 13, height: 13 }} />
                              </button>
                              <button className="at-btn danger" title="Supprimer" onClick={() => { setSelectedTeam(team); setShowDeleteModal(true); }}>
                                <Trash2 style={{ width: 13, height: 13 }} />
                              </button>
                            </>
                          ) : (
                            <button className="at-btn restore" title="Restaurer" onClick={() => { setSelectedTeam(team); setShowRestoreModal(true); }}>
                              <RotateCcw style={{ width: 13, height: 13 }} />
                            </button>
                          )}
                        </div>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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
                    : <Trophy style={{ width: 18, height: 18, color: "#00623A" }} />}
                </div>
                <div>
                  <p className="at-modal__title">{selectedTeam.name}</p>
                  {selectedTeam.deletedAt && (
                    <p className="at-deleted-badge" style={{ marginTop: 4 }}>Supprimée le {new Date(selectedTeam.deletedAt).toLocaleDateString('fr-FR')}</p>
                  )}
                </div>
              </div>
              <button className="at-modal__close" onClick={() => setShowTeamDetails(false)}><X style={{ width: 14, height: 14 }} /></button>
            </div>

            <div className="at-modal__grid">
              {[
                { label: "Matchs joués", value: selectedTeam.matchJoues ?? 0, color: "#111318" },
                { label: "Points", value: selectedTeam.points ?? 0, color: "#00623A" },
                { label: "Buts marqués", value: selectedTeam.butMarques ?? 0, color: "#16a34a" },
                { label: "Buts concédés", value: selectedTeam.butConcedes ?? 0, color: "#dc2626" },
                { label: "Différence", value: (selectedTeam.difference ?? 0) > 0 ? `+${selectedTeam.difference}` : (selectedTeam.difference ?? 0), color: (selectedTeam.difference ?? 0) >= 0 ? "#16a34a" : "#dc2626" },
                { label: "Victoires", value: selectedTeam.victoires ?? 0, color: "#111318" },
              ].map(({ label, value, color }) => (
                <div className="at-modal__stat" key={label}>
                  <p className="at-modal__stat-label">{label}</p>
                  <p className="at-modal__stat-value" style={{ color }}>{value}</p>
                </div>
              ))}
            </div>

            <div className="at-modal__footer">
              <button className="at-modal__btn-sec" onClick={() => setShowTeamDetails(false)}>Fermer</button>
              {!selectedTeam.deletedAt ? (
                <button className="at-modal__btn-pri" onClick={() => { setShowTeamDetails(false); setShowEditModal(true); }}>Modifier</button>
              ) : (
                <button className="at-modal__btn-pri at-modal__btn-danger" onClick={() => { setShowTeamDetails(false); setShowRestoreModal(true); }}>Restaurer</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal restauration ── */}
      {showRestoreModal && selectedTeam && (
        <div className="at-modal-overlay" onClick={() => setShowRestoreModal(false)}>
          <div className="at-modal" onClick={e => e.stopPropagation()}>
            <div className="at-modal__head">
              <p className="at-modal__title">Restaurer l'équipe</p>
              <button className="at-modal__close" onClick={() => setShowRestoreModal(false)}><X style={{ width: 14, height: 14 }} /></button>
            </div>
            <p style={{ fontSize: 13, color: "#4B5260", marginBottom: 20 }}>
              Êtes-vous sûr de vouloir restaurer <strong>{selectedTeam.name}</strong> ?
              L'équipe réapparaîtra dans la liste des équipes actives.
            </p>
            <div className="at-modal__footer">
              <button className="at-modal__btn-sec" onClick={() => setShowRestoreModal(false)}>Annuler</button>
              <button className="at-modal__btn-pri" onClick={handleRestoreTeam}>Restaurer</button>
            </div>
          </div>
        </div>
      )}

      {/* ── CRUD Modals ── */}
      <CreateTeamModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} onSubmit={handleCreateTeam} />
      <EditTeamModal isOpen={showEditModal} onClose={() => { setShowEditModal(false); setSelectedTeam(null); }} onSubmit={handleUpdateTeam} team={selectedTeam} />
      <DeleteTeamModal isOpen={showDeleteModal} onClose={() => { setShowDeleteModal(false); setSelectedTeam(null); }} onConfirm={handleDeleteTeam} team={selectedTeam} />
    </div>
  );
};

export default AdminTeams;