import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Trophy,
  LayoutGrid,
  Ticket,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  Shield,
  ArrowLeftRight,
  Tag,
  Award,
  UserCircle,
  Gavel,
  ChevronDown,
  ScrollText,
  RefreshCw,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import ProtectedRoute from "./admin/ProtectedRoute";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import authService from "@/api/services/adminAuthService";

const menuItems = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { label: "Matchs", path: "/admin/matches", icon: Calendar },
  { label: "Équipes", path: "/admin/teams", icon: Trophy },
  { label: "Joueurs", path: "/admin/players", icon: UserCircle },
  { label: "Arbitres", path: "/admin/referees", icon: Gavel },
  { label: "Poules", path: "/admin/groups", icon: LayoutGrid },
  { label: "Tournois", path: "/admin/tournaments", icon: Award },
  { label: "Utilisateurs", path: "/admin/users", icon: Users },
  { label: "Admins", path: "/admin/admins", icon: Shield },
  { label: "Tickets", path: "/admin/tickets", icon: Ticket },
  { label: "Transactions", path: "/admin/transactions", icon: ArrowLeftRight },
  { label: "Coupons", path: "/admin/coupons", icon: Tag },
  { label: "Tournoi Coupons", path: "/admin/tournoi-coupons", icon: ScrollText },
  { label: "Paramètres", path: "/admin/settings", icon: Settings },
];

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, logout, refreshAdmin } = useAdminAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [localAdmin, setLocalAdmin] = useState(admin);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tokenExpiring, setTokenExpiring] = useState(false);
  const previousAdminIdRef = useRef<string | null>(null);
  // Prevent concurrent refreshes and track mount state
  const isRefreshingRef = useRef(false);
  const isMountedRef = useRef(true);

  const sidebarW = collapsed ? 72 : 260;

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  // Sync local admin state
  useEffect(() => {
    if (admin) {
      if (previousAdminIdRef.current && previousAdminIdRef.current !== admin.id) {
        setShowUserMenu(false);
      }
      previousAdminIdRef.current = admin.id;
      setLocalAdmin(admin);
    }
  }, [admin]);

  // Stable refresh function — won't cause useEffect loops
  const doRefresh = useCallback(async () => {
    if (isRefreshingRef.current || !authService.isAuthenticated()) return;
    isRefreshingRef.current = true;
    if (isMountedRef.current) setIsRefreshing(true);
    try {
      await refreshAdmin();
    } catch (error) {
      console.error('Erreur rafraîchissement:', error);
    } finally {
      isRefreshingRef.current = false;
      if (isMountedRef.current) setIsRefreshing(false);
    }
  }, [refreshAdmin]);

  // Refresh on mount only (no admin in deps — avoids loop)
  useEffect(() => {
    doRefresh();
    const interval = setInterval(doRefresh, 5 * 60 * 1000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — doRefresh is stable via useCallback

  // Token expiry check
  useEffect(() => {
    const checkToken = setInterval(() => {
      if (authService.isTokenExpiringSoon?.(2)) {
        setTokenExpiring(true);
      } else {
        setTokenExpiring(false);
      }
    }, 30000);
    return () => clearInterval(checkToken);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  const getInitials = () => {
    if (localAdmin?.nom) {
      return localAdmin.nom.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    }
    if (localAdmin?.email) return localAdmin.email.substring(0, 2).toUpperCase();
    return 'AD';
  };

  const getDisplayName = () => {
    if (localAdmin?.nom) return localAdmin.nom;
    if (localAdmin?.email) {
      const name = localAdmin.email.split('@')[0];
      return name.length > 15 ? name.substring(0, 12) + '...' : name;
    }
    return 'Admin';
  };

  if (!localAdmin && !admin) return null;

  return (
    <ProtectedRoute>
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Public+Sans:wght@300;400;500;600;700&display=swap');
          *, *::before, *::after { box-sizing: border-box; }
          .admin-root {
            display: flex; height: 100vh; width: 100vw; overflow: hidden;
            background: #F8F7FA; font-family: 'Public Sans', sans-serif;
          }
          .admin-sidebar {
            position: fixed; top: 0; left: 0; bottom: 0; z-index: 40;
            background: #fff; border-right: 1px solid #f0f0f0;
            display: flex; flex-direction: column; transition: width 0.3s ease;
            box-shadow: 4px 0 20px rgba(0,0,0,0.02), 1px 0 0 rgba(0,0,0,0.05);
          }
          .admin-sidebar__logo {
            height: 72px; display: flex; align-items: center;
            padding: 0 20px; border-bottom: 1px solid #f0f0f0; flex-shrink: 0;
          }
          .admin-sidebar__nav {
            flex: 1; overflow-y: auto; overflow-x: hidden; padding: 20px 12px;
            scrollbar-width: thin; scrollbar-color: rgba(0,107,63,0.2) transparent;
          }
          .admin-sidebar__nav::-webkit-scrollbar { width: 4px; }
          .admin-sidebar__nav::-webkit-scrollbar-track { background: transparent; }
          .admin-sidebar__nav::-webkit-scrollbar-thumb { background: rgba(0,107,63,0.2); border-radius: 20px; }
          .admin-sidebar__footer { padding: 12px; border-top: 1px solid #f0f0f0; flex-shrink: 0; }
          .admin-body {
            display: flex; flex-direction: column; height: 100vh; overflow: hidden;
            transition: margin-left 0.3s ease; flex: 1; min-width: 0;
          }
          .admin-header {
            height: 72px; flex-shrink: 0; background: #fff; border-bottom: 1px solid #f0f0f0;
            display: flex; align-items: center; justify-content: space-between;
            padding: 0 32px; z-index: 30; box-shadow: 0 2px 12px rgba(0,0,0,0.02);
          }
          .admin-main { flex: 1; overflow-y: auto; overflow-x: hidden; background: #F8F7FA; }
          .admin-main__inner { padding: 28px 32px; }
          .menu-item {
            display: flex; align-items: center; gap: 12px; padding: 10px 12px;
            border-radius: 12px; font-size: 14px; font-weight: 500; color: #64748B;
            text-decoration: none; transition: background 0.15s ease, color 0.15s ease;
            white-space: nowrap; overflow: hidden;
          }
          .menu-item:hover { background: rgba(0,107,63,0.04); color: #006B3F; }
          .menu-item.active {
            background: linear-gradient(135deg, #006B3F 0%, #00925a 100%);
            color: #fff; box-shadow: 0 6px 16px rgba(0,107,63,0.25);
          }
          .menu-item.collapsed-item { justify-content: center; }
          .header-search:focus-within { border-color: #006B3F !important; box-shadow: 0 0 0 3px rgba(0,107,63,0.1) !important; }
          .section-label {
            font-size: 10px; font-weight: 600; color: #94a3b8;
            text-transform: uppercase; letter-spacing: 0.08em;
            padding: 0 12px; margin-bottom: 12px;
          }
          .logo-icon {
            width: 40px; height: 40px; border-radius: 12px;
            background: linear-gradient(145deg, #006B3F 0%, #00a85a 100%);
            box-shadow: 0 8px 16px -4px rgba(0,107,63,0.3);
            display: flex; align-items: center; justify-content: center; flex-shrink: 0;
          }
          .avatar-xs {
            width: 32px; height: 32px; border-radius: 8px;
            background: linear-gradient(135deg, #006B3F, #00925a);
            color: #fff; font-weight: 700; font-size: 12px;
            display: flex; align-items: center; justify-content: center;
            box-shadow: 0 2px 8px rgba(0,107,63,0.25); flex-shrink: 0;
          }
          .btn-ghost {
            display: flex; align-items: center; gap: 12px; width: 100%;
            padding: 10px 12px; border-radius: 12px; font-size: 14px; font-weight: 500;
            color: #64748B; background: none; border: none; cursor: pointer;
            transition: background 0.15s, color 0.15s; text-align: left;
            white-space: nowrap; overflow: hidden;
          }
          .btn-ghost:hover { background: #f1f5f9; color: #1E293B; }
          .btn-ghost.danger:hover { background: #fff0f0; color: #dc2626; }
          .btn-ghost.collapsed-item { justify-content: center; }
          .dropdown-menu {
            position: absolute; right: 0; top: calc(100% + 8px); width: 280px;
            background: #fff; border-radius: 14px;
            box-shadow: 0 12px 40px rgba(0,0,0,0.1), 0 2px 8px rgba(0,0,0,0.06);
            border: 1px solid #f0f0f0; padding: 6px; z-index: 50;
          }
          .dropdown-item {
            display: block; width: 100%; text-align: left; padding: 9px 12px;
            border-radius: 8px; font-size: 13px; font-weight: 500; color: #4B5563;
            background: none; border: none; cursor: pointer; transition: background 0.12s, color 0.12s;
          }
          .dropdown-item:hover { background: #f8fafb; color: #006B3F; }
          .dropdown-item.danger:hover { background: #fff0f0; color: #dc2626; }
          .notif-btn {
            position: relative; width: 38px; height: 38px; border-radius: 10px;
            display: flex; align-items: center; justify-content: center;
            background: none; border: none; cursor: pointer; color: #64748B; transition: background 0.15s;
          }
          .notif-btn:hover { background: #f1f5f9; color: #1E293B; }
          .notif-dot {
            position: absolute; top: 7px; right: 7px; width: 7px; height: 7px;
            border-radius: 50%; background: #FFCB00; border: 2px solid #fff;
          }
          .user-btn {
            display: flex; align-items: center; gap: 10px; padding: 5px 8px 5px 5px;
            border-radius: 12px; background: none; border: 1px solid transparent;
            cursor: pointer; transition: background 0.15s; position: relative;
          }
          .user-btn:hover { background: #f1f5f9; }
          .user-btn.expiring { border-color: #FFCB00; background: #FFFBEA; }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          .spin { animation: spin 1s linear infinite; }
          .token-warning {
            position: fixed; bottom: 20px; right: 20px; background: #FFFBEA;
            border: 1px solid #FFCB00; border-radius: 8px; padding: 8px 12px;
            font-size: 12px; color: #8B6200; display: flex; align-items: center; gap: 8px; z-index: 100;
          }
        `}</style>

        <div className="admin-root">
          {/* SIDEBAR */}
          <aside className="admin-sidebar" style={{ width: sidebarW }}>
            <div className="admin-sidebar__logo">
              <div className="logo-icon">
                <Trophy style={{ width: 20, height: 20, color: "#fff" }} />
              </div>
              {!collapsed && (
                <div style={{ marginLeft: 12, display: "flex", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, fontSize: 18, color: "#1E293B", letterSpacing: "-0.02em" }}>
                    ZEMOZ
                  </span>
                  <span style={{ marginLeft: 8, fontSize: 10, fontWeight: 600, background: "#E8F5E9", color: "#006B3F", padding: "2px 7px", borderRadius: 6 }}>
                    Admin
                  </span>
                </div>
              )}
            </div>

            <div className="admin-sidebar__nav">
              {!collapsed && <p className="section-label">Menu Principal</p>}
              <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {menuItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`menu-item${isActive ? " active" : ""}${collapsed ? " collapsed-item" : ""}`}
                      title={collapsed ? item.label : undefined}
                    >
                      <item.icon style={{ width: 18, height: 18, flexShrink: 0 }} />
                      {!collapsed && (
                        <>
                          <span style={{ flex: 1 }}>{item.label}</span>
                          {isActive && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(255,255,255,0.5)" }} />}
                        </>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="admin-sidebar__footer">
              <button onClick={handleLogout} className={`btn-ghost danger${collapsed ? " collapsed-item" : ""}`}>
                <LogOut style={{ width: 18, height: 18, flexShrink: 0 }} />
                {!collapsed && "Déconnexion"}
              </button>
              <button onClick={() => setCollapsed(!collapsed)} className={`btn-ghost${collapsed ? " collapsed-item" : ""}`} style={{ marginTop: 4 }}>
                {collapsed
                  ? <ChevronRight style={{ width: 18, height: 18 }} />
                  : <ChevronLeft style={{ width: 18, height: 18 }} />}
                {!collapsed && "Réduire"}
              </button>
            </div>
          </aside>

          {/* RIGHT COLUMN */}
          <div className="admin-body" style={{ marginLeft: sidebarW }}>
            <header className="admin-header">
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1E293B", margin: 0 }}>
                  {menuItems.find(i => i.path === location.pathname)?.label ?? "Dashboard"}
                </h2>
                <p style={{ fontSize: 11, color: "#94a3b8", margin: "3px 0 0" }}>
                  {new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                {/* Search */}
                <div className="header-search" style={{ display: "flex", alignItems: "center", gap: 8, background: "#f8fafc", borderRadius: 10, padding: "8px 14px", width: 280, border: "1px solid #e8edf2", transition: "all 0.2s" }}>
                  <Search style={{ width: 15, height: 15, color: "#94a3b8", flexShrink: 0 }} />
                  <input type="text" placeholder="Rechercher (Ctrl+K)" style={{ background: "none", border: "none", outline: "none", fontSize: 13, color: "#4B5563", width: "100%" }} />
                  <span style={{ fontSize: 10, fontWeight: 500, color: "#cbd5e1", background: "#fff", padding: "2px 5px", border: "1px solid #e8edf2", borderRadius: 4 }}>⌘K</span>
                </div>

                {/* Notifications */}
                <button className="notif-btn">
                  <Bell style={{ width: 18, height: 18 }} />
                  <span className="notif-dot" />
                </button>

                {/* Refresh button — hidden spinner removed from user card */}
                <button className="notif-btn" onClick={doRefresh} disabled={isRefreshing} title="Rafraîchir les données">
                  <RefreshCw style={{ width: 18, height: 18, animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
                </button>

                {/* User menu */}
                <div style={{ position: "relative" }}>
                  <button className={`user-btn${tokenExpiring ? ' expiring' : ''}`} onClick={() => setShowUserMenu(v => !v)}>
                    <div className="avatar-xs">{getInitials()}</div>
                    <div style={{ textAlign: "left" }}>
                      {/* NO spinner here anymore */}
                      <p style={{ fontSize: 13, fontWeight: 600, color: "#1E293B", margin: 0, lineHeight: 1.3 }}>
                        {getDisplayName()}
                        {tokenExpiring && <span style={{ marginLeft: 6, fontSize: 10, color: '#B45309' }}>⚠️</span>}
                      </p>
                      <p style={{ fontSize: 11, color: "#94a3b8", margin: 0 }}>
                        {localAdmin?.email || "Administrateur"}
                      </p>
                    </div>
                    <ChevronDown style={{ width: 14, height: 14, color: "#94a3b8" }} />
                  </button>

                  {showUserMenu && (
                    <>
                      <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setShowUserMenu(false)} />
                      <div className="dropdown-menu">
                        <div style={{ padding: "12px", borderBottom: "1px solid #f0f0f0" }}>
                          <p style={{ fontSize: 11, color: "#94a3b8", margin: "0 0 4px" }}>Connecté en tant que</p>
                          <p style={{ fontSize: 13, fontWeight: 600, color: "#1E293B", margin: "0 0 2px" }}>{localAdmin?.nom || "Administrateur"}</p>
                          <p style={{ fontSize: 11, color: "#64748B", margin: 0 }}>{localAdmin?.email}</p>
                          {localAdmin?.id && <p style={{ fontSize: 10, color: "#94a3b8", margin: "4px 0 0" }}>ID: {localAdmin.id}</p>}
                        </div>
                        <button className="dropdown-item" onClick={() => { setShowUserMenu(false); doRefresh(); }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <RefreshCw size={14} />
                            <span>Rafraîchir</span>
                          </div>
                        </button>
                        <button className="dropdown-item" onClick={() => { setShowUserMenu(false); navigate("/admin/profile"); }}>Mon profil</button>
                        <button className="dropdown-item" onClick={() => { setShowUserMenu(false); navigate("/admin/settings"); }}>Paramètres</button>
                        <div style={{ borderTop: "1px solid #f0f0f0", margin: "4px 0" }} />
                        <button className="dropdown-item danger" onClick={() => { setShowUserMenu(false); handleLogout(); }}>Déconnexion</button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </header>

            <main className="admin-main">
              <div className="admin-main__inner">{children}</div>
            </main>
          </div>
        </div>

        {tokenExpiring && (
          <div className="token-warning">
            <RefreshCw size={14} className="spin" />
            <span>Session expire bientôt — Rafraîchissement automatique...</span>
          </div>
        )}
      </>
    </ProtectedRoute>
  );
};

export default AdminLayout;