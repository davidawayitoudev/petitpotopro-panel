import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BottomNav } from "@/components/BottomNav";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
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



const queryClient = new QueryClient();

const AppContent = () => {
  const location = useLocation();
  const hideNavRoutes = ["/auth", "/terms", "/admin", "/admin-auth"];
  const showNav = !hideNavRoutes.some(route => location.pathname.startsWith(route));

  return (
    <>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/admin-auth" element={<AdminAuth />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/paris" element={<Bets />} />
        <Route path="/informations" element={<Informations />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/coupon" element={<Coupon />} />
        <Route path="/match/:matchId" element={<MatchDetails />} />
        <Route path="/tickets" element={<Tickets />} />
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
