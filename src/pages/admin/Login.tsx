import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, Lock as LockIcon, Eye, EyeOff, ChevronRight, AlertCircle } from "lucide-react";

import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { useAuthStore } from "@/stores/authStore";

const LoginAdmin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const navigate = useNavigate();
  const location = useLocation();
  const { admin, role, isLoading: authLoading, login } = useAdminAuth();

  useEffect(() => {
    if (!authLoading && admin) {
      navigate(role === "SUPER_ADMIN" || role === "ORGANISATION" ? "/admin/dashboard" : "/403", { replace: true });
    }
  }, [admin, authLoading, role, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(formData);
      const authenticatedRole = useAuthStore.getState().role;
      const destination = authenticatedRole === "SUPER_ADMIN" || authenticatedRole === "ORGANISATION"
        ? "/admin/dashboard"
        : "/403";
      const returnTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(returnTo?.startsWith("/admin/") && authenticatedRole === "SUPER_ADMIN" ? returnTo : destination, { replace: true });
    } catch (err: unknown) {
      const loginError = err as {
        message?: string;
        status?: number;
        response?: { status?: number; data?: { message?: string } };
        request?: unknown;
      };

      if (loginError.response || loginError.status) {
        const status = loginError.response?.status ?? loginError.status;
        const message = loginError.response?.data?.message || loginError.message;

        if (status === 403 && (message?.toLowerCase().includes('bloqu') || message?.toLowerCase().includes('blocked'))) {
          setError("Ce compte est bloqué. Contactez un administrateur.");
        } else if (status === 404) {
          setError("Compte non trouvé. Vérifiez votre email.");
        } else if (status === 401) {
          setError("Mot de passe incorrect. Veuillez réessayer.");
        } else if (status === 403) {
          setError("Compte bloqué ou rôle back-office manquant. Contactez un administrateur.");
        } else if (status === 429) {
          setError("Trop de tentatives. Veuillez réessayer dans quelques minutes.");
        } else if (status >= 500) {
          setError("Erreur serveur. Veuillez réessayer plus tard.");
        } else {
          // Message personnalisé selon le contenu
          if (message?.toLowerCase().includes('email') || message?.toLowerCase().includes('not found')) {
            setError("Aucun compte associé à cet email.");
          } else if (message?.toLowerCase().includes('password') || message?.toLowerCase().includes('unauthorized')) {
            setError("Mot de passe incorrect.");
          } else {
            setError(message || "Erreur de connexion. Vérifiez vos identifiants.");
          }
        }
      } else if (loginError.request) {
        setError("Impossible de contacter le serveur. Vérifiez votre connexion internet.");
      } else {
        setError(loginError.message || "Une erreur inattendue s'est produite.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start justify-center bg-gradient-to-br from-[#F0F2F5] to-[#E8EAED] font-['Sora',_sans-serif] p-4 py-8 overflow-y-auto">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .admin-card {
          background: #FFFFFF;
          box-shadow: 0 20px 40px -10px rgba(0, 107, 63, 0.15), 0 8px 24px -6px rgba(0, 0, 0, 0.05);
          border: 1px solid rgba(0, 0, 0, 0.03);
        }

        .input-group:focus-within {
          border-color: hsl(var(--primary)) !important;
          box-shadow: 0 0 0 3px rgba(0, 107, 63, 0.08) !important;
        }

        .btn-primary {
          background: linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary-hover)) 100%);
          box-shadow: 0 4px 12px rgba(0, 107, 63, 0.3);
          transition: all 0.25s ease;
          border: none;
        }

        .btn-primary:hover:not(:disabled) {
          background: linear-gradient(135deg, hsl(var(--primary-hover)) 0%, hsl(var(--primary-light)) 100%);
          box-shadow: 0 8px 18px rgba(0, 107, 63, 0.4);
          transform: translateY(-2px);
        }

        .btn-primary:active:not(:disabled) {
          transform: translateY(0);
          box-shadow: 0 2px 8px rgba(0, 107, 63, 0.3);
        }

        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          background: linear-gradient(135deg, hsl(var(--primary-light)) 0%, hsl(var(--sand-400)) 100%);
        }

        .spinner {
          animation: spin 0.8s linear infinite;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          width: 1.25rem;
          height: 1.25rem;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .glow-green-admin {
          box-shadow: 0 0 0 2px rgba(0, 107, 63, 0.2), 0 8px 16px -4px rgba(0, 107, 63, 0.2);
        }

        .error-shake {
          animation: shake 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }

        @keyframes shake {
          10%, 90% { transform: translateX(-1px); }
          20%, 80% { transform: translateX(2px); }
          30%, 50%, 70% { transform: translateX(-4px); }
          40%, 60% { transform: translateX(4px); }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out;
        }
        .animate-slideUp {
          animation: slideUp 0.5s ease-out;
        }

        /* Styles spécifiques pour les erreurs */
        .error-email .input-group {
          border-color: #ef4444 !important;
          background-color: #fef2f2;
        }
        .error-password .input-group {
          border-color: #ef4444 !important;
          background-color: #fef2f2;
        }
      `}</style>

      <div className="w-full max-w-[380px] my-auto">
        {/* Login Card */}
        <div className="admin-card rounded-2xl p-8 animate-slideUp">
          <div className="flex justify-center mb-6">
            <img
              src="/logo.png"
              alt="Petitpoto Pro"
              className="h-28 w-auto object-contain"
            />
          </div>


          {/* Message d'erreur */}
          {error && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 error-shake">
              <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                <AlertCircle className="w-3 h-3 text-red-600" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-red-600 mt-1">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-400 hover:text-red-600"
              >
                ×
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Email
              </label>
              <div className={`input-group flex items-center border rounded-xl px-4 py-3 transition-all bg-white ${error?.toLowerCase().includes('email') || error?.toLowerCase().includes('compte') ? 'border-red-300 bg-red-50/50' : 'border-gray-200'
                }`}>
                <Mail className={`w-4 h-4 mr-2 ${error?.toLowerCase().includes('email') || error?.toLowerCase().includes('compte') ? 'text-red-400' : 'text-gray-400'
                  }`} />
                <input
                  type="email"
                  required
                  value={formData.email}
                  placeholder="admin@zemoz.com"
                  className="w-full text-sm outline-none bg-transparent text-gray-700 placeholder:text-gray-300"
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Mot de passe
                </label>
                <Link
                  to="/admin/forgot-password"
                  className="text-xs text-[hsl(var(--primary))] font-medium hover:underline"
                  tabIndex={loading ? -1 : 0}
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className={`input-group flex items-center border rounded-xl px-4 py-3 transition-all bg-white ${error?.toLowerCase().includes('mot de passe') || error?.toLowerCase().includes('password') || error?.toLowerCase().includes('unauthorized') ? 'border-red-300 bg-red-50/50' : 'border-gray-200'
                }`}>
                <LockIcon className={`w-4 h-4 mr-2 ${error?.toLowerCase().includes('mot de passe') || error?.toLowerCase().includes('password') || error?.toLowerCase().includes('unauthorized') ? 'text-red-400' : 'text-gray-400'}
                  `} />

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  placeholder="············"
                  className="w-full text-sm outline-none bg-transparent text-gray-700"
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-600 focus:outline-none"
                  disabled={loading}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="remember"
                className="w-4 h-4 border-gray-300 rounded text-[hsl(var(--primary))] focus:ring-[hsl(var(--primary))] focus:ring-2"
                disabled={loading}
              />
              <label htmlFor="remember" className="text-sm text-gray-500 cursor-pointer">
                Se souvenir de moi
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {loading ? (
                <>
                  <div className="spinner" />
                  Connexion en cours...
                </>
              ) : (
                <>
                  Se connecter
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginAdmin;