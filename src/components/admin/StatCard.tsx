// components/ui/stat-card.tsx
import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'green' | 'amber' | 'blue' | 'rose' | 'violet';

// Pastille d'icône : fond clair + icône colorée (comme la référence)
const TONES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  blue: 'bg-sky-50 text-sky-600',
  rose: 'bg-rose-50 text-rose-600',
  violet: 'bg-violet-50 text-violet-600',
};

export interface StatTrend {
  /** Variation (ex. 200 ou -3). Le signe décide de la couleur. */
  value: number;
  /** Texte avant la pilule, ex. "Hausse de" */
  before?: string;
  /** Texte après la pilule, ex. "cette semaine" */
  after?: string;
  /** Unité collée à la valeur, ex. "%" */
  unit?: string;
}

export interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  /** Texte collé au chiffre, ex. "FCFA" */
  suffix?: string;
  trend?: StatTrend;
  /** Points de la mini-courbe (optionnel) */
  sparkline?: number[];
  tone?: Tone;
  loading?: boolean;
  /** Affiche le bouton "⋯" si fourni */
  onMenuClick?: () => void;
  className?: string;
}

/** Compteur animé, désactivé si "réduire les animations" est actif */
const useCountUp = (target: number, enabled: boolean, duration = 700) => {
  const [display, setDisplay] = useState(enabled ? 0 : target);
  const raf = useRef<number>();

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || reduce) {
      setDisplay(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setDisplay(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [target, enabled, duration]);

  return display;
};

/** Mini-courbe lissée, couleur selon la tendance */
const Sparkline = ({ data, color }: { data: number[]; color: string }) => {
  const gradId = useId();
  if (data.length < 2) return null;

  const w = 96;
  const h = 36;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * w,
    y: 4 + (1 - (v - min) / range) * (h - 8),
  }));

  // Lissage : courbes quadratiques passant par les milieux des segments
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q${pts[i].x},${pts[i].y} ${mx},${my}`;
  }
  const last = pts[pts.length - 1];
  d += ` T${last.x},${last.y}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-24 shrink-0" aria-hidden>
      <defs>
        <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${gradId})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const StatCard = ({
  icon,
  label,
  value,
  suffix,
  trend,
  sparkline,
  tone = 'green',
  loading = false,
  onMenuClick,
  className,
}: StatCardProps) => {
  const isNumber = typeof value === 'number';
  const animated = useCountUp(isNumber ? value : 0, isNumber && !loading);
  const shown = isNumber ? Math.round(animated).toLocaleString('fr-FR') : value;

  const positive = (trend?.value ?? 0) >= 0;
  const sparkColor = trend ? (positive ? '#16a34a' : '#ef4444') : '#16a34a';

  return (
    <div
      className={cn(
        'h-full rounded-2xl border border-slate-100 bg-white p-4',
        'shadow-[0_2px_14px_rgba(16,24,40,0.06)] transition-shadow duration-200 hover:shadow-[0_6px_22px_rgba(16,24,40,0.10)]',
        className,
      )}
    >
      {/* En-tête : pastille icône + label + menu */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg [&>svg]:h-4 [&>svg]:w-4',
              TONES[tone],
            )}
          >
            {icon}
          </span>
          <span className="truncate text-sm font-medium text-slate-700">{label}</span>
        </div>

        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label={`Options pour ${label}`}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Corps : chiffre + tendance à gauche, courbe à droite */}
      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded-md bg-slate-100" />
          ) : (
            <p className="flex items-baseline gap-1.5 truncate text-[28px] font-bold leading-none tracking-tight text-slate-900 tabular-nums">
              {shown}
              {suffix && <span className="text-sm font-semibold text-slate-500">{suffix}</span>}
            </p>
          )}

          <div className="mt-3 flex min-h-[20px] flex-wrap items-center gap-1.5 text-xs text-slate-500">
            {loading ? (
              <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
            ) : (
              trend && (
                <>
                  {trend.before && <span>{trend.before}</span>}
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
                      positive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600',
                    )}
                  >
                    {positive ? '+' : ''}
                    {trend.value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}
                    {trend.unit ?? ''}
                  </span>
                  {trend.after && <span>{trend.after}</span>}
                </>
              )
            )}
          </div>
        </div>

        {!loading && sparkline && <Sparkline data={sparkline} color={sparkColor} />}
      </div>
    </div>
  );
};

export const StatsGrid = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4', className)}>
    {children}
  </div>
);