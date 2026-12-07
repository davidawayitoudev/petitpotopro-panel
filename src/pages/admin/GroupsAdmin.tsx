// AdminGroups.tsx
import { useState, useEffect } from "react";
import {
  Plus, Edit2, Trash2, Users, Shield,
  ChevronRight, AlertTriangle, Search, Trophy,
  TrendingUp, TrendingDown, Minus, Loader
} from "lucide-react";
import { LoadingData } from "@/components/ui/LoadingData";
import { PouleDisplay, ClassementEntry } from "@/data/models/Poule";
import { Match, MatchState } from "@/data/models/Match";
import { Team } from "@/data/models/Team";
import DeletePouleModal from "./components/poules/DeletePouleModal";
import PouleForm from "./components/poules/PouleForm";
import {
  usePoules,
  useCreatePoule,
  useUpdatePoule,
  useDeletePoule,
  useGenerateTournamentGroups,
} from "@/hooks/useGroups";
import { useTournament } from "@/contexts/TournamentContext";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { can } from "@/auth/permissions";
import { useAdminToast } from "@/components/ui/AdminToast";
import { StatCard, StatsGrid } from "@/components/admin/StatCard";

/* ══════════════════════════════════════════
   PALETTE
══════════════════════════════════════════ */
const PALETTE = ["hsl(var(--primary))", "#FF9F43", "#EA5455", "#00CFE8", "#1E9FF2"];

/* ══════════════════════════════════════════
   CLASSEMENT DEPUIS LES STATS API
   Utilise : butMarques, butConcedes, matchJoues, points
   directement sur chaque objet Team retourné par l'API
══════════════════════════════════════════ */

// Ajoutez cette fonction en haut du fichier, après les imports
const extractLetter = (name: string): string => {
  if (!name) return '';
  
  // Nettoyer le nom : enlever les espaces superflus
  const cleanName = name.trim().toUpperCase();
  
  // Chercher une lettre unique (A-Z) qui pourrait être l'identifiant de la poule
  // Patterns possibles : "POULE A", "A", "GROUPE A", "POULE A - Groupe 1", etc.
  
  // 1. Si le nom est une seule lettre (ex: "A", "B", "C")
  if (/^[A-Z]$/.test(cleanName)) {
    return cleanName;
  }
  
  // 2. Chercher une lettre après "POULE" ou "GROUPE"
  const match = cleanName.match(/(?:POULE|GROUPE)\s*([A-Z])/i);
  if (match) {
    return match[1];
  }
  
  // 3. Chercher une lettre seule avec des séparateurs (ex: "A - Groupe 1")
  const letterMatch = cleanName.match(/^([A-Z])\s*[-–—]/);
  if (letterMatch) {
    return letterMatch[1];
  }
  
  // 4. Si rien ne correspond, retourner les 2 premières lettres en majuscule
  // (pour les cas comme "POULE A" -> "PO" ne serait pas bon, mais on garde en fallback)
  // On va plutôt chercher la première lettre qui n'est pas un préfixe commun
  const commonPrefixes = ['POULE', 'GROUPE', 'GROUPE'];
  let remaining = cleanName;
  for (const prefix of commonPrefixes) {
    if (remaining.startsWith(prefix)) {
      remaining = remaining.replace(prefix, '').trim();
      break;
    }
  }
  
  // Si après avoir enlevé le préfixe, on a une seule lettre
  if (/^[A-Z]$/.test(remaining)) {
    return remaining;
  }
  
  // 5. Fallback : retourner le premier caractère qui est une lettre
  const firstLetter = cleanName.match(/[A-Z]/);
  return firstLetter ? firstLetter[0] : cleanName.slice(0, 1);
};

// Version simplifiée si vos noms sont toujours "POULE A", "POULE B", etc.
const extractLetterSimple = (name: string): string => {
  if (!name) return '';
  
  // Nettoyer et mettre en majuscule
  const clean = name.trim().toUpperCase();
  
  // Enlever "POULE" ou "GROUPE" et garder la lettre
  const withoutPrefix = clean
    .replace(/^(POULE|GROUPE)\s*/i, '')
    .trim();
  
  // Si après enlèvement du préfixe, on a une seule lettre
  if (/^[A-Z]$/.test(withoutPrefix)) {
    return withoutPrefix;
  }
  
  // Sinon, chercher une lettre unique dans le nom
  const match = clean.match(/\b([A-Z])\b/);
  return match ? match[1] : clean.charAt(0);
};

const calculateClassement = (equipes: Team[]): ClassementEntry[] => {
  const entries: ClassementEntry[] = equipes.map(equipe => {
    const bp = (equipe as any).butMarques ?? 0;
    const bc = (equipe as any).butConcedes ?? 0;
    const mj = (equipe as any).matchJoues ?? 0;
    const pts = (equipe as any).points ?? 0;

    return {
      equipeId: equipe.id,
      equipeNom: equipe.name,
      points: pts,
      matchsJoues: mj,
      victoires: 0,   // non fourni par l'API
      nuls: 0,        // non fourni par l'API
      defaites: 0,    // non fourni par l'API
      butsPour: bp,
      butsContre: bc,
      difference: bp - bc,
    };
  });

  // Tri : Points → Différence de buts → Buts marqués
  return entries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.difference !== a.difference) return b.difference - a.difference;
    return b.butsPour - a.butsPour;
  });
};

/* ══════════════════════════════════════════
   STANDINGS TABLE
══════════════════════════════════════════ */
const COLS = ["#", "Équipe", "MJ", "BP", "BC", "Diff", "Pts"];
const COL_WIDTHS = "32px 1fr 48px 48px 48px 56px 56px";

const StandingsTable = ({
  poule,
  classement,
  color,
}: {
  poule: PouleDisplay;
  classement: ClassementEntry[];
  color: string;
}) => {
  const leader = classement.length > 0 ? classement[0].points : 0;
  const equipes = poule.equipes as Team[];

  return (
    <div style={{ overflowX: "auto" }}>
      {/* Header */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: COL_WIDTHS,
          padding: "9px 18px",
          background: "#FAFAFA",
          borderBottom: "1px solid #F1F1F4",
          minWidth: 480,
        }}
      >
        {COLS.map(h => (
          <span
            key={h}
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: "#BCBCCC",
              textTransform: "uppercase" as const,
              letterSpacing: "0.07em",
              textAlign: h === "Équipe" ? "left" : ("center" as const),
            }}
          >
            {h}
          </span>
        ))}
      </div>

      {/* Rows */}
      {classement.map((entry, i) => {
        const equipe = equipes.find(e => e.id === entry.equipeId);
        const isLeader = i === 0 && entry.matchsJoues > 0;
        const qualified = i < 2 && entry.matchsJoues > 0;

        return (
          <div
            key={entry.equipeId}
            className="team-row"
            style={{
              display: "grid",
              gridTemplateColumns: COL_WIDTHS,
              padding: "10px 18px",
              alignItems: "center",
              borderBottom: i < classement.length - 1 ? "1px solid #F7F7F9" : "none",
              background: isLeader ? `${color}08` : "transparent",
              minWidth: 480,
            }}
          >
            {/* Rank */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
              {i === 0 && entry.matchsJoues > 0 ? (
                <span style={{ fontSize: 14 }}>🥇</span>
              ) : i === 1 && entry.matchsJoues > 0 ? (
                <span style={{ fontSize: 14 }}>🥈</span>
              ) : i === 2 && entry.matchsJoues > 0 ? (
                <span style={{ fontSize: 14 }}>🥉</span>
              ) : (
                <span style={{ fontSize: 12, fontWeight: 700, color: "#BCBCCC" }}>{i + 1}</span>
              )}
            </div>

            {/* Team */}
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              {equipe?.logo ? (
                <img
                  src={equipe.logo}
                  alt={entry.equipeNom}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    objectFit: "contain",
                    background: `${color}18`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 7,
                    background: `${color}18`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    fontWeight: 800,
                    color,
                    flexShrink: 0,
                  }}
                >
                  {entry.equipeNom.slice(0, 2).toUpperCase()}
                </div>
              )}
              <span
                style={{
                  fontSize: 13,
                  fontWeight: qualified ? 700 : 600,
                  color: "#3E3E4A",
                  whiteSpace: "nowrap" as const,
                }}
              >
                {entry.equipeNom}
              </span>
              {qualified && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    padding: "1px 6px",
                    borderRadius: 99,
                    background: `${color}18`,
                    color,
                  }}
                >
                  Q
                </span>
              )}
            </div>

            {/* MJ */}
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#6E6B7B",
                textAlign: "center" as const,
                display: "block",
              }}
            >
              {entry.matchsJoues}
            </span>

            {/* BP */}
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "hsl(var(--primary))",
                textAlign: "center" as const,
                display: "block",
              }}
            >
              {entry.butsPour}
            </span>

            {/* BC */}
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#EA5455",
                textAlign: "center" as const,
                display: "block",
              }}
            >
              {entry.butsContre}
            </span>

            {/* Diff */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
              }}
            >
              {entry.difference > 0 ? (
                <TrendingUp size={11} color="hsl(var(--primary))" />
              ) : entry.difference < 0 ? (
                <TrendingDown size={11} color="#EA5455" />
              ) : (
                <Minus size={11} color="#BCBCCC" />
              )}
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color:
                    entry.difference > 0
                      ? "hsl(var(--primary))"
                      : entry.difference < 0
                      ? "#EA5455"
                      : "#BCBCCC",
                }}
              >
                {entry.difference > 0 ? `+${entry.difference}` : entry.difference}
              </span>
            </div>

            {/* Points */}
            <div style={{ display: "flex", justifyContent: "center" }}>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 800,
                  padding: "3px 10px",
                  borderRadius: 8,
                  background:
                    entry.points === leader && entry.matchsJoues > 0 ? color : "#F1F1F4",
                  color:
                    entry.points === leader && entry.matchsJoues > 0 ? "#fff" : "#3E3E4A",
                  minWidth: 32,
                  textAlign: "center" as const,
                  display: "inline-block",
                }}
              >
                {entry.points}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ══════════════════════════════════════════
   SHARED UI
══════════════════════════════════════════ */
const ProgressBar = ({ value, color }: { value: number; color: string }) => (
  <div
    style={{
      height: 6,
      background: "#F1F1F4",
      borderRadius: 99,
      overflow: "hidden",
      flex: 1,
    }}
  >
    <div
      style={{
        height: "100%",
        width: `${value}%`,
        background: color,
        borderRadius: 99,
        transition: "width 0.6s ease",
      }}
    />
  </div>
);

const StatusBadge = ({ pct }: { pct: number }) => {
  const cfg =
    pct === 100
      ? { label: "Terminé", bg: "hsl(var(--sand-50))", color: "hsl(var(--primary))" }
      : pct > 0
      ? { label: "En cours", bg: "#FFF4E5", color: "#FF9F43" }
      : { label: "À jouer", bg: "hsl(var(--primary) / 0.08)", color: "hsl(var(--primary))" };
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        padding: "3px 10px",
        borderRadius: 99,
        background: cfg.bg,
        color: cfg.color,
        letterSpacing: "0.04em",
        textTransform: "uppercase" as const,
      }}
    >
      {cfg.label}
    </span>
  );
};

/* ══════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════ */
const AdminGroups = () => {
  const [search, setSearch] = useState("");
  const [classements, setClassements] = useState<Map<string, ClassementEntry[]>>(new Map());
  const [couleurs, setCouleurs] = useState<Map<string, string>>(new Map());

  const [showCreate, setShowCreate] = useState(false);
  const [editPoule, setEditPoule] = useState<PouleDisplay | null>(null);
  const [deletePoule, setDeletePoule] = useState<PouleDisplay | null>(null);

  const { activeTournoi, activeOrganization } = useTournament();
  const { role } = useAdminAuth();
  const toast = useAdminToast();
  const effectiveTournoiId = activeTournoi?.id;
  const effectiveOrganizationId = activeTournoi?.id === effectiveTournoiId
    ? activeTournoi.organizationId || activeTournoi.organization?.id || activeOrganization?.id
    : activeOrganization?.id;

  const { data: poules = [] as PouleDisplay[], isLoading, isError, error, refetch } =
    usePoules(effectiveTournoiId, effectiveOrganizationId);
  const createPoule = useCreatePoule();
  const updatePoule = useUpdatePoule();
  const deletePouleMutation = useDeletePoule();
  const generateGroups = useGenerateTournamentGroups();
  const errorMessage = isError ? (error instanceof Error ? error.message : String(error)) : null;

  const handleGenerateGroups = async () => {
    if (!effectiveTournoiId) return;
    try {
      await generateGroups.mutateAsync(effectiveTournoiId);
      toast.success('Les poules ont été générées ou existaient déjà.');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Impossible de générer les poules.');
    }
  };

  // ✅ Recalcul classement depuis les stats API
  useEffect(() => {
    const newClassements = new Map<string, ClassementEntry[]>();
    const newCouleurs = new Map<string, string>();

    poules.forEach(poule => {
      const equipes = poule.equipes as Team[];
      const classement = calculateClassement(equipes);
      newClassements.set(poule.id, classement);

      newCouleurs.set(
        poule.id,
        couleurs.get(poule.id) ?? PALETTE[Math.floor(Math.random() * PALETTE.length)]
      );
    });

    setClassements(newClassements);
    setCouleurs(newCouleurs);
  }, [poules]);

  const handleCreate = async (data: any) => {
    try {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cette poule.');
      }
      await createPoule.mutateAsync({
        organizationId: effectiveOrganizationId,
        tournoiId: effectiveTournoiId,
        data,
      });
      setShowCreate(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la création de la poule.");
    }
  };

  const handleUpdate = async (data: any) => {
    if (!editPoule) return;
    try {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cette poule.');
      }
      await updatePoule.mutateAsync({
        organizationId: effectiveOrganizationId,
        tournoiId: effectiveTournoiId,
        data,
      });
      setEditPoule(null);
      setShowCreate(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la modification de la poule.");
    }
  };

  const handleDelete = async () => {
    if (!deletePoule) return;
    try {
      if (!effectiveOrganizationId || !effectiveTournoiId) {
        throw new Error('Impossible de déterminer l’organisation et le tournoi de cette poule.');
      }
      await deletePouleMutation.mutateAsync({
        organizationId: effectiveOrganizationId,
        tournoiId: effectiveTournoiId,
        pouleId: deletePoule.id,
      });
      setDeletePoule(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la suppression de la poule.");
    }
  };

  const filtered = poules.filter(
    p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.equipeNames || []).some(name => name.toLowerCase().includes(search.toLowerCase()))
  );

  // Statistiques globales
  const totalTeams = poules.reduce((a, p) => a + (p.equipesCount || 0), 0);
  const totalMatchesPlayed = poules.reduce((a, p) => {
    const equipes = p.equipes as Team[];
    return (
      a + equipes.reduce((s, e) => s + ((e as any).matchJoues ?? 0), 0)
    );
  }, 0) / 2;

  const totalMatchesPossible = poules.reduce((a, p) => {
    const n = p.equipesCount || 0;
    return a + n * (n - 1);
  }, 0);

  const totalRemaining = Math.max(0, totalMatchesPossible - Math.round(totalMatchesPlayed));

  // ✅ IDs des équipes déjà assignées à une poule (hors poule en cours d'édition)
  const assignedTeamIds = poules.flatMap(p => {
    if (editPoule && p.id === editPoule.id) return [];
    return (p.equipes as Team[]).map(e => e.id);
  });

  if (isLoading) {
    return <LoadingData message="Chargement des poules..." />;
  }

  if (isError) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          background: "#F8F7FA",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <AlertTriangle size={40} color="#EA5455" />
          <p style={{ marginTop: 16, color: "#EA5455", fontWeight: 600 }}>{errorMessage}</p>
          <button
            onClick={() => refetch()}
            style={{
              marginTop: 16,
              padding: "8px 16px",
              background: "hsl(var(--primary))",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        fontFamily: 'var(--app-font)',
        background: "#F8F7FA",
        minHeight: "100vh",
        padding: "28px 24px",
      }}
    >
      <style>{`
        @keyframes slideRow { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .group-card { animation: slideRow 0.35s ease both; }
        .team-row:hover { background: #FAFBFF !important; }
        .team-row { transition: background 0.15s; }
        .search-input:focus { border-color: hsl(var(--primary)) !important; box-shadow: 0 0 0 3px hsl(var(--primary) / 0.12); }
        .btn-primary { transition: all 0.2s; }
        .btn-primary:hover { opacity:0.88; transform:translateY(-1px); box-shadow: 0 6px 20px hsl(var(--primary) / 0.36) !important; }
        .animate-spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* En-tête */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 28,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              color: "#9A9AAF",
              marginBottom: 6,
            }}
          >
            <span>Admin</span>
            <ChevronRight size={12} />
            <span style={{ color: "hsl(var(--primary))", fontWeight: 600 }}>Gestion des Poules</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#3E3E4A", margin: 0 }}>
            Gestion des Poules
          </h1>
          <p style={{ color: "#9A9AAF", fontSize: 13, margin: "4px 0 0", fontWeight: 500 }}>
            {poules.length} poules · {totalTeams} équipes enregistrées
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {can(role, "groups:manage") && (
            <button
              onClick={handleGenerateGroups}
              disabled={!effectiveTournoiId || generateGroups.isPending}
              className="btn-primary"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: 10,
                background: "#fff",
                color: "hsl(var(--primary))",
                border: "1px solid hsl(var(--primary) / 0.3)",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: 14,
                opacity: !effectiveTournoiId || generateGroups.isPending ? 0.6 : 1,
              }}
            >
              {generateGroups.isPending ? <Loader size={16} className="animate-spin" /> : <Users size={16} />}
              {generateGroups.isPending ? "Répartition..." : "Répartir les équipes"}
            </button>
          )}
          <button
            onClick={() => setShowCreate(true)}
            className="btn-primary"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 20px",
              borderRadius: 10,
              background: "linear-gradient(135deg,hsl(var(--primary)),hsl(var(--primary-hover)))",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 14,
              boxShadow: "0 4px 14px hsl(var(--primary) / 0.35)",
            }}
          >
            <Plus size={16} /> Nouvelle poule
          </button>
        </div>
      </div>

      {/* Stats */}
      <StatsGrid className="mb-7">
        {[
          { label: "Total poules", value: poules.length, icon: <Shield size={18} /> },
          { label: "Total équipes", value: totalTeams, icon: <Users size={18} /> },
          { label: "Matchs joués", value: Math.round(totalMatchesPlayed), icon: <Trophy size={18} /> },
          { label: "Matchs restants", value: totalRemaining, icon: <Trophy size={18} /> },
        ].map(s => (
          <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} />
        ))}
      </StatsGrid>

      {/* Recherche */}
      <div
        style={{
          background: "#fff",
          borderRadius: 14,
          border: "1px solid #EBEBF0",
          padding: "14px 18px",
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ position: "relative", flex: 1, maxWidth: 300 }}>
          <Search
            size={15}
            style={{
              position: "absolute",
              left: 11,
              top: "50%",
              transform: "translateY(-50%)",
              color: "#BCBCCC",
            }}
          />
          <input
            className="search-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une poule ou équipe..."
            style={{
              width: "100%",
              paddingLeft: 34,
              paddingRight: 12,
              paddingTop: 9,
              paddingBottom: 9,
              borderRadius: 9,
              border: "1.5px solid #E8E8ED",
              background: "#FAFAFA",
              fontSize: 13,
              color: "#3E3E4A",
              outline: "none",
            }}
          />
        </div>
        <span style={{ fontSize: 12, color: "#BCBCCC", fontWeight: 500, marginLeft: "auto" }}>
          {filtered.length} résultat{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Liste des poules */}
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0", color: "#BCBCCC" }}>
            <Shield size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
            <p style={{ fontSize: 14, fontWeight: 600 }}>Aucune poule trouvée</p>
          </div>
        )}

        {filtered.map((poule, idx) => {
          const classement = classements.get(poule.id) || [];
          const color = couleurs.get(poule.id) || PALETTE[0];

          const equipes = poule.equipes as Team[];
          const totalMatchsPossible = (poule.equipesCount || 0) * ((poule.equipesCount || 0) - 1);
          const matchsJouesRaw = equipes.reduce((s, e) => s + ((e as any).matchJoues ?? 0), 0);
          const done = Math.round(matchsJouesRaw / 2);
          const pct = totalMatchsPossible > 0 ? Math.round((done / totalMatchsPossible) * 100) : 0;

          return (
            <div
              key={poule.id}
              className="group-card"
              style={{
                background: "#fff",
                borderRadius: 16,
                border: "1px solid #EBEBF0",
                overflow: "hidden",
                animationDelay: `${idx * 60}ms`,
              }}
            >
              {/* En-tête carte */}
              <div
                style={{
                  padding: "14px 18px",
                  borderBottom: "1px solid #F1F1F4",
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 11,
                    background: `${color}18`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span style={{ fontSize: 15, fontWeight: 800, color }}>P{extractLetter(poule.name)}</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 6,
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: 15, color: "#3E3E4A" }}>
                      {poule.name}
                    </span>
                    <StatusBadge pct={pct} />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <ProgressBar value={pct} color={color} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#9A9AAF" }}>
                      {done}/{totalMatchsPossible} matchs
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => { setEditPoule(poule); setShowCreate(true); }}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      border: "none",
                      background: "hsl(var(--primary) / 0.08)",
                      color: "hsl(var(--primary))",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    onClick={() => setDeletePoule(poule)}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      border: "none",
                      background: "#FFF0F0",
                      color: "#EA5455",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Tableau classement */}
              <StandingsTable poule={poule} classement={classement} color={color} />

              {/* Légende */}
              <div
                style={{
                  padding: "8px 18px 10px",
                  background: "#FAFAFA",
                  borderTop: "1px solid #F1F1F4",
                  display: "flex",
                  gap: 16,
                }}
              >
                <span style={{ fontSize: 10, color: "#BCBCCC", fontWeight: 600 }}>
                  <span style={{ color, fontWeight: 800 }}>Q</span> = Qualifié ·{" "}
                  <span style={{ color: "hsl(var(--primary))", fontWeight: 700 }}>BP</span> = Buts pour ·{" "}
                  <span style={{ color: "#EA5455", fontWeight: 700 }}>BC</span> = Buts contre ·{" "}
                  Tri : Pts → Diff → BP
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      <PouleForm
        isOpen={showCreate}
        tournoiId={effectiveTournoiId}
        organizationId={effectiveOrganizationId}
        onClose={() => { setShowCreate(false); setEditPoule(null); }}
        onSubmit={editPoule ? handleUpdate : handleCreate}
        assignedTeamIds={assignedTeamIds}
        initialData={
          editPoule
            ? {
                id: editPoule.id,
                name: editPoule.name,
                equipes: (editPoule.equipes as Team[]).map(e => e.id),
              }
            : null
        }
        title={editPoule ? `Modifier ${editPoule.name}` : "Créer une poule"}
      />

      <DeletePouleModal
        isOpen={!!deletePoule}
        onClose={() => setDeletePoule(null)}
        onConfirm={handleDelete}
        pouleName={deletePoule?.name || ""}
      />
    </div>
  );
};

export default AdminGroups;