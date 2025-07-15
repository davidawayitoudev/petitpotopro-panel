import { Menu, Bell, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

const Header = () => {
  return (
    <header className="bg-gradient-to-r from-primary to-primary-hover text-primary-foreground shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Logo and Menu */}
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-hover">
              <Menu className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center font-bold text-accent-foreground">
                Z
              </div>
              <h1 className="text-xl font-bold">Zemoz</h1>
            </div>
          </div>

          {/* User Actions */}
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
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;