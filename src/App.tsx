import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/BottomNav";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { WalletProvider } from "./contexts/WalletContext";
import { ComboBetProvider } from "./contexts/ComboBetContext";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Terms from "./pages/Terms";
import Wallet from "./pages/Wallet";
import Bets from "./pages/Bets";
import Informations from "./pages/Informations";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import AdminAuth from "./pages/AdminAuth";
import NotFound from "./pages/NotFound";
import Coupon from "./pages/Coupon";
import MatchDetails from "./pages/MatchDetails";
import Tickets from './pages/Tickets';
import Bracket from "./pages/Bracket";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

// Composant pour protéger les routes qui nécessitent une authentification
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


const AppContent = () => {
  const location = useLocation();
  const hideNavRoutes = ["/auth", "/terms", "/admin", "/admin-auth"];
  const showNav = !hideNavRoutes.some(route => location.pathname.startsWith(route));

  return (
    <>
      <Routes>
        {/* --- Routes Publiques --- */}
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/admin-auth" element={<AdminAuth />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/admin" element={<Admin />} /> {/* Note: La protection de /admin est gérée dans le composant Admin lui-même */}
        
        {/* --- Routes Protégées --- */}
        <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
        <Route path="/paris" element={<ProtectedRoute><Bets /></ProtectedRoute>} />
        <Route path="/informations" element={<ProtectedRoute><Informations /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/coupon" element={<ProtectedRoute><Coupon /></ProtectedRoute>} />
        <Route path="/match/:matchId" element={<ProtectedRoute><MatchDetails /></ProtectedRoute>} />
        <Route path="/tickets" element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
        <Route path="/bracket" element={<ProtectedRoute><Bracket /></ProtectedRoute>} />

        {/* --- Route 404 --- */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      {showNav && <BottomNav />}
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <WalletProvider>
        <ComboBetProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AppContent />
            </BrowserRouter>
          </TooltipProvider>
        </ComboBetProvider>
      </WalletProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
