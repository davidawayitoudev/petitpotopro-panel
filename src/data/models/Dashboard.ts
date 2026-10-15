export type PlatformDashboardRange = '7d' | '30d' | '12m';
export type OrganizationDashboardRange = '7d' | '30d' | 'all';

export interface DashboardKpi {
  value: number;
  trendPct: number;
  sparkline: number[];
}

export interface SuperAdminDashboardStats {
  range: PlatformDashboardRange;
  generatedAt: string;
  kpis: {
    organisations: DashboardKpi;
    tournoisActifs: DashboardKpi;
    utilisateurs: DashboardKpi;
    totalDepots: DashboardKpi;
    totalRetraits: DashboardKpi;
    gainsPlateforme: DashboardKpi;
  };
  depotsVsRetraits: Array<{ date: string; depots: number; retraits: number }>;
  tournoisParOrganisation: Array<{ organisationId: string; nom: string; count: number }>;
  tickets: { vendus: number; utilises: number; expires: number; total: number };
  couponsParis: { gagnes: number; perdus: number; enCours: number; montantTotalMise: number };
  couponsTournoi: { total: number; actifs: number; montantTotal: number };
  dernieresTransactions: Array<{
    id: string;
    type: 'DEPOT' | 'RETRAIT' | 'GAIN' | string;
    montant: number;
    utilisateur: string;
    date: string;
  }>;
  topOrganisations: Array<{
    organisationId: string;
    nom: string;
    revenus: number;
    nbTournois: number;
  }>;
}

export interface OrganizationDashboardStats {
  range: OrganizationDashboardRange;
  generatedAt: string;
  organisation: { id: string; nom: string; solde: number };
  tournoiSelectionne: null | {
    id: string;
    nom: string;
    statut: string;
    dateDebut: string;
    dateFin: string;
  };
  tournoisDisponibles: Array<{
    id: string;
    nom: string;
    statut: string;
    dateDebut: string;
  }>;
  kpis: {
    equipes: number;
    matchsJoues: number;
    butsMarques: number;
    ticketsVendus: number;
    revenus: DashboardKpi;
  };
  revenusParPeriode: Array<{ date: string; montant: number }>;
  prochainsMatchs: Array<{
    id: string;
    equipeA: { nom: string; logo: string | null };
    equipeB: { nom: string; logo: string | null };
    date: string;
    terrain: string | null;
    arbitre: string | null;
    statut: string;
  }>;
  classementPoules: Array<{
    poule: string;
    equipes: Array<{
      equipeId: string;
      nom: string;
      logo: string | null;
      pts: number;
      j: number;
      g: number;
      n: number;
      p: number;
      diff: number;
    }>;
  }>;
  couponsParis: { gagnes: number; perdus: number; enCours: number };
}
