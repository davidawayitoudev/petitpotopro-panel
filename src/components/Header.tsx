// import React, { useState } from 'react';
// import { useNavigate, useLocation } from "react-router-dom";
// import { useWallet } from "@/contexts/WalletContext";
// import { useAuth } from "@/contexts/AuthContext";
// import { Plus, Search, User, ArrowLeft, X } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { NotificationCenter } from "@/components/NotificationCenter";
// import { cn } from "@/lib/utils";

// interface HeaderProps {
//   showBack?: boolean;
//   title?: React.ReactNode;
//   subtitle?: string;
//   rightActions?: React.ReactNode;
//   className?: string;
//   transparent?: boolean;
//   onBack?: () => void;
//   onSearch?: (query: string) => void;
// }

// const Header = ({ 
//   showBack = false, 
//   title, 
//   subtitle, 
//   rightActions, 
//   className,
//   transparent = false,
//   onBack,
//   onSearch
// }: HeaderProps) => {
//   const navigate = useNavigate();
//   const location = useLocation();
//   const { balance } = useWallet();
//   const { user } = useAuth();
//   const [isSearchOpen, setIsSearchOpen] = useState(false);
  
//   const path = location.pathname;
  
//   // Masquer le header sur les pages d'administration et d'authentification si pas de props spécifiques
//   if (!title && !showBack && (path.startsWith('/admin') || path.startsWith('/auth'))) {
//     return null;
//   }

//   // Configuration de l'affichage par défaut selon la route (si pas de props override)
//   const isDefaultHeader = !title && !showBack && !rightActions;
  
//   const showWallet = !!user && isDefaultHeader && ['/', '/paris', '/wallet'].includes(path);
//   const showSearch = isDefaultHeader && path === '/';
//   const showProfileIcon = !!user && isDefaultHeader && ['/', '/paris', '/wallet'].includes(path);
//   const showNotif = !!user && isDefaultHeader && ['/', '/paris', '/wallet', '/profile'].includes(path);

//   const handleBack = () => {
//     if (onBack) {
//       onBack();
//     } else {
//       navigate(-1);
//     }
//   };

//   return (
//     <>
//       <header className={cn(
//         "fixed top-0 left-0 right-0 z-50 px-4 py-3 flex items-center justify-between h-[60px] transition-all duration-200",
//         transparent 
//           ? "bg-white/80 backdrop-blur-sm shadow-sm text-gray-900" 
//           : "bg-[#1a2c38] text-white shadow-md",
//         className
//       )}>
//         {isSearchOpen ? (
//           <div className="flex items-center w-full gap-2 animate-in fade-in duration-200">
//             <div className="relative flex-1">
//               <Search className="w-4 h-4 text-white/50 absolute left-3 top-1/2 -translate-y-1/2" />
//               <Input 
//                 autoFocus
//                 className="w-full bg-white/10 border-transparent text-white placeholder:text-white/50 pl-9 h-10 rounded-full focus-visible:ring-0 focus-visible:bg-white/20"
//                 placeholder="Rechercher une équipe, une ligue..."
//                 onChange={(e) => onSearch?.(e.target.value)}
//               />
//             </div>
//             <Button 
//               variant="ghost" 
//               size="icon" 
//               onClick={() => {
//                 setIsSearchOpen(false);
//                 onSearch?.(""); // Clear search on close
//               }}
//               className="text-white hover:bg-white/10 rounded-full shrink-0"
//             >
//               <X className="w-5 h-5" />
//             </Button>
//           </div>
//         ) : (
//           <>
//             {/* Section Gauche */}
//             <div className="flex items-center flex-1 justify-start">
//               {showBack ? (
//                 <Button 
//                   variant="ghost" 
//                   size="icon" 
//                   onClick={handleBack}
//                   className={cn("rounded-full", transparent ? "hover:bg-gray-100" : "text-white hover:bg-white/10")}
//                 >
//                   <ArrowLeft className="w-5 h-5" />
//                 </Button>
//               ) : showWallet ? (
//                 <div className="flex items-center gap-2 bg-[#2c4a5c] px-3 py-1.5 rounded-full cursor-pointer hover:bg-[#3d5e70] transition-colors" onClick={() => navigate('/wallet')}>
//                   <span className="font-bold text-sm">{balance.toLocaleString()} F</span>
//                   <div className="bg-green-500 rounded-full p-0.5">
//                     <Plus className="w-3 h-3 text-white" />
//                   </div>
//                 </div>
//               ) : null}
//             </div>

//             {/* Section Centre (Logo ou Titre) */}
//             <div className="absolute left-1/2 transform -translate-x-1/2 text-center">
//               {title ? (
//                 <div>
//                   <div className={cn("font-bold truncate max-w-[200px]", subtitle ? "text-sm" : "text-lg")}>
//                     {title}
//                   </div>
//                   {subtitle && (
//                     <p className="text-xs text-muted-foreground">{subtitle}</p>
//                   )}
//                 </div>
//               ) : (
//                 <div className="font-black text-xl tracking-tighter cursor-pointer" onClick={() => navigate('/')}>
//                   PetitPoto
//                 </div>
//               )}
//             </div>

//             {/* Section Droite (Icônes ou Actions) */}
//             <div className="flex items-center flex-1 justify-end gap-1">
//               {rightActions ? (
//                 rightActions
//               ) : (
//                 <>
//                   {showSearch && (
//                     <Button 
//                       variant="ghost" 
//                       size="icon" 
//                       className="text-white hover:bg-white/10 rounded-full h-9 w-9"
//                       onClick={() => setIsSearchOpen(true)}
//                     >
//                       <Search className="w-5 h-5" />
//                     </Button>
//                   )}
                  
//                   {showProfileIcon && (
//                     <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full h-9 w-9" onClick={() => navigate('/profile')}>
//                       <User className="w-5 h-5" />
//                     </Button>
//                   )}

//                   {showNotif && (
//                     <div className="text-white [&_button]:text-white [&_button]:hover:bg-white/10 [&_button]:rounded-full [&_button]:h-9 [&_button]:w-9">
//                       <NotificationCenter />
//                     </div>
//                   )}
//                 </>
//               )}
//             </div>
//           </>
//         )}
//       </header>
//       {/* Spacer pour compenser le header fixe */}
//       <div className="h-[60px]" />
//     </>
//   );
// };
// export default Header;


import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard,
  Users,
  UserCog,
  TrendingUp,
  Users as UsersIcon,
  Target,
  FileText,
  ClipboardList,
  Calendar,
  BarChart3,
  CreditCard,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User,
  CheckSquare,
  ShoppingBag,
  Briefcase
} from 'lucide-react';
import { useAuthStore } from '@/presentation/stores/authStore';
import { ROUTES } from '@/core/constants/routes';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  section?: string;
}

const navItems: NavItem[] = [
  // Section COMMERCIAL
  { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { path: '/commerciaux', label: 'Commerciaux', icon: <Users size={18} />, badge: 24 },
  { path: '/agents', label: 'Tous les agents', icon: <UserCog size={18} /> },
  { path: '/performance', label: 'Performance', icon: <TrendingUp size={18} /> },
  { path: '/clients', label: 'Clients', icon: <UsersIcon size={18} />, badge: 142 },
  { path: '/prospects', label: 'Prospects', icon: <Target size={18} /> },
  { path: '/devis', label: 'Devis & Contrats', icon: <FileText size={18} /> },
  { path: '/objectifs', label: 'Objectifs', icon: <ClipboardList size={18} /> },

  // Section FINANCE
  { path: '/facturation', label: 'Facturation', icon: <CreditCard size={18} />, badge: 3 },
  { path: '/rapports', label: 'Rapports', icon: <BarChart3 size={18} /> },
  { path: '/agenda', label: 'Agenda', icon: <Calendar size={18} /> },
];

export const Sidebar = ({ isOpen, onToggle }: SidebarProps) => {
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-screen bg-white border-r border-gray-200 z-50
          transition-all duration-300 ease-in-out
          ${isOpen ? 'w-[280px]' : 'w-0 lg:w-[80px]'}
          overflow-hidden flex flex-col
        `}
      >
        {/* Logo - EVAME */}
        <div className="h-[72px] flex items-center px-5 border-b border-gray-100 flex-shrink-0">
          <div className={`flex items-center gap-3 ${!isOpen && 'lg:justify-center lg:w-full'}`}>
            <div className="w-10 h-10 bg-evame-red rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-evame-red/20">
              <span className="text-white font-bold text-lg">E</span>
            </div>
            <div className={`transition-opacity duration-300 ${!isOpen && 'lg:opacity-0 lg:w-0'}`}>
              <span className="font-black text-evame-red text-xl tracking-tight block">EVAME</span>
              <span className="text-[10px] font-medium text-gray-400 tracking-wider uppercase block -mt-0.5">
                Groupe EVAME SA
              </span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <nav>
            {navItems.map((item, index) => {
              // Ajouter un séparateur avant la section FINANCE
              const isFinanceStart = item.label === 'Facturation';
              
              return (
                <div key={item.path}>
                  {isFinanceStart && (
                    <div className="relative my-4">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-200"></div>
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-white px-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                          Finance
                        </span>
                      </div>
                    </div>
                  )}
                  
                  <NavLink
                    to={item.path}
                    className={({ isActive }) => `
                      flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
                      ${isActive 
                        ? 'bg-evame-red text-white shadow-lg shadow-evame-red/20' 
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }
                      ${!isOpen && 'lg:justify-center'}
                      group relative
                    `}
                    title={!isOpen ? item.label : undefined}
                  >
                    <span className={`${isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'} transition-colors`}>
                      {item.icon}
                    </span>
                    
                    <span className={`text-sm font-medium transition-opacity duration-300 ${!isOpen && 'lg:opacity-0 lg:w-0'}`}>
                      {item.label}
                    </span>
                    
                    {item.badge && (
                      <span className={`
                        ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full
                        ${isActive 
                          ? 'bg-white/20 text-white' 
                          : 'bg-gray-100 text-gray-600'
                        }
                        ${!isOpen && 'lg:hidden'}
                      `}>
                        {item.badge}
                      </span>
                    )}
                    
                    {isActive && (
                      <span className="absolute right-0 w-1 h-6 bg-white rounded-l-full" />
                    )}
                  </NavLink>
                </div>
              );
            })}
          </nav>
        </div>

        {/* User info - Bottom */}
        <div className="border-t border-gray-100 p-4 flex-shrink-0">
          <div className={`flex items-center gap-3 ${!isOpen && 'lg:justify-center'}`}>
            <div className="w-10 h-10 bg-evame-red/10 rounded-xl flex items-center justify-center flex-shrink-0 border-2 border-evame-red/20">
              <span className="text-evame-red font-bold text-sm">
                {user?.nom?.[0] || 'D'}
              </span>
            </div>
            <div className={`transition-opacity duration-300 flex-1 min-w-0 ${!isOpen && 'lg:opacity-0 lg:w-0 lg:flex-none'}`}>
              <p className="text-sm font-semibold text-gray-800 truncate">
                {user?.nom || 'David A. WAYITOU'}
              </p>
              <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                {user?.role || 'Super Admin'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className={`p-2 rounded-lg hover:bg-red-50 hover:text-evame-red transition-colors text-gray-400 ${!isOpen && 'lg:flex-none'}`}
              title="Déconnexion"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Toggle button - floating */}
        <button
          onClick={onToggle}
          className="absolute -right-3 top-1/2 transform -translate-y-1/2 hidden lg:flex items-center justify-center w-6 h-6 bg-white border border-gray-200 rounded-full shadow-md hover:shadow-lg transition-all"
        >
          {isOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </aside>
    </>
  );
};