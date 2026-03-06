import { Home, Trophy, Wallet, User, Ticket } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useComboBet } from "@/contexts/ComboBetContext";

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { selections } = useComboBet();

  // Masquer la barre de navigation sur les pages d'administration et d'authentification
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/auth')) {
    return null;
  }

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 py-2 px-4 z-50 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
      <div className="flex justify-between items-end max-w-md mx-auto relative">
        <button
          onClick={() => navigate('/')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors duration-200 ${
            isActive('/') ? 'text-green-700' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Home className={`w-6 h-6 ${isActive('/') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-bold">Accueil</span>
        </button>
        
        <button
          onClick={() => navigate('/paris')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors duration-200 ${
            isActive('/paris') ? 'text-green-700' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Trophy className={`w-6 h-6 ${isActive('/paris') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-bold">Paris</span>
        </button>

        {/* Bouton Central Coupon */}
        <div className="relative -top-6">
          <button
            onClick={() => navigate('/coupon')}
            className={`flex flex-col items-center justify-center w-16 h-16 rounded-full shadow-lg border-4 border-gray-50 transition-transform active:scale-95 ${
              isActive('/coupon') 
                ? 'bg-green-700 text-white' 
                : 'bg-green-600 text-white hover:bg-green-700'
            }`}
          >
            <div className="relative">
              <Ticket className="w-7 h-7" />
              {selections.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-green-600">
                  {selections.length}
                </span>
              )}
            </div>
          </button>
          <span className={`text-[10px] font-bold text-center block mt-1 ${isActive('/coupon') ? 'text-green-700' : 'text-gray-400'}`}>Coupon</span>
        </div>

        <button
          onClick={() => navigate('/wallet')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors duration-200 ${
            isActive('/wallet') ? 'text-green-700' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Wallet className="w-6 h-6" />
          <span className="text-[10px] font-bold">Wallet</span>
        </button>

        <button
          onClick={() => navigate('/profile')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors duration-200 ${
            isActive('/profile') ? 'text-green-700' : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <User className={`w-6 h-6 ${isActive('/profile') ? 'fill-current' : ''}`} />
          <span className="text-[10px] font-bold">Profil</span>
        </button>
      </div>
    </div>
  );
}
