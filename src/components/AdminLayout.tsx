// import { Link, useLocation, useNavigate } from "react-router-dom";
// import {
//   LayoutDashboard,
//   Users,
//   Calendar,
//   Trophy,
//   LayoutGrid,
//   Ticket,
//   Settings,
//   LogOut,
//   ChevronLeft,
//   ChevronRight,
//   Bell,
//   Search,
//   Shield,
//   ArrowLeftRight,
//   Tag,
//   Award,
//   UserCircle,
//   Gavel,
//   ChevronDown,
//   ScrollText,
//   RefreshCw,
//   Newspaper,
// } from "lucide-react";
// import { useState, useEffect, useRef, useCallback } from "react";
// import ProtectedRoute from "./admin/ProtectedRoute";
// import { useAdminAuth } from "@/contexts/AdminAuthContext";
// import authService from "@/api/services/adminAuthService";
// import { AdminToastProvider } from "@/components/ui/AdminToast";

// const menuGroups = [
//   {
//     label: "Général",
//     items: [
//       { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
//       { label: "Matchs", path: "/admin/matches", icon: Calendar },
//       { label: "Tournois", path: "/admin/tournaments", icon: Award },
//       { label: "Poules", path: "/admin/groups", icon: LayoutGrid },
//     ],
//   },
//   {
//     label: "Entités",
//     items: [
//       { label: "Équipes", path: "/admin/teams", icon: Trophy },
//       { label: "Joueurs", path: "/admin/players", icon: UserCircle },
//       { label: "Arbitres", path: "/admin/referees", icon: Gavel },
//     ],
//   },
//   {
//     label: "Gestion",
//     items: [
//       { label: "Utilisateurs", path: "/admin/users", icon: Users },
//       { label: "Admins", path: "/admin/admins", icon: Shield },
//       { label: "Tickets", path: "/admin/tickets", icon: Ticket },
//       { label: "Transactions", path: "/admin/transactions", icon: ArrowLeftRight },
//       { label: "Coupons", path: "/admin/coupons", icon: Tag },
//       { label: "Tournoi Coupons", path: "/admin/tournoi-coupons", icon: ScrollText },
//       { label: "Informations", path: "/admin/informations", icon: Newspaper },
//     ],
//   },
// ];

// const allMenuItems = menuGroups.flatMap(g => g.items);

// const AdminLayout = ({ children }: { children: React.ReactNode }) => {
//   const location = useLocation();
//   const navigate = useNavigate();
//   const { admin, logout, refreshAdmin } = useAdminAuth();
//   const [collapsed, setCollapsed] = useState(false);
//   const [showUserMenu, setShowUserMenu] = useState(false);
//   const [localAdmin, setLocalAdmin] = useState(admin);
//   const [isRefreshing, setIsRefreshing] = useState(false);
//   const [tokenExpiring, setTokenExpiring] = useState(false);
//   const previousAdminIdRef = useRef<string | null>(null);
//   const isRefreshingRef = useRef(false);
//   const isMountedRef = useRef(true);

//   const sidebarW = collapsed ? 64 : 240;

//   useEffect(() => {
//     isMountedRef.current = true;
//     return () => { isMountedRef.current = false; };
//   }, []);

//   useEffect(() => {
//     if (admin) {
//       if (previousAdminIdRef.current && previousAdminIdRef.current !== admin.id) {
//         setShowUserMenu(false);
//       }
//       previousAdminIdRef.current = admin.id;
//       setLocalAdmin(admin);
//     }
//   }, [admin]);

//   const doRefresh = useCallback(async () => {
//     if (isRefreshingRef.current || !authService.isAuthenticated()) return;
//     isRefreshingRef.current = true;
//     if (isMountedRef.current) setIsRefreshing(true);
//     try {
//       await refreshAdmin();
//     } catch (error) {
//     } finally {
//       isRefreshingRef.current = false;
//       if (isMountedRef.current) setIsRefreshing(false);
//     }
//   }, [refreshAdmin]);

//   useEffect(() => {
//     doRefresh();
//     const interval = setInterval(doRefresh, 5 * 60 * 1000);
//     return () => clearInterval(interval);
//   // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   useEffect(() => {
//     const checkToken = setInterval(() => {
//       if (authService.isTokenExpiringSoon?.(2)) {
//         setTokenExpiring(true);
//       } else {
//         setTokenExpiring(false);
//       }
//     }, 30000);
//     return () => clearInterval(checkToken);
//   }, []);

//   const handleLogout = () => {
//     logout();
//     navigate("/admin/login");
//   };

//   const getInitials = () => {
//     if (localAdmin?.nom) return localAdmin.nom.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
//     if (localAdmin?.email) return localAdmin.email.substring(0, 2).toUpperCase();
//     return 'AD';
//   };

//   const getDisplayName = () => {
//     if (localAdmin?.nom) return localAdmin.nom;
//     if (localAdmin?.email) {
//       const name = localAdmin.email.split('@')[0];
//       return name.length > 16 ? name.substring(0, 13) + '…' : name;
//     }
//     return 'Admin';
//   };

//   const currentPage = allMenuItems.find(i => i.path === location.pathname);

//   if (!localAdmin && !admin) return null;

//   return (
//     <AdminToastProvider>
//     <ProtectedRoute>
//       <>
//         <style>{`

//           *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

//           :root {
//             --brand:        hsl(var(--primary));
//             --brand-mid:    hsl(var(--primary-hover));
//             --brand-light:  hsl(var(--sand-100));
//             --brand-faint:  hsl(var(--sand-50));
//             --accent:       #F5C800;
//             --surface:      #FFFFFF;
//             --surface-2:    #F7F8FA;
//             --surface-3:    #EFF0F3;
//             --border:       #E8EAED;
//             --text-1:       #111318;
//             --text-2:       #4B5260;
//             --text-3:       #8C919E;
//             --danger:       #D93025;
//             --danger-bg:    #FEF0EF;
//             --warning:      #E37400;
//             --warning-bg:   #FFF8E6;
//             --radius-sm:    6px;
//             --radius-md:    9px;
//             --radius-lg:    13px;
//             --shadow-sm:    0 1px 3px rgba(0,0,0,.07), 0 1px 2px rgba(0,0,0,.04);
//             --shadow-md:    0 4px 16px rgba(0,0,0,.07), 0 1px 4px rgba(0,0,0,.04);
//             --shadow-lg:    0 12px 40px rgba(0,0,0,.10), 0 2px 8px rgba(0,0,0,.05);
//             --transition:   0.2s cubic-bezier(.4,0,.2,1);
//           }

//           .al-root {
//             display: flex; height: 100vh; width: 100vw; overflow: hidden;
//             background: var(--surface-2); font-family: var(--font);
//             color: var(--text-1); font-size: 13px;
//           }

//           /* ── SIDEBAR ── */
//           .al-sidebar {
//             position: fixed; inset: 0 auto 0 0; z-index: 40;
//             background: var(--surface);
//             border-right: 1px solid var(--border);
//             display: flex; flex-direction: column;
//             transition: width var(--transition);
//             overflow: hidden;
//           }

//           /* Brand bar */
//           .al-brand {
//             height: 56px; flex-shrink: 0;
//             display: flex; align-items: center; gap: 10px;
//             padding: 0 16px;
//             border-bottom: 1px solid var(--border);
//           }
//           .al-brand__mark {
//             width: 32px; height: 32px; border-radius: var(--radius-md); flex-shrink: 0;
//             background: var(--brand);
//             display: flex; align-items: center; justify-content: center;
//           }
//           .al-brand__mark svg { color: #fff; width: 15px; height: 15px; }
//           .al-brand__name {
//             font-size: 14px; font-weight: 600; color: var(--text-1);
//             letter-spacing: -0.02em; white-space: nowrap;
//           }
//           .al-brand__badge {
//             font-size: 9px; font-weight: 600; letter-spacing: 0.05em;
//             background: var(--brand-light); color: var(--brand);
//             padding: 2px 6px; border-radius: 4px; text-transform: uppercase;
//             white-space: nowrap;
//           }

//           /* Nav */
//           .al-nav {
//             flex: 1; overflow-y: auto; overflow-x: hidden;
//             padding: 12px 8px;
//             scrollbar-width: none;
//           }
//           .al-nav::-webkit-scrollbar { display: none; }

//           .al-nav__group { margin-bottom: 4px; }
//           .al-nav__label {
//             font-size: 9.5px; font-weight: 600; color: var(--text-3);
//             text-transform: uppercase; letter-spacing: 0.09em;
//             padding: 8px 8px 4px; white-space: nowrap; overflow: hidden;
//             display: block;
//           }

//           .al-nav__item {
//             display: flex; align-items: center; gap: 9px;
//             padding: 7px 8px; border-radius: var(--radius-md);
//             font-size: 12.5px; font-weight: 500; color: var(--text-2);
//             text-decoration: none;
//             transition: background var(--transition), color var(--transition);
//             white-space: nowrap; overflow: hidden; position: relative;
//           }
//           .al-nav__item svg { width: 15px; height: 15px; flex-shrink: 0; }
//           .al-nav__item:hover { background: var(--surface-2); color: var(--text-1); }
//           .al-nav__item.active {
//             background: var(--brand-light); color: var(--brand); font-weight: 600;
//           }
//           .al-nav__item.active svg { color: var(--brand); }
//           .al-nav__item--center { justify-content: center; }

//           /* Active pip */
//           .al-nav__pip {
//             width: 5px; height: 5px; border-radius: 50%;
//             background: var(--brand); margin-left: auto; flex-shrink: 0;
//           }

//           /* Footer */
//           .al-sidebar__footer {
//             flex-shrink: 0; padding: 8px; border-top: 1px solid var(--border);
//             display: flex; flex-direction: column; gap: 2px;
//           }
//           .al-footer-btn {
//             display: flex; align-items: center; gap: 9px;
//             padding: 7px 8px; border-radius: var(--radius-md);
//             font-size: 12.5px; font-weight: 500; color: var(--text-2);
//             background: none; border: none; cursor: pointer; width: 100%;
//             transition: background var(--transition), color var(--transition);
//             white-space: nowrap; overflow: hidden;
//           }
//           .al-footer-btn svg { width: 15px; height: 15px; flex-shrink: 0; }
//           .al-footer-btn:hover { background: var(--surface-2); color: var(--text-1); }
//           .al-footer-btn.danger:hover { background: var(--danger-bg); color: var(--danger); }
//           .al-footer-btn--center { justify-content: center; }

//           /* ── BODY ── */
//           .al-body {
//             display: flex; flex-direction: column; height: 100vh; overflow: hidden;
//             transition: margin-left var(--transition); flex: 1; min-width: 0;
//           }

//           /* Header */
//           .al-header {
//             height: 56px; flex-shrink: 0;
//             background: var(--surface); border-bottom: 1px solid var(--border);
//             display: flex; align-items: center; justify-content: space-between;
//             padding: 0 24px; z-index: 30;
//           }
//           .al-header__title { font-size: 13.5px; font-weight: 600; color: var(--text-1); }
//           .al-header__date  { font-size: 11px; color: var(--text-3); margin-top: 1px; }

//           .al-header__actions { display: flex; align-items: center; gap: 8px; }

//           /* User button */
//           .al-user-btn {
//             display: flex; align-items: center; gap: 8px;
//             padding: 5px 8px 5px 5px; border-radius: var(--radius-md);
//             background: none; border: 1px solid transparent;
//             cursor: pointer; transition: background var(--transition);
//           }
//           .al-user-btn:hover { background: var(--surface-2); }
//           .al-user-btn.expiring { border-color: var(--accent); background: var(--warning-bg); }
//           .al-user-btn svg { width: 13px; height: 13px; color: var(--text-3); flex-shrink: 0; }

//           .al-avatar {
//             width: 28px; height: 28px; border-radius: var(--radius-sm); flex-shrink: 0;
//             background: var(--brand); color: #fff;
//             display: flex; align-items: center; justify-content: center;
//           }
//           .al-user-name { font-size: 12px; font-weight: 600; color: var(--text-1); line-height: 1.3; }
//           .al-user-role { font-size: 10.5px; color: var(--text-3); }

//           /* Dropdown */
//           .al-dropdown {
//             position: absolute; right: 0; top: calc(100% + 6px);
//             width: 240px; background: var(--surface);
//             border: 1px solid var(--border); border-radius: var(--radius-lg);
//             box-shadow: var(--shadow-lg); padding: 4px; z-index: 50;
//           }
//           .al-dropdown__header {
//             padding: 10px 10px 10px;
//             border-bottom: 1px solid var(--border); margin-bottom: 4px;
//           }
//           .al-dropdown__label { font-size: 10px; color: var(--text-3); margin-bottom: 3px; }
//           .al-dropdown__uname { font-size: 12.5px; font-weight: 600; color: var(--text-1); }
//           .al-dropdown__email { font-size: 11px; color: var(--text-2); margin-top: 1px; }
//           .al-dropdown__item {
//             display: block; width: 100%; text-align: left;
//             padding: 7px 10px; border-radius: var(--radius-sm);
//             font-size: 12px; font-weight: 500; color: var(--text-2);
//             background: none; border: none; cursor: pointer;
//             transition: background var(--transition), color var(--transition);
//           }
//           .al-dropdown__item:hover { background: var(--surface-2); color: var(--text-1); }
//           .al-dropdown__item.danger:hover { background: var(--danger-bg); color: var(--danger); }
//           .al-dropdown__sep { height: 1px; background: var(--border); margin: 4px 0; }

//           /* Main content */
//           .al-main { flex: 1; overflow-y: auto; overflow-x: hidden; background: var(--surface-2); }
//           .al-main__inner { padding: 24px; }

//           /* Token warning */
//           .al-token-warning {
//             position: fixed; bottom: 16px; right: 16px;
//             background: var(--warning-bg); border: 1px solid var(--accent);
//             border-radius: var(--radius-md); padding: 7px 12px;
//             font-size: 11.5px; color: var(--warning);
//             display: flex; align-items: center; gap: 7px; z-index: 100;
//             box-shadow: var(--shadow-sm);
//           }

//           @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
//           .spin { animation: spin 1s linear infinite; }
//         `}</style>

//         <div className="al-root">
//           {/* ── SIDEBAR ── */}
//           <aside className="al-sidebar" style={{ width: sidebarW }}>

//             {/* Brand */}
//             <div className="al-brand">
//               <div className="al-brand__mark">
//                 <Trophy />
//               </div>
//               {!collapsed && (
//                 <>
//                   <span className="al-brand__name">Petitpoto</span>
//                   <span className="al-brand__badge">Admin</span>
//                   <button
//                     onClick={() => setCollapsed(!collapsed)}
//                     className={`al-footer-btn${collapsed ? " al-footer-btn--center" : ""}`}
//                     title={collapsed ? "Développer" : undefined}
//                   >
//                     {collapsed ? <ChevronRight /> : <ChevronLeft />}
//                   </button>
//                 </>
//               )}
//             </div>

//             {/* Nav */}
//             <nav className="al-nav">
//               {menuGroups.map((group) => (
//                 <div className="al-nav__group" key={group.label}>
//                   {!collapsed && <span className="al-nav__label">{group.label}</span>}
//                   {group.items.map((item) => {
//                     const isActive = location.pathname === item.path;
//                     return (
//                       <Link
//                         key={item.path}
//                         to={item.path}
//                         className={`al-nav__item${isActive ? " active" : ""}${collapsed ? " al-nav__item--center" : ""}`}
//                         title={collapsed ? item.label : undefined}
//                       >
//                         <item.icon />
//                         {!collapsed && (
//                           <>
//                             <span style={{ flex: 1 }}>{item.label}</span>
//                             {isActive && <span className="al-nav__pip" />}
//                           </>
//                         )}
//                       </Link>
//                     );
//                   })}
//                 </div>
//               ))}
//             </nav>

//             {/* Footer */}
//             <div className="al-sidebar__footer">
//               <button
//                 onClick={handleLogout}
//                 className={`al-footer-btn danger${collapsed ? " al-footer-btn--center" : ""}`}
//                 title={collapsed ? "Déconnexion" : undefined}
//               >
//                 <LogOut />
//                 {!collapsed && "Déconnexion"}
//               </button>
//               <button
//                 onClick={() => setCollapsed(!collapsed)}
//                 className={`al-footer-btn${collapsed ? " al-footer-btn--center" : ""}`}
//                 title={collapsed ? "Développer" : undefined}
//               >
//                 {collapsed ? <ChevronRight /> : <ChevronLeft />}
//                 {!collapsed && "Réduire"}
//               </button>
//             </div>
//           </aside>

//           {/* ── RIGHT COLUMN ── */}
//           <div className="al-body" style={{ marginLeft: sidebarW }}>

//             {/* Header */}
//             <header className="al-header">
//               <div>
//                 <p className="al-header__title">
//                   {currentPage?.label ?? "Dashboard"}
//                 </p>
//                 <p className="al-header__date">
//                   {new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
//                 </p>
//               </div>

//               <div className="al-header__actions">
//                 {/* User menu */}
//                 <div style={{ position: "relative" }}>
//                   <button
//                     className={`al-user-btn${tokenExpiring ? " expiring" : ""}`}
//                     onClick={() => setShowUserMenu(v => !v)}
//                   >
//                     <div className="al-avatar">{getInitials()}</div>
//                     <div style={{ textAlign: "left" }}>
//                       <p className="al-user-name">
//                         {getDisplayName()}
//                         {tokenExpiring && <span style={{ marginLeft: 5, fontSize: 9, color: "var(--warning)" }}>⚠</span>}
//                       </p>
//                       <p className="al-user-role">Administrateur</p>
//                     </div>
//                     <ChevronDown />
//                   </button>

//                   {showUserMenu && (
//                     <>
//                       <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setShowUserMenu(false)} />
//                       <div className="al-dropdown">
//                         <div className="al-dropdown__header">
//                           <p className="al-dropdown__label">Connecté en tant que</p>
//                           <p className="al-dropdown__uname">{localAdmin?.nom || "Administrateur"}</p>
//                           <p className="al-dropdown__email">{localAdmin?.email}</p>
//                         </div>
//                         <button
//                           className="al-dropdown__item"
//                           onClick={() => { setShowUserMenu(false); navigate("/admin/profile"); }}
//                         >
//                           Mon profil
//                         </button>
//                         <div className="al-dropdown__sep" />
//                         <button
//                           className="al-dropdown__item danger"
//                           onClick={() => { setShowUserMenu(false); handleLogout(); }}
//                         >
//                           Déconnexion
//                         </button>
//                       </div>
//                     </>
//                   )}
//                 </div>
//               </div>
//             </header>

//             {/* Main */}
//             <main className="al-main">
//               <div className="al-main__inner">{children}</div>
//             </main>
//           </div>
//         </div>

//         {tokenExpiring && (
//           <div className="al-token-warning">
//             <RefreshCw size={13} className="spin" />
//             <span>Session expire bientôt — Rafraîchissement automatique…</span>
//           </div>
//         )}
//       </>
//     </ProtectedRoute>
//     </AdminToastProvider>
//   );
// };

// export default AdminLayout;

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
  ArrowLeftRight,
  Tag,
  Award,
  UserCircle,
  Gavel,
  ChevronDown,
  ScrollText,
  RefreshCw,
  Newspaper,
  Menu,
  X,
  Building2,
  UserRound,
  Check,
  BadgeCheck,
  Sparkles,
  LucideIcon,
} from "lucide-react";
import { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from "react";
import ProtectedRoute from "./admin/ProtectedRoute";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { SESSION_CLEARED_EVENT } from "@/session/session";
import authService from "@/api/services/adminAuthService";
import { AdminToastProvider } from "@/components/ui/AdminToast";
import { useTournament } from "@/contexts/TournamentContext";
import { TournamentSelector } from "@/components/admin/TournamentSelector";
import { OrganizationSelector } from "@/components/admin/OrganizationSelector";
import { can } from "@/auth/permissions";
import { getOrganizationPath } from "@/lib/organizationRoutes";
import { getTournamentPath } from "@/lib/tournamentRoutes";

let adminMenuScrollTop = 0;

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, role, logout, refreshAdmin } = useAdminAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [localAdmin, setLocalAdmin] = useState(admin);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tokenExpiring, setTokenExpiring] = useState(false);
  const previousAdminIdRef = useRef<string | null>(null);
  const isRefreshingRef = useRef(false);
  const isMountedRef = useRef(true);
  const navRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (navRef.current) navRef.current.scrollTop = adminMenuScrollTop;
  }, []);

  const rememberNavScroll = (event: React.UIEvent<HTMLElement>) => {
    adminMenuScrollTop = event.currentTarget.scrollTop;
  };

  // Détection de la taille d'écran
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Mode responsive
  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const isDesktop = windowWidth >= 1024;

  // Fermer le menu mobile automatiquement sur les grands écrans
  useEffect(() => {
    if (isDesktop && mobileOpen) {
      setMobileOpen(false);
    }
  }, [isDesktop, mobileOpen]);

  // Gérer la sidebar selon la taille d'écran
  const sidebarWidth = isMobile ? 0 : (collapsed ? 64 : 240);
  const sidebarVisible = isMobile ? mobileOpen : true;

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    const clearAdmin = () => {
      setLocalAdmin(null);
      setShowUserMenu(false);
      previousAdminIdRef.current = null;
    };
    window.addEventListener(SESSION_CLEARED_EVENT, clearAdmin);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, clearAdmin);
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
      console.error("Impossible d'actualiser le compte administrateur:", error);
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
    navigate("/login");
  };

  const toggleMobile = () => setMobileOpen(!mobileOpen);
  const closeMobile = () => setMobileOpen(false);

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

  const {
    activeOrganization,
    activeTournoi,
    organizations,
    loadingOrganizations,
    loadingTournois,
  } = useTournament();
  const menuGroups = useMemo(() => {
    const groups: {
      label: string;
      items: { label: string; path: string; icon: LucideIcon }[];
    }[] = [
      {
        label: "Plateforme",
        items: role === "SUPER_ADMIN"
          ? [
              { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
              { label: "Organisations", path: "/admin/organisations", icon: Building2 },
              { label: "Tournois", path: "/admin/tournois", icon: Award },
            ]
          : [
              { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
              { label: "Mon organisation", path: "/admin/organisations", icon: Building2 },
            ],
      },
    ];

    if (activeOrganization) {
      groups[0].items.push({
        label: "Membres",
        path: getOrganizationPath(activeOrganization, "membres"),
        icon: Users,
      });
      if (role === "ORGANISATION") {
        groups[0].items.push({
          label: "Offres",
          path: getOrganizationPath(activeOrganization, "offre"),
          icon: Sparkles,
        });
      }
      groups[0].items.push({
        label: role === "SUPER_ADMIN" ? "Tournois de l’organisation" : "Tournois",
        path: getOrganizationPath(activeOrganization, "tournois"),
        icon: Award,
      });
    }

    if (activeTournoi) {
      const tournamentItems = [
        { label: "Matchs", path: getTournamentPath(activeTournoi, organizations, "matchs", activeOrganization), icon: Calendar },
        { label: "Équipes", path: getTournamentPath(activeTournoi, organizations, "equipes", activeOrganization), icon: Trophy },
        { label: "Poules", path: getTournamentPath(activeTournoi, organizations, "poules", activeOrganization), icon: LayoutGrid },
        { label: "Joueurs", path: getTournamentPath(activeTournoi, organizations, "joueurs", activeOrganization), icon: UserCircle },
        { label: "Transferts", path: getTournamentPath(activeTournoi, organizations, "operations", activeOrganization), icon: Check },
        { label: "Arbitres", path: getTournamentPath(activeTournoi, organizations, "arbitres", activeOrganization), icon: Gavel },
        { label: "Informations", path: getTournamentPath(activeTournoi, organizations, "informations", activeOrganization), icon: Newspaper },
      ];
      groups.push({
        label: `Tournoi : ${activeTournoi.editionDisplay || activeTournoi.name}`,
        items: tournamentItems,
      });
    }

    if (role === "SUPER_ADMIN") {
      groups.push({
        label: "Vue plateforme",
        items: [
          { label: "Toutes les équipes", path: "/admin/platform/teams", icon: Trophy },
          { label: "Tous les joueurs", path: "/admin/platform/players", icon: UserRound },
          { label: "Revue plateforme", path: "/admin/platform/review", icon: BadgeCheck },
          { label: "Demandes d’inscription", path: "/admin/registration-requests", icon: Ticket },
          { label: "Vérifier une licence", path: "/admin/licences", icon: BadgeCheck },
        ],
      });
      groups.push({
        label: "Gestion globale",
        items: [
          { label: "Utilisateurs", path: "/admin/users", icon: Users },
          { label: "Tickets", path: "/admin/tickets", icon: Ticket },
          { label: "Transactions", path: "/admin/transactions", icon: ArrowLeftRight },
          { label: "Coupons", path: "/admin/coupons", icon: Tag },
          { label: "Tournoi Coupons", path: "/admin/tournoi-coupons", icon: ScrollText },
        ],
      });
    } else {
      groups.push({
        label: "Gestion",
        items: [
          { label: "Coupons", path: "/admin/coupons", icon: Tag },
          { label: "Coupons de tournoi", path: "/admin/tournoi-coupons", icon: ScrollText },
          { label: "Demandes d’inscription", path: "/admin/registration-requests", icon: Ticket },
          { label: "Vérifier une licence", path: "/admin/licences", icon: BadgeCheck },
        ],
      });
    }

    const permissionForPath = (path: string) => {
      if (path === "/admin/dashboard") {
        return role === "SUPER_ADMIN" ? "dashboard:global" : "dashboard:organization";
      }
      if (path.startsWith("/admin/organisations")) return "organizations:read";
      if (path.startsWith("/admin/tournois")) return "tournaments:read";
      if (path.includes("/matchs")) return "matches:read";
      if (path.includes("/equipes")) return "teams:read";
      if (path.includes("/poules")) return "groups:read";
      if (path.includes("/joueurs")) return "players:read";
      if (path.includes("/arbitres")) return "referees:read";
      if (path === "/admin/registration-requests") return "tournaments:read";
      if (path === "/admin/licences") return "players:read";
      if (path.endsWith("/operations")) return "tournaments:manage";
      if (path === "/admin/platform/review") return "platform:manage";
      if (path === "/admin/users") return "users:read";
      if (path === "/admin/platform/teams") return "teams:read";
      if (path === "/admin/platform/players") return "players:read";
      if (path === "/admin/coupons") return "coupons:read";
      if (path === "/admin/tournoi-coupons") return "tournoi-coupons:read";
      if (path.startsWith("/admin/")) return "platform:manage";
      return null;
    };

    const seenPaths = new Set<string>();
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const permission = permissionForPath(item.path);
          if ((permission && !can(role, permission)) || seenPaths.has(item.path)) return false;
          seenPaths.add(item.path);
          return true;
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [activeOrganization, activeTournoi, organizations, role]);

  const allMenuItems = useMemo(() => menuGroups.flatMap((g) => g.items), [menuGroups]);

  const currentPage = [...allMenuItems]
    .filter((item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
  const currentTitle = currentPage?.label
    ?? location.pathname.split('/').filter(Boolean).pop()?.replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
    ?? 'Dashboard';


  if (!localAdmin && !admin) return null;

  return (
    <AdminToastProvider>
    <ProtectedRoute>
      <>
        <style>{`
          *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; font-family: var(--app-font); }

          :root {
            --brand:        hsl(var(--primary));
            --brand-mid:    hsl(var(--primary-hover));
            --brand-light:  hsl(var(--sand-100));
            --brand-faint:  hsl(var(--sand-50));
            --accent:       #F5C800;
            --surface:      #FFFFFF;
            --surface-2:    #F7F8FA;
            --surface-3:    #EFF0F3;
            --al-border:    #E8EAED;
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
            --font:         var(--app-font);
            --mono:         var(--app-font);
            --transition:   0.25s cubic-bezier(.4,0,.2,1);
          }

          .al-root {
            display: flex; height: 100vh; width: 100vw; overflow: hidden;
            background: var(--surface-2); font-family: var(--font);
            color: var(--text-1); font-size: 13px;
          }

          /* Overlay pour mobile */
          .al-overlay {
            position: fixed; inset: 0; z-index: 39;
            background: rgba(0,0,0,0.4);
            backdrop-filter: blur(3px);
            -webkit-backdrop-filter: blur(3px);
            animation: fadeIn 0.25s ease;
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          /* ── SIDEBAR ── */
          .al-sidebar {
            position: fixed; inset: 0 auto 0 0; z-index: 40;
            background: var(--brand);
            border-right: 1px solid rgba(255,255,255,.2);
            display: flex; flex-direction: column;
            transition: transform var(--transition), width var(--transition);
            overflow: hidden;
            transform: translateX(0);
          }

          /* Mobile: sidebar cachée par défaut */
          .al-sidebar--mobile {
            transform: translateX(-100%);
            width: 280px !important;
            box-shadow: var(--shadow-lg);
          }
          .al-sidebar--mobile.open {
            transform: translateX(0);
          }

          /* Brand bar */
          .al-brand {
            min-height: 68px; flex-shrink: 0;
            display: flex; align-items: center; gap: 10px;
            padding: 0 16px;
            border-bottom: 0;
          }
          .al-brand__mark {
            width: 44px; height: 44px; border-radius: var(--radius-md); flex-shrink: 0;
            background: var(--brand);
            display: flex; align-items: center; justify-content: center;
          }
          .al-brand__mark svg { color: #fff; width: 15px; height: 15px; }
          .al-brand__logo {
            display: block; width: 44px; height: 44px; flex-shrink: 0;
            object-fit: cover; object-position: center;
            border: 1px solid rgba(255,255,255,.8); border-radius: 6px;
            background: #fff;
          }
          .al-brand__name {
            font-size: 16px; font-weight: 700; color: #fff;
            letter-spacing: -0.02em; white-space: nowrap;
          }
          .al-org-card {
            display: flex; align-items: center; gap: 10px; margin: 0 12px 12px;
            padding: 10px; border: 1px solid rgba(255,255,255,.16);
            border-radius: var(--radius-lg); background: rgba(255,255,255,.10);
          }
          .al-org-avatar {
            display: flex; width: 34px; height: 34px; flex-shrink: 0;
            align-items: center; justify-content: center; overflow: hidden;
            border-radius: 10px; background: rgba(255,255,255,.2);
            color: #fff; font-size: 12px; font-weight: 700;
          }
          .al-org-avatar img { width: 100%; height: 100%; object-fit: cover; }
          .al-org-name { overflow: hidden; color: #fff; font-size: 12px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
          .al-org-role { margin-top: 2px; color: rgba(255,255,255,.72); font-size: 10px; }
          .al-brand__badge {
            font-size: 9px; font-weight: 600; letter-spacing: 0.05em;
            background: #fff; color: var(--brand);
            padding: 2px 6px; border-radius: 4px; text-transform: uppercase;
            white-space: nowrap;
          }
          .al-brand__spacer { flex: 1; }

          /* Bouton fermeture mobile */
          .al-brand__close {
            background: none; border: none; cursor: pointer;
            color: rgba(255,255,255,.8); padding: 4px;
            border-radius: var(--radius-sm);
            transition: background var(--transition), color var(--transition);
            display: flex; align-items: center; justify-content: center;
          }
          .al-brand__close:hover { background: rgba(255,255,255,.12); color: #fff; }

          /* Nav */
          .al-nav {
            flex: 1; overflow-y: auto; overflow-x: hidden;
            padding: 12px 8px;
            scrollbar-width: none;
          }
          .al-nav::-webkit-scrollbar { display: none; }

          .al-nav__group { margin-bottom: 4px; }
          .al-nav__label {
            font-size: 9.5px; font-weight: 600; color: rgba(255,255,255,.7);
            text-transform: uppercase; letter-spacing: 0.09em;
            padding: 8px 8px 4px; white-space: nowrap; overflow: hidden;
            display: block;
          }

          .al-nav__item {
            display: flex; align-items: center; gap: 9px;
            padding: 7px 8px; border-radius: var(--radius-md);
            font-size: 12.5px; font-weight: 500; color: rgba(255,255,255,.92);
            text-decoration: none;
            transition: background var(--transition), color var(--transition);
            white-space: nowrap; overflow: hidden; position: relative;
          }
          .al-nav__item:not(.al-nav__item--center) { padding-right: 20px; }
          .al-nav__item svg { width: 15px; height: 15px; flex-shrink: 0; }
          .al-nav__item:hover { background: rgba(255,255,255,.12); color: #fff; }
          .al-nav__item.active {
            background: #fff; color: var(--brand); font-weight: 600;
          }
          .al-nav__item.active svg { color: var(--brand); }
          .al-nav__item--center { justify-content: center; }

          .al-nav__pip {
            width: 5px; height: 5px; border-radius: 50%;
            background: var(--brand); position: absolute; right: 9px; flex-shrink: 0;
          }

          /* Footer */
          .al-sidebar__footer {
            flex-shrink: 0; padding: 8px; border-top: 1px solid rgba(255,255,255,.2);
            display: flex; flex-direction: column; gap: 2px;
          }
          .al-footer-btn {
            display: flex; align-items: center; gap: 9px;
            padding: 7px 8px; border-radius: var(--radius-md);
            font-size: 12.5px; font-weight: 500; color: rgba(255,255,255,.92);
            background: none; border: none; cursor: pointer; width: 100%;
            transition: background var(--transition), color var(--transition);
            white-space: nowrap; overflow: hidden;
          }
          .al-footer-btn svg { width: 15px; height: 15px; flex-shrink: 0; }
          .al-footer-btn:hover { background: rgba(255,255,255,.12); color: #fff; }
          .al-footer-btn.danger:hover { background: var(--danger-bg); color: var(--danger); }
          .al-footer-btn--center { justify-content: center; }

          /* ── BODY ── */
          .al-body {
            display: flex; flex-direction: column; height: 100vh; overflow: hidden;
            transition: margin-left var(--transition); flex: 1; min-width: 0;
          }

          /* Header */
          .al-header {
            position: relative; height: 56px; flex-shrink: 0; margin: 12px 16px;
            background: rgba(255,255,255,.96); border: 1px solid var(--al-border);
            border-radius: 2px; box-shadow: 0 2px 8px rgba(17,19,24,.05);
            backdrop-filter: blur(10px);
            display: flex; align-items: center; justify-content: space-between;
            padding: 0 16px 0 28px; z-index: 30;
          }
          .al-header::before {
            content: ""; position: absolute; left: 14px; top: 50%;
            width: 4px; height: 30px; border-radius: 2px;
            background: hsl(var(--primary)); transform: translateY(-50%);
            pointer-events: none;
          }

          .al-header__left {
            display: flex; align-items: center; gap: 12px;
            min-width: 0;
          }

          /* Bouton menu mobile/tablette */
          .al-header__menu-btn {
            background: none; border: none; cursor: pointer;
            color: var(--text-2); padding: 6px;
            border-radius: var(--radius-sm);
            transition: background var(--transition), color var(--transition);
            display: none; align-items: center; justify-content: center;
          }
          .al-header__menu-btn:hover { background: var(--surface-2); color: var(--text-1); }

          .al-header__title { 
            font-size: 13.5px; font-weight: 600; color: var(--text-1);
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .al-header__crumb { font-size: 10px; color: var(--text-3); margin-bottom: 2px; }
          .al-header__date  { font-size: 11px; color: var(--text-3); margin-top: 1px; }

          .al-header__actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

          .al-header__search {
            display: none; align-items: center; gap: 6px;
            padding: 4px 10px; border-radius: var(--radius-md);
            border: 1px solid var(--al-border); background: var(--surface-2);
            transition: border-color var(--transition);
          }
          .al-header__search:focus-within { border-color: var(--brand); }
          .al-header__search input {
            border: none; background: none; outline: none;
            font-size: 12px; color: var(--text-1); width: 120px;
          }
          .al-header__search input::placeholder { color: var(--text-3); }
          .al-header__search svg { color: var(--text-3); width: 14px; height: 14px; }

          /* User button */
          .al-user-btn {
            display: flex; align-items: center; gap: 8px;
            padding: 4px 8px 4px 4px; border-radius: var(--radius-md);
            background: none; border: 1px solid transparent;
            cursor: pointer; transition: background var(--transition);
          }
          .al-user-btn:hover { background: var(--surface-2); }
          .al-user-btn.expiring { border-color: var(--accent); background: var(--warning-bg); }
          .al-user-btn svg { width: 13px; height: 13px; color: var(--text-3); flex-shrink: 0; }

          .al-avatar {
            width: 28px; height: 28px; border-radius: var(--radius-sm); flex-shrink: 0;
            background: var(--brand); color: #fff;
            font-weight: 700; font-size: 10.5px; font-family: var(--app-font);
            display: flex; align-items: center; justify-content: center;
          }
          .al-user-info { display: none; }
          @media (min-width: 640px) { .al-user-info { display: block; } }

          .al-user-name { font-size: 12px; font-weight: 600; color: var(--text-1); line-height: 1.3; }
          .al-user-role { font-size: 10.5px; color: var(--text-3); }

          /* Dropdown */
          .al-dropdown {
            position: absolute; right: 0; top: calc(100% + 6px);
            width: 240px; background: var(--surface);
            border: 1px solid var(--al-border); border-radius: var(--radius-lg);
            box-shadow: var(--shadow-lg); padding: 4px; z-index: 50;
          }
          .al-dropdown__header {
            padding: 10px 10px 10px;
            border-bottom: 1px solid var(--al-border); margin-bottom: 4px;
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
          .al-dropdown__sep { height: 1px; background: var(--al-border); margin: 4px 0; }

          /* Main content */
          .al-main {
            flex: 1; overflow-y: auto; overflow-x: hidden; background: #f3f4f6;
            --card: 0 0% 100%;
          }
          .al-main__inner { padding: 16px; }
          @media (min-width: 768px) { .al-main__inner { padding: 24px; } }
          @media (min-width: 1024px) { .al-main__inner { padding: 32px; } }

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

          /* Media Queries */
          @media (max-width: 767px) {
            .al-header { margin: 10px; padding: 0 10px 0 22px; }
            .al-header::before { left: 10px; }
            .al-header__menu-btn { display: flex; }
            .al-header__date, .al-header__crumb { display: none; }
            .al-header__search { display: none; }
            .al-user-info, .al-user-btn > svg { display: none; }
          }

          @media (min-width: 768px) and (max-width: 1023px) {
            .al-header__menu-btn { display: flex; }
            .al-header__search { display: flex; }
          }

          @media (min-width: 1024px) {
            .al-header__menu-btn { display: none; }
            .al-header__search { display: flex; }
          }

          /* Cache les contrôles de réduction sur mobile */
          @media (max-width: 767px) {
            .al-sidebar__footer .al-footer-btn:last-child { display: none; }
          }
        `}</style>

        <div className="al-root">
          {/* ── SIDEBAR ── */}
          <aside 
            className={`al-sidebar${isMobile ? " al-sidebar--mobile" : ""}${mobileOpen ? " open" : ""}`}
            style={{ 
              width: isMobile ? 280 : sidebarWidth,
              transform: isMobile ? (mobileOpen ? 'translateX(0)' : 'translateX(-100%)') : 'translateX(0)'
            }}
          >
            {/* Brand */}
            <div className="al-brand">
              <img className="al-brand__logo" src="/logo_officiel.jpg" alt="Petitpoto" />
              {(!collapsed || isMobile) && (
                <span className="al-brand__name">Petitpoto</span>
              )}
              <div className="al-brand__spacer" />
              {isMobile && (
                <button className="al-brand__close" onClick={closeMobile}>
                  <X size={18} />
                </button>
              )}
              {!isMobile && (
                <button
                  onClick={() => setCollapsed(!collapsed)}
                  className={`al-footer-btn${collapsed ? " al-footer-btn--center" : ""}`}
                  title={collapsed ? "Développer" : undefined}
                  style={{ padding: '4px' }}
                >
                  {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
              )}
            </div>

            {activeOrganization && (!collapsed || isMobile) && (
              <div className="al-org-card">
                <div className="al-org-avatar">
                  {activeOrganization.logo
                    ? <img src={activeOrganization.logo} alt="" />
                    : activeOrganization.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="al-org-name">{activeOrganization.name}</p>
                  <p className="al-org-role">Administrateur</p>
                </div>
              </div>
            )}
            {/* Nav */}
            <nav ref={navRef} onScroll={rememberNavScroll} className="al-nav">
              {menuGroups.map((group) => (
                <div className="al-nav__group" key={group.label}>
                  {(!collapsed || isMobile) && <span className="al-nav__label">{group.label}</span>}
                  {group.items.map((item) => {
                    const isActive = location.pathname === item.path;
                    const isCollapsedView = collapsed && !isMobile;
                    return (
                      <Link
                        key={`${group.label}:${item.path}`}
                        to={item.path}
                        onClick={closeMobile}
                        className={`al-nav__item${isActive ? " active" : ""}${isCollapsedView ? " al-nav__item--center" : ""}`}
                        title={isCollapsedView ? item.label : undefined}
                      >
                        <item.icon />
                        {(!collapsed || isMobile) && (
                          <span style={{ flex: 1 }}>{item.label}</span>
                        )}
                        {isActive && <span className="al-nav__pip" />}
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
                className={`al-footer-btn danger${collapsed && !isMobile ? " al-footer-btn--center" : ""}`}
                title={collapsed && !isMobile ? "Déconnexion" : undefined}
              >
                <LogOut />
                {(!collapsed || isMobile) && "Déconnexion"}
              </button>
              {!isMobile && (
                <button
                  onClick={() => setCollapsed(!collapsed)}
                  className={`al-footer-btn${collapsed ? " al-footer-btn--center" : ""}`}
                  title={collapsed ? "Développer" : undefined}
                >
                  {collapsed ? <ChevronRight /> : <ChevronLeft />}
                  {!collapsed && "Réduire"}
                </button>
              )}
            </div>
          </aside>

          {/* Overlay mobile */}
          {isMobile && mobileOpen && (
            <div className="al-overlay" onClick={closeMobile} />
          )}

          {/* ── RIGHT COLUMN ── */}
          <div className="al-body" style={{ marginLeft: isMobile ? 0 : sidebarWidth }}>

            {/* Header */}
            <header className="al-header">
              <div className="al-header__left">
                {/* Bouton menu pour mobile/tablette */}
                {(isMobile || isTablet) && (
                  <button className="al-header__menu-btn" onClick={toggleMobile}>
                    <Menu size={20} />
                  </button>
                )}
                <div>
                  <p className="al-header__crumb">Plateforme / Administration</p>
                  <p className="al-header__title">
                    {currentTitle}
                  </p>
                  <p className="al-header__date">
                    {new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                  </p>
                </div>
              </div>

              <div className="al-header__actions">
                {role === "SUPER_ADMIN" && (
                  <div className="hidden w-36 sm:block sm:w-56">
                    <OrganizationSelector />
                  </div>
                )}
                {activeOrganization && (
                  <div className="hidden w-36 sm:block md:w-64">
                    <p className="mb-0.5 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">Tournoi actif</p>
                    <TournamentSelector />
                  </div>
                )}

                {/* User menu */}
                <div style={{ position: "relative" }}>
                  <button
                    className={`al-user-btn${tokenExpiring ? " expiring" : ""}`}
                    onClick={() => setShowUserMenu(v => !v)}
                  >
                    <div className="al-avatar">{getInitials()}</div>
                    <div className="al-user-info">
                      <p className="al-user-name">
                        {getDisplayName()}
                        {tokenExpiring && <span style={{ marginLeft: 5, fontSize: 9, color: "var(--warning)" }}>⚠</span>}
                      </p>
                      <p className="al-user-role">Administrateur</p>
                    </div>
                    <ChevronDown size={14} />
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
                        <button
                          className="al-dropdown__item"
                          onClick={() => { setShowUserMenu(false); navigate("/admin/profile?section=settings"); }}
                        >
                          <Settings size={14} style={{ display: "inline", marginRight: 8 }} />
                          Paramètres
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