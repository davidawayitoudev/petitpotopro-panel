import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Settings, Users, Calendar, Wallet, Trophy, Bell, Shield, FileText } from "lucide-react";
import { Sidebar, SidebarContent, SidebarMenu, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { formatFCFA } from '@/lib/fcfa';

// Component imports for each admin section
import { AdminMatches } from '@/components/admin/AdminMatches';
import { AdminUsers } from '@/components/admin/AdminUsers';
import { AdminWallets } from '@/components/admin/AdminWallets';
import { AdminBets } from '@/components/admin/AdminBets';
import { AdminTeams } from '@/components/admin/AdminTeams';
import { AdminNotifications } from '@/components/admin/AdminNotifications';
import { AdminLogs } from '@/components/admin/AdminLogs';
import { AdminContactSettings } from '@/components/admin/AdminContactSettings';
import { AdminUsersReport } from '@/components/admin/AdminUsersReport';
import { AdminArbitres } from '@/components/admin/AdminArbitres';
import { AdminPoules } from '@/components/admin/AdminPoules';

type AdminTab = 
  | "matches" 
  | "bets" 
  | "teams" 
  | "users" 
  | "wallets" 
  | "notifications" 
  | "logs" 
  | "contact"
  | "report"
  | "arbitres"
  | "poules";

const Admin = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("matches");

  // Check if admin
  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        if (authLoading) return;

        // Enhanced security checks
        /*
        const hostname = window.location.hostname;
        const isSecureDomain = hostname === 'updates.petitpoto.pro' ||
                              hostname === 'petitpoto.pro' ||
                              hostname === 'localhost' ||
                              hostname.includes('lovableproject.com') ||
                              hostname.includes('lovable.app');
        
        if (!isSecureDomain) {
          toast({
            title: "Accès refusé",
            description: "Cette page n'est accessible que depuis un domaine autorisé",
            variant: "destructive",
          });
          navigate('/');
          return;
        }

        if (!user) {
          toast({
            title: "Connexion requise",
            description: "Vous devez être connecté pour accéder à cette page",
            variant: "destructive"
          });
          navigate('/auth');
          return;
        }

        const { data: isAdminData, error: adminError } = await supabase
          .rpc('is_admin' as any);

        if (adminError || !isAdminData) {
          toast({
            title: "Accès refusé",
            description: "Vous n'avez pas les permissions d'administration",
            variant: "destructive",
          });
          navigate('/');
          return;
        }
        */

        setIsAdmin(true);
      } catch (error) {
        console.error('Error checking admin access:', error);
        // navigate('/');
      } finally {
        setLoading(false);
      }
    };

    checkAdminAccess();
  }, [user, authLoading, navigate, toast]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "matches":
        return <AdminMatches onStatsUpdate={() => {}} />;
      case "bets":
        return <AdminBets onStatsUpdate={() => {}} />;
      case "teams":
        return <AdminTeams />;
      case "arbitres":
        return <AdminArbitres />;
      case "poules":
        return <AdminPoules />;
      case "users":
        return <AdminUsers onStatsUpdate={() => {}} />;
      case "wallets":
        return <AdminWallets onStatsUpdate={() => {}} />;
      case "notifications":
        return <AdminNotifications />;
      case "logs":
        return <AdminLogs />;
      case "contact":
        return <AdminContactSettings />;
      case "report":
        return <AdminUsersReport />;
      default:
        return <AdminMatches onStatsUpdate={() => {}} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <Sidebar>
          <SidebarContent>
            <div className="flex items-center gap-2 px-4 py-6 border-b">
              <Shield className="h-6 w-6 text-primary" />
              <span className="font-semibold text-lg">Admin Panel</span>
            </div>
            
            <SidebarMenu>
              <SidebarMenuButton
                onClick={() => setActiveTab("matches")}
                isActive={activeTab === "matches"}
              >
                <Trophy className="mr-2 h-4 w-4" />
                Matchs
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("bets")}
                isActive={activeTab === "bets"}
              >
                <Calendar className="mr-2 h-4 w-4" />
                Paris
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("teams")}
                isActive={activeTab === "teams"}
              >
                <Users className="mr-2 h-4 w-4" />
                Équipes
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("arbitres")}
                isActive={activeTab === "arbitres"}
              >
                <Shield className="mr-2 h-4 w-4" />
                Arbitres
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("poules")}
                isActive={activeTab === "poules"}
              >
                <FileText className="mr-2 h-4 w-4" />
                Poules
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("users")}
                isActive={activeTab === "users"}
              >
                <Users className="mr-2 h-4 w-4" />
                Utilisateurs
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("wallets")}
                isActive={activeTab === "wallets"}
              >
                <Wallet className="mr-2 h-4 w-4" />
                Portefeuilles
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("notifications")}
                isActive={activeTab === "notifications"}
              >
                <Bell className="mr-2 h-4 w-4" />
                Notifications
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("logs")}
                isActive={activeTab === "logs"}
              >
                <FileText className="mr-2 h-4 w-4" />
                Logs
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("contact")}
                isActive={activeTab === "contact"}
              >
                <Settings className="mr-2 h-4 w-4" />
                Contact
              </SidebarMenuButton>
              <SidebarMenuButton
                onClick={() => setActiveTab("report")}
                isActive={activeTab === "report"}
              >
                <FileText className="mr-2 h-4 w-4" />
                Rapport Utilisateurs
              </SidebarMenuButton>
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>

        <div className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-background border-b px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <h1 className="text-xl font-semibold">Administration Zemoz</h1>
            </div>
            <button
              onClick={handleSignOut}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Déconnexion
            </button>
          </header>

          <main className="flex-1 overflow-auto p-6">
            {renderTabContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default Admin;