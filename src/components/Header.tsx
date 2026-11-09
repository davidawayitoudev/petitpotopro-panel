import React, { useState } from 'react';
import { useNavigate, useLocation } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { useAuth } from "@/contexts/AuthContext";
import { Plus, Search, User, ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
// import { NotificationCenter } from "@/components/NotificationCenter";
import { cn } from "@/lib/utils";

interface HeaderProps {
  showBack?: boolean;
  title?: React.ReactNode;
  subtitle?: string;
  rightActions?: React.ReactNode;
  className?: string;
  transparent?: boolean;
  onBack?: () => void;
  onSearch?: (query: string) => void;
}

const Header = ({ 
  showBack = false, 
  title, 
  subtitle, 
  rightActions, 
  className,
  transparent = false,
  onBack,
  onSearch
}: HeaderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { balance } = useWallet();
  const { user } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  
  const path = location.pathname;
  
  // Masquer le header sur les pages d'administration et d'authentification si pas de props spécifiques
  if (!title && !showBack && (path.startsWith('/admin') || path.startsWith('/auth'))) {
    return null;
  }

  // Configuration de l'affichage par défaut selon la route (si pas de props override)
  const isDefaultHeader = !title && !showBack && !rightActions;
  
  const showWallet = !!user && isDefaultHeader && ['/', '/paris', '/wallet'].includes(path);
  const showSearch = isDefaultHeader && path === '/';
  const showProfileIcon = !!user && isDefaultHeader && ['/', '/paris', '/wallet'].includes(path);
  const showNotif = !!user && isDefaultHeader && ['/', '/paris', '/wallet', '/profile'].includes(path);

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
          : "bg-primary text-white shadow-md",
        className
      )}>
        {isSearchOpen ? (
          <div className="flex items-center w-full gap-2 animate-in fade-in duration-200">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input 
                autoFocus
                className="w-full bg-white/10 border-transparent text-white placeholder:text-white/50 pl-9 h-10 rounded-full focus-visible:ring-0 focus-visible:bg-white/20"
                placeholder="Rechercher une équipe, une ligue..."
                onChange={(e) => onSearch?.(e.target.value)}
              />
            </div>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => {
                setIsSearchOpen(false);
                onSearch?.(""); // Clear search on close
              }}
              className="text-white hover:bg-white/10 rounded-full shrink-0"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        ) : (
          <>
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
                <div className="flex items-center gap-2 bg-primary-hover px-3 py-1.5 rounded-full cursor-pointer hover:bg-primary-hover transition-colors" onClick={() => navigate('/wallet')}>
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
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-white hover:bg-white/10 rounded-full h-9 w-9"
                      onClick={() => setIsSearchOpen(true)}
                    >
                      <Search className="w-5 h-5" />
                    </Button>
                  )}
                  
                  {showProfileIcon && (
                    <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 rounded-full h-9 w-9" onClick={() => navigate('/profile')}>
                      <User className="w-5 h-5" />
                    </Button>
                  )}

                  {/* {showNotif && (
                    <div className="text-white [&_button]:text-white [&_button]:hover:bg-white/10 [&_button]:rounded-full [&_button]:h-9 [&_button]:w-9">
                      <NotificationCenter />
                    </div>
                  )} */}
                </>
              )}
            </div>
          </>
        )}
      </header>
      {/* Spacer pour compenser le header fixe */}
      <div className="h-[60px]" />
    </>
  );
};
export default Header;