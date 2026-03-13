import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ShieldCheck, ChevronRight, AlertCircle } from "lucide-react";
import authService from "../../api/services/adminAuthService";

const LoginAdmin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({ 
    email: "", 
    password: "" 
  });
  
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      await authService.login(formData);
      navigate("/admin");
    } catch (err: any) {
      // console.error("Erreur de connexion:", err);
      
      // Gestion des messages d'erreur concrets
      if (err.response) {
        const status = err.response.status;
        const message = err.response.data?.message || err.message;
        
        if (status === 404) {
          setError("Compte non trouvé. Vérifiez votre email.");
        } else if (status === 401) {
          setError("Mot de passe incorrect. Veuillez réessayer.");
        } else if (status === 403) {
          setError("Accès non autorisé. Vous n'avez pas les permissions nécessaires.");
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
      } else if (err.request) {
        setError("Impossible de contacter le serveur. Vérifiez votre connexion internet.");
      } else {
        setError(err.message || "Une erreur inattendue s'est produite.");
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
          border-color: #006B3F !important;
          box-shadow: 0 0 0 3px rgba(0, 107, 63, 0.08) !important;
        }

        .btn-primary {
          background: linear-gradient(135deg, #006B3F 0%, #00925a 100%);
          box-shadow: 0 4px 12px rgba(0, 107, 63, 0.3);
          transition: all 0.25s ease;
          border: none;
        }

        .btn-primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #007a47 0%, #00a364 100%);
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
          background: linear-gradient(135deg, #4a8b6f 0%, #5aa07d 100%);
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

      <div className="w-full max-w-[450px] my-auto">
        {/* Logo Section */}
        <div className="flex items-center justify-center gap-3 mb-8 animate-fadeIn">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{
              background: "linear-gradient(145deg, #006B3F 0%, #00a85a 100%)",
              boxShadow: "0 10px 20px -5px rgba(0,107,63,0.4)"
            }}
          >
            <ShieldCheck className="text-white w-6 h-6" />
          </div>
          <div>
            <span className="text-2xl font-bold text-[#1E293B] tracking-tight">
              ZEMOZ
            </span>
            <span className="text-sm font-medium text-[#006B3F] ml-2 bg-[#E8F5E9] px-2 py-1 rounded-md">
              Admin
            </span>
          </div>
        </div>

        {/* Login Card */}
        <div className="admin-card rounded-2xl p-8 animate-slideUp">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-[#1E293B] mb-1">
              Bon retour 👋
            </h1>
            <p className="text-sm text-gray-500">
              Connectez-vous à votre espace administrateur
            </p>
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
              <div className={`input-group flex items-center border rounded-xl px-4 py-3 transition-all bg-white ${
                error?.toLowerCase().includes('email') || error?.toLowerCase().includes('compte') ? 'border-red-300 bg-red-50/50' : 'border-gray-200'
              }`}>
                <Mail className={`w-4 h-4 mr-2 ${
                  error?.toLowerCase().includes('email') || error?.toLowerCase().includes('compte') ? 'text-red-400' : 'text-gray-400'
                }`} />
                <input
                  type="email"
                  required
                  value={formData.email}
                  placeholder="admin@zemoz.com"
                  className="w-full text-sm outline-none bg-transparent text-gray-700 placeholder:text-gray-300"
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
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
                  className="text-xs text-[#006B3F] font-medium hover:underline"
                  tabIndex={loading ? -1 : 0}
                >
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className={`input-group flex items-center border rounded-xl px-4 py-3 transition-all bg-white ${
                error?.toLowerCase().includes('mot de passe') || error?.toLowerCase().includes('password') || error?.toLowerCase().includes('unauthorized') ? 'border-red-300 bg-red-50/50' : 'border-gray-200'
              }`}>
                <Lock className={`w-4 h-4 mr-2 ${
                  error?.toLowerCase().includes('mot de passe') || error?.toLowerCase().includes('password') || error?.toLowerCase().includes('unauthorized') ? 'text-red-400' : 'text-gray-400'
                }`} />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  placeholder="············"
                  className="w-full text-sm outline-none bg-transparent text-gray-700"
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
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
                className="w-4 h-4 border-gray-300 rounded text-[#006B3F] focus:ring-[#006B3F] focus:ring-2"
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

          {/* Support Card */}
          <div className="mt-8 bg-[#F9FAFB] rounded-xl p-4 text-center border border-gray-100">
            <p className="text-sm text-gray-600">
              Besoin d'assistance ?{' '}
              <span className="text-[#006B3F] font-semibold cursor-pointer hover:underline">
                Contactez le support
              </span>
            </p>
          </div>
        </div>

        {/* Branding Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-400 uppercase tracking-widest">
            © 2026 ZEMOZ · Espace sécurisé
          </p>
          {/* Mini barre couleurs */}
          <div className="flex items-center justify-center gap-1 mt-3">
            {[
              { c: "#006B3F", w: 28 },
              { c: "#FFCB00", w: 20 },
              { c: "#D21034", w: 12 },
              { c: "#FFCB00", w: 20 },
              { c: "#006B3F", w: 28 },
            ].map((s, i) => (
              <div
                key={i}
                className="h-1 rounded-full"
                style={{ background: s.c, width: `${s.w}px`, opacity: 0.5 }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginAdmin;