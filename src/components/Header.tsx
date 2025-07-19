import { Menu, Wallet, ChevronDown, User, Info, Trophy, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { NotificationCenter } from "./NotificationCenter";
import { WalletDisplay } from "./WalletDisplay";
import { SecurityStatusIndicator } from "./SecurityStatusIndicator";
const Header = () => {
  const {
    user,
    userProfile,
    signOut
  } = useAuth();
  const navigate = useNavigate();
  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };
  return <header className="bg-gradient-to-r from-primary to-primary-hover text-primary-foreground shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <img src="/lovable-uploads/2f0cd80f-d8e7-418e-b3d9-1999906915b2.png" alt="Zemoz Petitpoto Logo" className="w-8 h-8 object-contain" />
            <h1 className="font-bold text-base text-left">PetitPoto</h1>
          </div>

          {/* User Actions - only show when authenticated */}
          {user ? <div className="flex items-center gap-2 md:gap-3">
              {/* Security Status */}
              <SecurityStatusIndicator />
              
              {/* Wallet Display - hide on small screens */}
              <div className="hidden sm:block">
                <WalletDisplay />
              </div>
              
              <NotificationCenter />

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="text-primary-foreground hover:bg-primary-hover flex items-center gap-2 px-2 md:px-3">
                    <Menu className="h-5 w-5" />
                    <ChevronDown className="h-4 w-4 hidden sm:block" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-background border border-border z-50">
                  {/* Show wallet on mobile in menu */}
                  <div className="sm:hidden">
                    <div className="px-3 py-2 border-b border-border">
                      <div className="flex flex-col items-center space-y-2 text-center">
                        <WalletDisplay />
                      </div>
                    </div>
                  </div>
                  
                  <DropdownMenuItem onClick={() => navigate('/wallet')}>
                    <Wallet className="mr-2 h-4 w-4" />
                    Wallet
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/paris')}>
                    <Trophy className="mr-2 h-4 w-4" />
                    Paris
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/informations')}>
                    <Info className="mr-2 h-4 w-4" />
                    Informations
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </DropdownMenuItem>
                  
                  {userProfile?.is_admin && (
                    <DropdownMenuItem onClick={() => window.open('https://petitpoto.pro/admin', '_blank')}>
                      <User className="mr-2 h-4 w-4" />
                      Adm panel
                    </DropdownMenuItem>
                  )}
                  
                  <DropdownMenuSeparator />
                  
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Se déconnecter
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div> : <Button onClick={() => navigate('/auth')} className="bg-accent hover:bg-accent/90 text-accent-foreground px-3 md:px-4 text-sm md:text-base">
              Se connecter
            </Button>}
        </div>
      </div>
    </header>;
};
export default Header;