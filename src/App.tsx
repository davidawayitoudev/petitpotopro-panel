// App.tsx
import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { Toaster as HotToaster } from "react-hot-toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate, Link, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";

// Contextes
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { AdminAuthProvider } from "./contexts/AdminAuthContext";
import { WalletProvider } from "./contexts/WalletContext";
import { ComboBetProvider } from "./contexts/ComboBetContext";
import { WebSocketProvider } from "./contexts/WebSocketContext";
import { TournamentProvider } from "./contexts/TournamentContext"; // ← NOUVEAU

// Layouts
import AdminLayout from "./components/AdminLayout";
import { BottomNav } from "@/components/BottomNav";

// Composants de protection
import ProtectedAdminRoute from "./components/admin/ProtectedRoute";
import { RoleGuard } from "./components/admin/RoleGuard";
import { useAdminAuth } from "./contexts/AdminAuthContext";
import { useTournament } from "./contexts/TournamentContext";
import { Permission } from "./auth/permissions";
import { useTournois } from "./hooks/useAdminQueries";
import { queryClient } from "@/lib/queryClient";
import { getOrganizationSlug } from "@/lib/organizationRoutes";
import { getTournamentOrganization, getTournamentPath, getTournamentSlug } from "@/lib/tournamentRoutes";

// Pages Client
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Terms from "./pages/Terms";
import Wallet from "./pages/Wallet";
import Bets from "./pages/Bets";
import Informations from "./pages/Informations";
import Profile from "./pages/Profile";
import Coupon from "./pages/Coupon";
import MatchDetails from "./pages/MatchDetails";
import Tickets from './pages/Tickets';
import Bracket from "./pages/Bracket";
import Scan from "./pages/Scan";

// Pages Admin — niveau plateforme
import LoginAdmin from "./pages/admin/Login";
import AdminProfile from "./pages/admin/Profile";
import AdminUsers from "./pages/admin/Users";
import AdminTickets from "./pages/admin/Tickets";
import AdminTransactions from "./pages/admin/Transactions";
import AdminCoupons from "./pages/admin/Coupons";
import AdminTournoiCoupons from "./pages/admin/TournoiCoupon";
import Dashboard from "./pages/admin/Dashboard";

// Pages Admin — organisations
import Organizations from "./pages/admin/Organizations";           // ← NOUVEAU
import OrganizationDetail from "./pages/admin/OrganizationDetail"; // ← NOUVEAU
import OrganizationMembers from "./pages/admin/OrganizationMembers";
import OrganizationTournaments from "./pages/admin/OrganizationTournaments";
import Offers from "./pages/admin/Offers";

// Pages Admin — sélection & dashboard tournoi
import TournamentGate from "./pages/admin/TournamentGate";          // ← NOUVEAU
import TournamentDashboard from "./pages/admin/TournamentDashboard"; // ← NOUVEAU
import PlatformTournaments from "./pages/admin/PlatformTournaments";
import PlatformTeams from "./pages/admin/PlatformTeams";
import Welcome from "./pages/admin/Welcome"; // ← NOUVEAU
import CompetitionReviewQueue from "./pages/admin/CompetitionReviewQueue";
import RegistrationRequests from "./pages/admin/RegistrationRequests";
import TournamentDecisions from "./pages/admin/TournamentDecisions";
import LicenceLookup from "./pages/LicenceLookup";
import MyTeams from "./pages/MyTeams";
import PublicTeamRegistration from "./pages/PublicTeamRegistration";
import PublicTournamentInvite from "./pages/PublicTournamentInvite";

// Pages Admin — gestion tournoi (contextuelles)
import AdminMatches from "./pages/admin/MatchesAdmin";
import AdminTeams from "./pages/admin/Teams";
import AdminGroups from "./pages/admin/GroupsAdmin";
import AdminPlayers from "./pages/admin/Players";
import AdminReferees from "./pages/admin/Referees";
import AdminTournaments from "./pages/admin/Tournaments";
import AdminInformations from "./pages/admin/Informations";

// 404
import NotFound from "./pages/NotFound";

// ─── Route protégée client ───────────────────────────────────────────────────

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return children;
};

// ─── Navigation bottom (client) ──────────────────────────────────────────────

const NavigationHandler = () => {
  const location = useLocation();
  const hideNavRoutes = ["/auth", "/login", "/welcome", "/403", "/terms", "/admin", "/admin/login", "/admin-auth", "/scan", "/inscription"];
  const showNav = !hideNavRoutes.some(route => location.pathname.startsWith(route));
  return showNav ? <BottomNav /> : null;
};

// ─── Raccourci helper : route admin enveloppée dans AdminLayout ───────────────

const AdminHomeRedirect = () => {
  const { role } = useAdminAuth();
  if (role === "SUPER_ADMIN" || role === "ORGANISATION") return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/403" replace />;
};

const TournamentEntry = () => {
  const { role } = useAdminAuth();
  if (role === "SUPER_ADMIN") return <PlatformTournaments />;
  return <TournamentGate />;
};

const ScopedTournamentPage = ({ children }: { children: React.ReactElement }) => {
  const { organizationSlug, tournoiSlug, tournoiId } = useParams<{
    organizationSlug?: string;
    tournoiSlug?: string;
    tournoiId?: string;
  }>();
  const routeTournamentRef = tournoiSlug ?? tournoiId;
  const { role } = useAdminAuth();
  const {
    activeOrganization,
    activeTournoi,
    organizations,
    loadingOrganizations,
    tournois,
    loadingTournois,
    selectOrganization,
    selectTournoi,
  } = useTournament();
  const location = useLocation();
  const platformTournamentsQuery = useTournois(role === 'SUPER_ADMIN');
  const availableTournois = role === 'SUPER_ADMIN' ? platformTournamentsQuery.data ?? [] : tournois;
  const routeOrganization = organizationSlug
    ? organizations.find((organization) =>
        getOrganizationSlug(organization) === organizationSlug || organization.id === organizationSlug,
      )
    : undefined;
  const tournament = availableTournois.find((candidate) => {
    if (tournoiId) return candidate.id === tournoiId;
    if (!routeOrganization || !tournoiSlug) return false;
    const candidateOrganization = getTournamentOrganization(candidate, organizations);
    const belongsToActiveRouteOrganization = !candidateOrganization
      && activeOrganization?.id === routeOrganization.id
      && tournois.some((item) => item.id === candidate.id);
    return (candidateOrganization?.id === routeOrganization.id || belongsToActiveRouteOrganization)
      && getTournamentSlug(candidate) === tournoiSlug;
  });
  const tournamentOrganization = routeOrganization
    ?? (tournament
      ? getTournamentOrganization(
          tournament,
          organizations,
          tournois.some((item) => item.id === tournament.id) ? activeOrganization : undefined,
        )
      : undefined);

  useEffect(() => {
    if (tournamentOrganization && activeOrganization?.id !== tournamentOrganization.id) {
      selectOrganization(tournamentOrganization);
      return;
    }
    if (tournament && tournois.some((item) => item.id === tournament.id) && activeTournoi?.id !== tournament.id) {
      selectTournoi(tournament);
    }
  }, [activeOrganization?.id, activeTournoi?.id, selectOrganization, selectTournoi, tournoiSlug, tournoiId, tournament, tournamentOrganization, tournois]);

  if (
    loadingOrganizations ||
    loadingTournois ||
    (role === 'SUPER_ADMIN' && platformTournamentsQuery.isLoading)
  ) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (role === 'SUPER_ADMIN' && platformTournamentsQuery.isError) {
    return <div className="p-6 text-sm text-destructive">Impossible de vérifier l’accès à ce tournoi.</div>;
  }

  if (!routeTournamentRef || !tournament || !tournamentOrganization) {
    return <Navigate to="/403" replace />;
  }

  if (
    activeOrganization?.id !== tournamentOrganization.id ||
    !tournois.some((item) => item.id === tournament.id) ||
    activeTournoi?.id !== tournament.id
  ) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const section = location.pathname.split('/').pop() ?? 'dashboard';
  const canonicalPath = getTournamentPath(tournament, organizations, section, tournamentOrganization);
  if (location.pathname !== canonicalPath) {
    return <Navigate to={canonicalPath} replace />;
  }

  return children;
};

const AdminRoleRoute = ({
  element,
  permission,
  roles,
}: {
  element: React.ReactElement;
  permission?: Permission;
  roles?: ("SUPER_ADMIN" | "ORGANISATION")[];
}) => (
  <ProtectedAdminRoute>
    <RoleGuard permission={permission} roles={roles}>
      <AdminLayout>{element}</AdminLayout>
    </RoleGuard>
  </ProtectedAdminRoute>
);

const Forbidden = () => (
  <main className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
    <h1 className="text-3xl font-bold">403 — Accès interdit</h1>
    <p className="text-muted-foreground">Votre rôle ne permet pas d’accéder à cette page.</p>
    <Link className="text-primary underline" to="/admin">Retour à mon espace</Link>
  </main>
);

const AdminTournamentRoute = ({
  element,
  permission,
}: {
  element: React.ReactElement;
  permission: Permission;
}) => (
  <AdminRoleRoute
    element={<ScopedTournamentPage>{element}</ScopedTournamentPage>}
    permission={permission}
  />
);

// ─── Routes ──────────────────────────────────────────────────────────────────

const AppRoutes = () => (
  <Routes>
    <Route path="/scan" element={<Scan />} />

    {/* ── Client (publiques) ── */}
    <Route path="/" element={<Index />} />
    <Route path="/auth" element={<Auth />} />
    <Route path="/terms" element={<Terms />} />
    <Route path="/match/:matchId" element={<MatchDetails />} />
    <Route path="/public/tournaments/:organizationSlug/:tournoiSlug/registration" element={<PublicTeamRegistration />} />
    <Route path="/public/tournaments/:tournoiId/registration" element={<PublicTeamRegistration />} />
    <Route path="/inscription/:token" element={<PublicTournamentInvite />} />

    {/* ── Client (protégées) ── */}
    <Route path="/wallet"       element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
    <Route path="/paris"        element={<ProtectedRoute><Bets /></ProtectedRoute>} />
    <Route path="/informations" element={<ProtectedRoute><Informations /></ProtectedRoute>} />
    <Route path="/profile"      element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/coupon"       element={<ProtectedRoute><Coupon /></ProtectedRoute>} />
    <Route path="/tickets"      element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
    <Route path="/bracket"      element={<ProtectedRoute><Bracket /></ProtectedRoute>} />
    <Route path="/my-teams" element={<ProtectedRoute><MyTeams /></ProtectedRoute>} />

    {/* ── Admin (publique) ── */}
    <Route path="/login" element={<LoginAdmin />} />
    <Route path="/admin/login" element={<LoginAdmin />} />
    <Route path="/403" element={<Forbidden />} />
    <Route path="/welcome" element={
      <ProtectedAdminRoute>
        <RoleGuard roles={["ORGANISATION"]}><Welcome /></RoleGuard>
      </ProtectedAdminRoute>
    } />

    {/* ── Admin — niveau plateforme ── */}
    <Route path="/admin" element={
      <ProtectedAdminRoute><RoleGuard><AdminLayout><AdminHomeRedirect /></AdminLayout></RoleGuard></ProtectedAdminRoute>
    } />
    <Route path="/admin/dashboard" element={
      <AdminRoleRoute element={<Dashboard />} roles={["SUPER_ADMIN", "ORGANISATION"]} />
    } />
    <Route path="/admin/platform/teams" element={
      <AdminRoleRoute element={<PlatformTeams />} roles={["SUPER_ADMIN"]} permission="teams:read" />
    } />
    <Route path="/admin/platform/players" element={
      <AdminRoleRoute element={<AdminPlayers platformWide />} roles={["SUPER_ADMIN"]} permission="players:read" />
    } />
    <Route path="/admin/platform/review" element={
      <AdminRoleRoute element={<CompetitionReviewQueue />} roles={["SUPER_ADMIN"]} permission="platform:manage" />
    } />
    <Route path="/admin/registration-requests" element={
      <AdminRoleRoute element={<RegistrationRequests />} roles={["SUPER_ADMIN", "ORGANISATION"]} permission="tournaments:read" />
    } />
    <Route path="/admin/licences" element={
      <AdminRoleRoute element={<LicenceLookup />} roles={["SUPER_ADMIN", "ORGANISATION"]} permission="players:read" />
    } />
    <Route path="/admin/profile" element={<AdminRoleRoute element={<AdminProfile />} />} />
    <Route path="/admin/users" element={<AdminRoleRoute element={<AdminUsers />} roles={["SUPER_ADMIN"]} permission="users:read" />} />
    <Route path="/admin/tickets" element={<AdminRoleRoute element={<AdminTickets />} roles={["SUPER_ADMIN"]} permission="platform:manage" />} />
    <Route path="/admin/transactions" element={<AdminRoleRoute element={<AdminTransactions />} roles={["SUPER_ADMIN"]} permission="platform:manage" />} />
    <Route path="/admin/coupons" element={<AdminRoleRoute element={<AdminCoupons />} permission="coupons:read" />} />
    <Route path="/admin/tournoi-coupons" element={<AdminRoleRoute element={<AdminTournoiCoupons />} permission="tournoi-coupons:read" />} />

    {/* ── Admin — organisations ── */}
    <Route path="/admin/organisations" element={<AdminRoleRoute element={<Organizations />} permission="organizations:read" />} />
    <Route path="/admin/organisations/:organizationSlug/membres" element={<AdminRoleRoute element={<OrganizationMembers />} permission="organizations:read" />} />
    <Route path="/admin/organisations/:organizationSlug/offre" element={<AdminRoleRoute element={<Offers />} roles={["ORGANISATION"]} permission="organizations:read" />} />
    <Route path="/admin/organisations/:organizationSlug/tournois" element={<AdminRoleRoute element={<OrganizationTournaments />} permission="tournaments:read" />} />
    <Route path="/admin/organisations/:organizationSlug" element={<AdminRoleRoute element={<OrganizationDetail />} permission="organizations:read" />} />

    {/* ── Admin — sélection du tournoi ── */}
    <Route path="/admin/tournois" element={<AdminRoleRoute element={<TournamentEntry />} permission="tournaments:read" />} />

    {/* Legacy : ancienne route /admin/tournaments */}
    <Route path="/admin/tournaments" element={<AdminRoleRoute element={<AdminTournaments />} roles={["SUPER_ADMIN"]} permission="tournaments:read" />} />

    {/* ── Admin — espace tournoi (contextuelles par :tournoiId) ── */}
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/dashboard" element={<AdminTournamentRoute element={<TournamentDashboard />} permission="tournaments:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/matchs" element={<AdminTournamentRoute element={<AdminMatches />} permission="matches:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/equipes" element={<AdminTournamentRoute element={<AdminTeams />} permission="teams:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/poules" element={<AdminTournamentRoute element={<AdminGroups />} permission="groups:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/joueurs" element={<AdminTournamentRoute element={<AdminPlayers />} permission="players:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/arbitres" element={<AdminTournamentRoute element={<AdminReferees />} permission="referees:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/informations" element={<AdminTournamentRoute element={<AdminInformations />} permission="tournaments:read" />} />
    <Route path="/admin/tournois/:organizationSlug/:tournoiSlug/operations" element={<AdminTournamentRoute element={<TournamentDecisions />} permission="tournaments:manage" />} />

    {/* Legacy: old tournament-ID URLs resolve and redirect to the readable path. */}
    <Route path="/admin/tournois/:tournoiId/dashboard" element={<AdminTournamentRoute element={<TournamentDashboard />} permission="tournaments:read" />} />
    <Route path="/admin/tournois/:tournoiId/matchs" element={<AdminTournamentRoute element={<AdminMatches />} permission="matches:read" />} />
    <Route path="/admin/tournois/:tournoiId/equipes" element={<AdminTournamentRoute element={<AdminTeams />} permission="teams:read" />} />
    <Route path="/admin/tournois/:tournoiId/poules" element={<AdminTournamentRoute element={<AdminGroups />} permission="groups:read" />} />
    <Route path="/admin/tournois/:tournoiId/joueurs" element={<AdminTournamentRoute element={<AdminPlayers />} permission="players:read" />} />
    <Route path="/admin/tournois/:tournoiId/arbitres" element={<AdminTournamentRoute element={<AdminReferees />} permission="referees:read" />} />
    <Route path="/admin/tournois/:tournoiId/informations" element={<AdminTournamentRoute element={<AdminInformations />} permission="tournaments:read" />} />
    <Route path="/admin/tournois/:tournoiId/operations" element={<AdminTournamentRoute element={<TournamentDecisions />} permission="tournaments:manage" />} />

    {/* Legacy : routes sans :tournoiId (compat pages existantes) */}
    <Route path="/admin/matches" element={<AdminRoleRoute element={<AdminMatches />} permission="matches:read" />} />
    <Route path="/admin/teams" element={<AdminRoleRoute element={<AdminTeams />} permission="teams:read" />} />
    <Route path="/admin/groups" element={<AdminRoleRoute element={<AdminGroups />} permission="groups:read" />} />
    <Route path="/admin/players" element={<AdminRoleRoute element={<AdminPlayers />} permission="players:read" />} />
    <Route path="/admin/referees" element={<AdminRoleRoute element={<AdminReferees />} permission="referees:read" />} />
    <Route path="/admin/informations" element={<AdminRoleRoute element={<AdminInformations />} permission="tournaments:read" />} />

    {/* 404 */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

// ─── App root ─────────────────────────────────────────────────────────────────

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <AdminAuthProvider>
        <TournamentProvider>
          <WalletProvider>
            <ComboBetProvider>
              <WebSocketProvider>
                <TooltipProvider>
                  <Toaster />
                  <SonnerToaster position="top-right" richColors closeButton />
                  <HotToaster position="top-right" toastOptions={{ duration: 3000 }} />
                  <BrowserRouter>
                    <AppRoutes />
                    <NavigationHandler />
                  </BrowserRouter>
                </TooltipProvider>
              </WebSocketProvider>
            </ComboBetProvider>
          </WalletProvider>
        </TournamentProvider>
      </AdminAuthProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;