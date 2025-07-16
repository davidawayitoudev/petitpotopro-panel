import { Menu, Bell, Wallet, ChevronDown, User, LogOut, Info, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const Header = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <header className="bg-gradient-to-r from-primary to-primary-hover text-primary-foreground shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center font-bold text-accent-foreground">
              Z
            </div>
            <h1 className="text-xl font-bold">Zemoz</h1>
          </div>

          {/* User Actions - only show when authenticated */}
          {user && (
            <div className="flex items-center gap-3">
              {/* Wallet Balance */}
              <div className="bg-primary-hover/30 px-3 py-1.5 rounded-lg flex items-center gap-2">
                <Wallet className="h-4 w-4" />
                <span className="text-sm font-semibold">2,500 FCFA</span>
              </div>
              
              {/* Notifications */}
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-hover relative">
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-secondary rounded-full text-xs"></span>
              </Button>

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="text-primary-foreground hover:bg-primary-hover flex items-center gap-2">
                    <Menu className="h-5 w-5" />
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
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
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Se déconnecter
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;