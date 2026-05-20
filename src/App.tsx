// App.tsx (fusionné)
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

// Contextes
import { AuthProvider, useAuth } from "./contexts/AuthContext"; // Contexte client
import { AdminAuthProvider, useAdminAuth } from "./contexts/AdminAuthContext"; // Contexte admin
import { WalletProvider } from "./contexts/WalletContext";
import { ComboBetProvider } from "./contexts/ComboBetContext";
import { WebSocketProvider } from "./contexts/WebSocketContext";

// Layouts
import AdminLayout from "./components/AdminLayout";
import { BottomNav } from "@/components/BottomNav";

// Composants de protection
import ProtectedAdminRoute from "./components/admin/ProtectedRoute";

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


// Pages Admin
import LoginAdmin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminMatches from "./pages/admin/MatchesAdmin";
import AdminTeams from "./pages/admin/Teams";
import AdminGroups from "./pages/admin/GroupsAdmin";
import AdminPlayers from "./pages/admin/Players";
import AdminReferees from "./pages/admin/Referees";
import AdminTournaments from "./pages/admin/Tournaments";
import AdminUsers from "./pages/admin/Users";
import AdminAdmins from "./pages/admin/Admins";
import AdminTickets from "./pages/admin/Tickets";
import AdminTransactions from "./pages/admin/Transactions";
import AdminCoupons from "./pages/admin/Coupons";
import AdminTournoiCoupons from "./pages/admin/TournoiCoupon";
import AdminInformations from "./pages/admin/Informations";
import AdminProfile from "./pages/admin/Profile";


// 404
import NotFound from "./pages/NotFound";
import { BettingHistory } from "./components/BettingHistory";
import Login from "./pages/admin/Login";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      cacheTime: 1000 * 60 * 30,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      refetchOnMount: false,
      retry: 1,
    },
    mutations: {
      retry: false,
    },
  },
});


const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Pendant que l'on vérifie l'authentification, on affiche un loader
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE]">
        <Loader2 className="w-10 h-10 animate-spin text-[#1a2c38]" />
      </div>
    );
  }

  // Si l'utilisateur n'est pas connecté, on le redirige vers la page de connexion
  if (!user) {
    // On sauvegarde l'URL d'origine pour pouvoir y revenir après la connexion
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Si l'utilisateur est connecté, on affiche le composant enfant (la page protégée)
  return children;
};

// Composant pour gérer l'affichage conditionnel de la BottomNav
const NavigationHandler = () => {
  const location = useLocation();
  const hideNavRoutes = ["/auth", "/terms", "/admin", "/admin/login", "/admin-auth", "/scan"];
  const showNav = !hideNavRoutes.some(route => location.pathname.startsWith(route));
  
  return showNav ? <BottomNav /> : null;
};

// Composant principal avec routing
const AppRoutes = () => {
  return (
    <Routes>
      
      <Route path="/scan" element={<Scan />} />
      {/* ===== ROUTES CLIENT (PUBLIQUES) ===== */}
      {/* --- Routes Publiques --- */}
      <Route path="/" element={<Index />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/match/:matchId" element={<MatchDetails />} />
      
      {/* ===== ROUTES CLIENT (PROTÉGÉES) ===== */}
      <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
        <Route path="/paris" element={<ProtectedRoute><Bets /></ProtectedRoute>} />
        <Route path="/informations" element={<ProtectedRoute><Informations /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/coupon" element={<ProtectedRoute><Coupon /></ProtectedRoute>} />
        <Route path="/tickets" element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
        <Route path="/bracket" element={<ProtectedRoute><Bracket /></ProtectedRoute>} />

      {/* ===== ROUTES ADMIN (PUBLIQUES) ===== */}
      <Route path="/admin/login" element={<LoginAdmin />} />

      {/* ===== ROUTES ADMIN (PROTÉGÉES) ===== */}
      <Route path="/admin" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminDashboard /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      
      <Route path="/admin/matches" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminMatches /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/teams" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminTeams /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/groups" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminGroups /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/players" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminPlayers /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/referees" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminReferees /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/tournaments" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminTournaments /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminUsers /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/admins" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminAdmins /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/tickets" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminTickets /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/transactions" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminTransactions /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/coupons" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminCoupons /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/tournoi-coupons" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminTournoiCoupons /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/informations" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminInformations /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/profile" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminProfile /></AdminLayout>
        </ProtectedAdminRoute>
      } />

      {/* ===== 404 ===== */}
      <Route path="*" element={<NotFound />} />

    </Routes>
  );
};

// Composant principal
const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Provider client */}
      <AuthProvider>
        {/* Provider admin (séparé) */}
        <AdminAuthProvider>
          <WalletProvider>
            <ComboBetProvider>
              <WebSocketProvider>
                <TooltipProvider>
                  {/* Toasters fusionnés */}
                  {/* <Toaster 
                    position="top-right"
                    toastOptions={{
                      duration: 4000,
                      style: { background: '#363636', color: '#fff' },
                      success: { duration: 3000, style: { background: '#006B3F' } },
                      error: { duration: 4000, style: { background: '#DC2626' } },
                    }}
                  />
                  <Sonner /> */}
                  
                  <BrowserRouter>
                    <AppRoutes />
                    <NavigationHandler />
                  </BrowserRouter>
                </TooltipProvider>
              </WebSocketProvider>
            </ComboBetProvider>
          </WalletProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;