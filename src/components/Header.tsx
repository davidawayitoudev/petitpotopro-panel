import React from 'react';
import { useNavigate, useLocation } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { Plus, Search, User, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationCenter } from "@/components/NotificationCenter";
import { cn } from "@/lib/utils";

interface HeaderProps {
  showBack?: boolean;
  title?: React.ReactNode;
  subtitle?: string;
  rightActions?: React.ReactNode;
  className?: string;
  transparent?: boolean;
  onBack?: () => void;
}

const Header = ({ 
  showBack = false, 
  title, 
  subtitle, 
  rightActions, 
  className,
  transparent = false,
  onBack
}: HeaderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { balance } = useWallet();
  
  const path = location.pathname;
  
  // Masquer le header sur les pages d'administration et d'authentification si pas de props spécifiques
  if (!title && !showBack && (path.startsWith('/admin') || path.startsWith('/auth'))) {
    return null;
  }

  // Configuration de l'affichage par défaut selon la route (si pas de props override)
  const isDefaultHeader = !title && !showBack && !rightActions;
  
  const showWallet = isDefaultHeader && ['/', '/paris', '/wallet'].includes(path);
  const showSearch = isDefaultHeader && path === '/';
  const showProfileIcon = isDefaultHeader && ['/', '/paris', '/wallet'].includes(path);
  const showNotif = isDefaultHeader && ['/', '/paris', '/wallet', '/profile'].includes(path);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <>
      <header className={cn(
        "fixed top-0 left-0 right-0 z-50 px-4 py-3 flex items-center justify-between h-[60px] transition-all duration-200",
        transparent 
          ? "bg-white/80 backdrop-blur-sm shadow-sm text-gray-900" 
          : "bg-[#1a2c38] text-white shadow-md",
        className
      )}>
        {/* Section Gauche */}
        <div className="flex items-center flex-1 justify-start">
          {showBack ? (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleBack}
              className={cn("rounded-full", transparent ? "hover:bg-gray-100" : "text-white hover:bg-white/10")}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          ) : showWallet ? (
            <div className="flex items-center gap-2 bg-[#2c4a5c] px-3 py-1.5 rounded-full cursor-pointer hover:bg-[#3d5e70] transition-colors" onClick={() => navigate('/wallet')}>
              <span className="font-bold text-sm">{balance.toLocaleString()} F</span>
              <div className="bg-green-500 rounded-full p-0.5">
                <Plus className="w-3 h-3 text-white" />
              </div>
            </div>
          ) : null}
        </div>

        {/* Section Centre (Logo ou Titre) */}
        <div className="absolute left-1/2 transform -translate-x-1/2 text-center">
          {title ? (
            <div>
              <div className={cn("font-bold truncate max-w-[200px]", subtitle ? "text-sm" : "text-lg")}>
                {title}
              </div>
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
          ) : (
            <div className="font-black text-xl tracking-tighter cursor-pointer" onClick={() => navigate('/')}>
              PetitPoto
            </div>
          )}
        </div>

        {/* Section Droite (Icônes ou Actions) */}
        <div className="flex items-center flex-1 justify-end gap-1">
          {rightActions ? (
            rightActions
          ) : (
            <>
              {showSearch && (
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full h-9 w-9">
                  <Search className="w-5 h-5" />
                </Button>
              )}
              
              {showProfileIcon && (
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full h-9 w-9" onClick={() => navigate('/profile')}>
                  <User className="w-5 h-5" />
                </Button>
              )}

              {showNotif && (
                <div className="text-white [&_button]:text-white [&_button]:hover:bg-white/10 [&_button]:rounded-full [&_button]:h-9 [&_button]:w-9">
                  <NotificationCenter />
                </div>
              )}
            </>
          )}
        </div>
      </header>
      {/* Spacer pour compenser le header fixe */}
      <div className="h-[60px]" />
    </>
  );
};
export default Header;