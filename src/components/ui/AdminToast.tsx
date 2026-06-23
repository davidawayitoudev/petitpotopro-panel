// AdminToast.tsx — Système de toast custom pour le panel admin
import { useEffect, useState, createContext, useContext, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  success: (message: string, duration?: number) => void;
  error:   (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
  info:    (message: string, duration?: number) => void;
}

// ─── Config visuelle ──────────────────────────────────────────────────────────

const config: Record<ToastType, { icon: React.ElementType; color: string; bg: string }> = {
  success: { icon: CheckCircle,   color: '#16a34a', bg: '#f0fdf4' },
  error:   { icon: XCircle,       color: '#dc2626', bg: '#fef2f2' },
  warning: { icon: AlertTriangle, color: '#d97706', bg: '#fffbeb' },
  info:    { icon: Info,          color: '#2563eb', bg: '#eff6ff' },
};

// ─── Composant Toast individuel ───────────────────────────────────────────────

interface SingleToastProps extends ToastItem {
  onRemove: (id: string) => void;
}

const SingleToast = ({ id, message, type, duration, onRemove }: SingleToastProps) => {
  const [visible, setVisible] = useState(false);   // pour l'animation d'entrée
  const [leaving, setLeaving] = useState(false);   // pour l'animation de sortie
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const dismiss = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onRemove(id), 300);
  }, [id, onRemove]);

  useEffect(() => {
    // Légère attente pour déclencher l'animation d'entrée
    const frame = requestAnimationFrame(() => setVisible(true));
    timerRef.current = setTimeout(dismiss, duration);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timerRef.current);
    };
  }, [dismiss, duration]);

  const { icon: Icon, color, bg } = config[type];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '13px 16px',
        minWidth: '300px',
        maxWidth: '420px',
        background: '#ffffff',
        border: '1px solid rgba(0,0,0,0.08)',
        borderLeft: `3.5px solid ${color}`,
        borderRadius: '0 12px 12px 0',
        boxShadow: '0 4px 20px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)',
        transform: visible && !leaving ? 'translateX(0)' : 'translateX(110%)',
        opacity: visible && !leaving ? 1 : 0,
        transition: 'transform 0.28s cubic-bezier(.22,1,.36,1), opacity 0.25s ease',
        willChange: 'transform, opacity',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Fond coloré subtil */}
      <div style={{
        position: 'absolute', inset: 0,
        background: bg,
        opacity: 0.35,
        pointerEvents: 'none',
      }} />

      {/* Icône */}
      <Icon size={18} color={color} style={{ flexShrink: 0, position: 'relative' }} />

      {/* Message */}
      <span style={{
        fontSize: '13.5px',
        fontWeight: 500,
        color: '#111827',
        flex: 1,
        lineHeight: 1.45,
        position: 'relative',
      }}>
        {message}
      </span>

      {/* Bouton fermer */}
      <button
        onClick={dismiss}
        aria-label="Fermer"
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: '#9ca3af',
          padding: '2px',
          display: 'flex',
          alignItems: 'center',
          borderRadius: '4px',
          transition: 'color 0.15s',
          flexShrink: 0,
          position: 'relative',
        }}
        onMouseEnter={e => (e.currentTarget.style.color = '#374151')}
        onMouseLeave={e => (e.currentTarget.style.color = '#9ca3af')}
      >
        <X size={15} />
      </button>

      {/* Barre de progression */}
      <div style={{
        position: 'absolute',
        bottom: 0, left: 0,
        height: '2px',
        background: color,
        opacity: 0.4,
        animation: `toastProgress ${duration}ms linear forwards`,
      }} />

      <style>{`
        @keyframes toastProgress {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </div>
  );
};

// ─── Container (liste des toasts) ─────────────────────────────────────────────

interface ToastContainerProps {
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}

const ToastContainer = ({ toasts, onRemove }: ToastContainerProps) => {
  if (!toasts.length) return null;
  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        zIndex: 99999,
        pointerEvents: 'none',
      }}
    >
      {toasts.map(t => (
        <div key={t.id} style={{ pointerEvents: 'auto' }}>
          <SingleToast {...t} onRemove={onRemove} />
        </div>
      ))}
    </div>,
    document.body
  );
};

// ─── Contexte ─────────────────────────────────────────────────────────────────

export const ToastContext = createContext<ToastContextValue | null>(null);

let idCounter = 0;

export const AdminToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info', duration = 3500) => {
    const id = `toast-${++idCounter}`;
    setToasts(prev => [...prev, { id, message, type, duration }]);
  }, []);

  const value: ToastContextValue = {
    showToast,
    success: (msg, dur) => showToast(msg, 'success', dur),
    error:   (msg, dur) => showToast(msg, 'error',   dur),
    warning: (msg, dur) => showToast(msg, 'warning', dur),
    info:    (msg, dur) => showToast(msg, 'info',    dur),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useAdminToast = (): ToastContextValue => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useAdminToast doit être utilisé dans AdminToastProvider');
  return ctx;
};
