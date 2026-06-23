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
  Newspaper,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import ProtectedRoute from "./admin/ProtectedRoute";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import authService from "@/api/services/adminAuthService";
import { AdminToastProvider } from "@/components/ui/AdminToast";

const menuGroups = [
  {
    label: "Général",
    items: [
      { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
      { label: "Matchs", path: "/admin/matches", icon: Calendar },
      { label: "Tournois", path: "/admin/tournaments", icon: Award },
      { label: "Poules", path: "/admin/groups", icon: LayoutGrid },
    ],
  },
  {
    label: "Entités",
    items: [
      { label: "Équipes", path: "/admin/teams", icon: Trophy },
      { label: "Joueurs", path: "/admin/players", icon: UserCircle },
      { label: "Arbitres", path: "/admin/referees", icon: Gavel },
    ],
  },
  {
    label: "Gestion",
    items: [
      { label: "Utilisateurs", path: "/admin/users", icon: Users },
      { label: "Admins", path: "/admin/admins", icon: Shield },
      { label: "Tickets", path: "/admin/tickets", icon: Ticket },
      { label: "Transactions", path: "/admin/transactions", icon: ArrowLeftRight },
      { label: "Coupons", path: "/admin/coupons", icon: Tag },
      { label: "Tournoi Coupons", path: "/admin/tournoi-coupons", icon: ScrollText },
      { label: "Informations", path: "/admin/informations", icon: Newspaper },
    ],
  },
];

const allMenuItems = menuGroups.flatMap(g => g.items);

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
  const isRefreshingRef = useRef(false);
  const isMountedRef = useRef(true);

  const sidebarW = collapsed ? 64 : 240;

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (admin) {
      if (previousAdminIdRef.current && previousAdminIdRef.current !== admin.id) {
        setShowUserMenu(false);
      }
      previousAdminIdRef.current = admin.id;
      setLocalAdmin(admin);
    }
  }, [admin]);

  const doRefresh = useCallback(async () => {
    if (isRefreshingRef.current || !authService.isAuthenticated()) return;
    isRefreshingRef.current = true;
    if (isMountedRef.current) setIsRefreshing(true);
    try {
      await refreshAdmin();
    } catch (error) {
    } finally {
      isRefreshingRef.current = false;
      if (isMountedRef.current) setIsRefreshing(false);
    }
  }, [refreshAdmin]);

  useEffect(() => {
    doRefresh();
    const interval = setInterval(doRefresh, 5 * 60 * 1000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    if (localAdmin?.nom) return localAdmin.nom.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
    if (localAdmin?.email) return localAdmin.email.substring(0, 2).toUpperCase();
    return 'AD';
  };

  const getDisplayName = () => {
    if (localAdmin?.nom) return localAdmin.nom;
    if (localAdmin?.email) {
      const name = localAdmin.email.split('@')[0];
      return name.length > 16 ? name.substring(0, 13) + '…' : name;
    }
    return 'Admin';
  };

  const currentPage = allMenuItems.find(i => i.path === location.pathname);

  if (!localAdmin && !admin) return null;

  return (
    <AdminToastProvider>
    <ProtectedRoute>
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&family=DM+Mono:wght@400;500&display=swap');

          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

          :root {
            --brand:        #00623A;
            --brand-mid:    #007B48;
            --brand-light:  #E6F4EE;
            --brand-faint:  #F2FAF6;
            --accent:       #F5C800;
            --surface:      #FFFFFF;
            --surface-2:    #F7F8FA;
            --surface-3:    #EFF0F3;
            --border:       #E8EAED;
            --text-1:       #111318;
            --text-2:       #4B5260;
            --text-3:       #8C919E;
            --danger:       #D93025;
            --danger-bg:    #FEF0EF;
            --warning:      #E37400;
            --warning-bg:   #FFF8E6;
            --radius-sm:    6px;
            --radius-md:    9px;
            --radius-lg:    13px;
            --shadow-sm:    0 1px 3px rgba(0,0,0,.07), 0 1px 2px rgba(0,0,0,.04);
            --shadow-md:    0 4px 16px rgba(0,0,0,.07), 0 1px 4px rgba(0,0,0,.04);
            --shadow-lg:    0 12px 40px rgba(0,0,0,.10), 0 2px 8px rgba(0,0,0,.05);
            --font:         'DM Sans', sans-serif;
            --mono:         'DM Mono', monospace;
            --transition:   0.2s cubic-bezier(.4,0,.2,1);
          }

          .al-root {
            display: flex; height: 100vh; width: 100vw; overflow: hidden;
            background: var(--surface-2); font-family: var(--font);
            color: var(--text-1); font-size: 13px;
          }

          /* ── SIDEBAR ── */
          .al-sidebar {
            position: fixed; inset: 0 auto 0 0; z-index: 40;
            background: var(--surface);
            border-right: 1px solid var(--border);
            display: flex; flex-direction: column;
            transition: width var(--transition);
            overflow: hidden;
          }

          /* Brand bar */
          .al-brand {
            height: 56px; flex-shrink: 0;
            display: flex; align-items: center; gap: 10px;
            padding: 0 16px;
            border-bottom: 1px solid var(--border);
          }
          .al-brand__mark {
            width: 32px; height: 32px; border-radius: var(--radius-md); flex-shrink: 0;
            background: var(--brand);
            display: flex; align-items: center; justify-content: center;
          }
          .al-brand__mark svg { color: #fff; width: 15px; height: 15px; }
          .al-brand__name {
            font-size: 14px; font-weight: 600; color: var(--text-1);
            letter-spacing: -0.02em; white-space: nowrap;
          }
          .al-brand__badge {
            font-size: 9px; font-weight: 600; letter-spacing: 0.05em;
            background: var(--brand-light); color: var(--brand);
            padding: 2px 6px; border-radius: 4px; text-transform: uppercase;
            white-space: nowrap;
          }

          /* Nav */
          .al-nav {
            flex: 1; overflow-y: auto; overflow-x: hidden;
            padding: 12px 8px;
            scrollbar-width: none;
          }
          .al-nav::-webkit-scrollbar { display: none; }

          .al-nav__group { margin-bottom: 4px; }
          .al-nav__label {
            font-size: 9.5px; font-weight: 600; color: var(--text-3);
            text-transform: uppercase; letter-spacing: 0.09em;
            padding: 8px 8px 4px; white-space: nowrap; overflow: hidden;
            display: block;
          }

          .al-nav__item {
            display: flex; align-items: center; gap: 9px;
            padding: 7px 8px; border-radius: var(--radius-md);
            font-size: 12.5px; font-weight: 500; color: var(--text-2);
            text-decoration: none;
            transition: background var(--transition), color var(--transition);
            white-space: nowrap; overflow: hidden; position: relative;
          }
          .al-nav__item svg { width: 15px; height: 15px; flex-shrink: 0; }
          .al-nav__item:hover { background: var(--surface-2); color: var(--text-1); }
          .al-nav__item.active {
            background: var(--brand-light); color: var(--brand); font-weight: 600;
          }
          .al-nav__item.active svg { color: var(--brand); }
          .al-nav__item--center { justify-content: center; }

          /* Active pip */
          .al-nav__pip {
            width: 5px; height: 5px; border-radius: 50%;
            background: var(--brand); margin-left: auto; flex-shrink: 0;
          }

          /* Footer */
          .al-sidebar__footer {
            flex-shrink: 0; padding: 8px; border-top: 1px solid var(--border);
            display: flex; flex-direction: column; gap: 2px;
          }
          .al-footer-btn {
            display: flex; align-items: center; gap: 9px;
            padding: 7px 8px; border-radius: var(--radius-md);
            font-size: 12.5px; font-weight: 500; color: var(--text-2);
            background: none; border: none; cursor: pointer; width: 100%;
            transition: background var(--transition), color var(--transition);
            white-space: nowrap; overflow: hidden;
          }
          .al-footer-btn svg { width: 15px; height: 15px; flex-shrink: 0; }
          .al-footer-btn:hover { background: var(--surface-2); color: var(--text-1); }
          .al-footer-btn.danger:hover { background: var(--danger-bg); color: var(--danger); }
          .al-footer-btn--center { justify-content: center; }

          /* ── BODY ── */
          .al-body {
            display: flex; flex-direction: column; height: 100vh; overflow: hidden;
            transition: margin-left var(--transition); flex: 1; min-width: 0;
          }

          /* Header */
          .al-header {
            height: 56px; flex-shrink: 0;
            background: var(--surface); border-bottom: 1px solid var(--border);
            display: flex; align-items: center; justify-content: space-between;
            padding: 0 24px; z-index: 30;
          }
          .al-header__title { font-size: 13.5px; font-weight: 600; color: var(--text-1); }
          .al-header__date  { font-size: 11px; color: var(--text-3); margin-top: 1px; }

          .al-header__actions { display: flex; align-items: center; gap: 8px; }

          /* User button */
          .al-user-btn {
            display: flex; align-items: center; gap: 8px;
            padding: 5px 8px 5px 5px; border-radius: var(--radius-md);
            background: none; border: 1px solid transparent;
            cursor: pointer; transition: background var(--transition);
          }
          .al-user-btn:hover { background: var(--surface-2); }
          .al-user-btn.expiring { border-color: var(--accent); background: var(--warning-bg); }
          .al-user-btn svg { width: 13px; height: 13px; color: var(--text-3); flex-shrink: 0; }

          .al-avatar {
            width: 28px; height: 28px; border-radius: var(--radius-sm); flex-shrink: 0;
            background: var(--brand); color: #fff;
            font-weight: 700; font-size: 10.5px; font-family: var(--mono);
            display: flex; align-items: center; justify-content: center;
          }
          .al-user-name { font-size: 12px; font-weight: 600; color: var(--text-1); line-height: 1.3; }
          .al-user-role { font-size: 10.5px; color: var(--text-3); }

          /* Dropdown */
          .al-dropdown {
            position: absolute; right: 0; top: calc(100% + 6px);
            width: 240px; background: var(--surface);
            border: 1px solid var(--border); border-radius: var(--radius-lg);
            box-shadow: var(--shadow-lg); padding: 4px; z-index: 50;
          }
          .al-dropdown__header {
            padding: 10px 10px 10px;
            border-bottom: 1px solid var(--border); margin-bottom: 4px;
          }
          .al-dropdown__label { font-size: 10px; color: var(--text-3); margin-bottom: 3px; }
          .al-dropdown__uname { font-size: 12.5px; font-weight: 600; color: var(--text-1); }
          .al-dropdown__email { font-size: 11px; color: var(--text-2); margin-top: 1px; }
          .al-dropdown__item {
            display: block; width: 100%; text-align: left;
            padding: 7px 10px; border-radius: var(--radius-sm);
            font-size: 12px; font-weight: 500; color: var(--text-2);
            background: none; border: none; cursor: pointer;
            transition: background var(--transition), color var(--transition);
          }
          .al-dropdown__item:hover { background: var(--surface-2); color: var(--text-1); }
          .al-dropdown__item.danger:hover { background: var(--danger-bg); color: var(--danger); }
          .al-dropdown__sep { height: 1px; background: var(--border); margin: 4px 0; }

          /* Main content */
          .al-main { flex: 1; overflow-y: auto; overflow-x: hidden; background: var(--surface-2); }
          .al-main__inner { padding: 24px; }

          /* Token warning */
          .al-token-warning {
            position: fixed; bottom: 16px; right: 16px;
            background: var(--warning-bg); border: 1px solid var(--accent);
            border-radius: var(--radius-md); padding: 7px 12px;
            font-size: 11.5px; color: var(--warning);
            display: flex; align-items: center; gap: 7px; z-index: 100;
            box-shadow: var(--shadow-sm);
          }

          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          .spin { animation: spin 1s linear infinite; }
        `}</style>

        <div className="al-root">
          {/* ── SIDEBAR ── */}
          <aside className="al-sidebar" style={{ width: sidebarW }}>

            {/* Brand */}
            <div className="al-brand">
              <div className="al-brand__mark">
                <Trophy />
              </div>
              {!collapsed && (
                <>
                  <span className="al-brand__name">Petitpoto</span>
                  <span className="al-brand__badge">Admin</span>
                  <button
                    onClick={() => setCollapsed(!collapsed)}
                    className={`al-footer-btn${collapsed ? " al-footer-btn--center" : ""}`}
                    title={collapsed ? "Développer" : undefined}
                  >
                    {collapsed ? <ChevronRight /> : <ChevronLeft />}
                  </button>
                </>
              )}
            </div>

            {/* Nav */}
            <nav className="al-nav">
              {menuGroups.map((group) => (
                <div className="al-nav__group" key={group.label}>
                  {!collapsed && <span className="al-nav__label">{group.label}</span>}
                  {group.items.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`al-nav__item${isActive ? " active" : ""}${collapsed ? " al-nav__item--center" : ""}`}
                        title={collapsed ? item.label : undefined}
                      >
                        <item.icon />
                        {!collapsed && (
                          <>
                            <span style={{ flex: 1 }}>{item.label}</span>
                            {isActive && <span className="al-nav__pip" />}
                          </>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Footer */}
            <div className="al-sidebar__footer">
              <button
                onClick={handleLogout}
                className={`al-footer-btn danger${collapsed ? " al-footer-btn--center" : ""}`}
                title={collapsed ? "Déconnexion" : undefined}
              >
                <LogOut />
                {!collapsed && "Déconnexion"}
              </button>
              <button
                onClick={() => setCollapsed(!collapsed)}
                className={`al-footer-btn${collapsed ? " al-footer-btn--center" : ""}`}
                title={collapsed ? "Développer" : undefined}
              >
                {collapsed ? <ChevronRight /> : <ChevronLeft />}
                {!collapsed && "Réduire"}
              </button>
            </div>
          </aside>

          {/* ── RIGHT COLUMN ── */}
          <div className="al-body" style={{ marginLeft: sidebarW }}>

            {/* Header */}
            <header className="al-header">
              <div>
                <p className="al-header__title">
                  {currentPage?.label ?? "Dashboard"}
                </p>
                <p className="al-header__date">
                  {new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </p>
              </div>

              <div className="al-header__actions">
                {/* User menu */}
                <div style={{ position: "relative" }}>
                  <button
                    className={`al-user-btn${tokenExpiring ? " expiring" : ""}`}
                    onClick={() => setShowUserMenu(v => !v)}
                  >
                    <div className="al-avatar">{getInitials()}</div>
                    <div style={{ textAlign: "left" }}>
                      <p className="al-user-name">
                        {getDisplayName()}
                        {tokenExpiring && <span style={{ marginLeft: 5, fontSize: 9, color: "var(--warning)" }}>⚠</span>}
                      </p>
                      <p className="al-user-role">Administrateur</p>
                    </div>
                    <ChevronDown />
                  </button>

                  {showUserMenu && (
                    <>
                      <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setShowUserMenu(false)} />
                      <div className="al-dropdown">
                        <div className="al-dropdown__header">
                          <p className="al-dropdown__label">Connecté en tant que</p>
                          <p className="al-dropdown__uname">{localAdmin?.nom || "Administrateur"}</p>
                          <p className="al-dropdown__email">{localAdmin?.email}</p>
                        </div>
                        <button
                          className="al-dropdown__item"
                          onClick={() => { setShowUserMenu(false); navigate("/admin/profile"); }}
                        >
                          Mon profil
                        </button>
                        <div className="al-dropdown__sep" />
                        <button
                          className="al-dropdown__item danger"
                          onClick={() => { setShowUserMenu(false); handleLogout(); }}
                        >
                          Déconnexion
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </header>

            {/* Main */}
            <main className="al-main">
              <div className="al-main__inner">{children}</div>
            </main>
          </div>
        </div>

        {tokenExpiring && (
          <div className="al-token-warning">
            <RefreshCw size={13} className="spin" />
            <span>Session expire bientôt — Rafraîchissement automatique…</span>
          </div>
        )}
      </>
    </ProtectedRoute>
    </AdminToastProvider>
  );
};

export default AdminLayout;