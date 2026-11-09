import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Flag,
  MapPin,
  RefreshCw,
  Ticket,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournament } from '@/contexts/TournamentContext';
import { useTournamentStore } from '@/stores/tournamentStore';
import {
  DashboardKpi,
  OrganizationDashboardStats,
  OrganizationDashboardRange,
  PlatformDashboardRange,
  SuperAdminDashboardStats,
} from '@/data/models/Dashboard';
import {
  useOrganizationDashboardStats,
  useSuperAdminDashboardStats,
} from '@/hooks/useDashboardStats';

/* ──────────────────────────────────────────────────────────────
   Design tokens
   Concept : un tableau de bord aux tons verts, avec une couleur de marque terrain.
   - Tout le reste est calme : surfaces plates, filets fins, chiffres en police « signalétique ».
   Le mode sombre s'active avec la classe `dark` sur un ancêtre (darkMode: 'class').
   ────────────────────────────────────────────────────────────── */
const styles = `
.pp {
  --pp-surface: #ffffff;
  --pp-sunken: hsl(var(--sand-50));
  --pp-ink: hsl(var(--sand-950));
  --pp-ink-2: hsl(var(--primary));
  --pp-line: hsl(var(--sand-200));
  --pp-brand: hsl(var(--primary));
  --pp-red: #d93a41;
  --pp-blue: #3866e6;
  --pp-card: #e0a000;
  --pp-on-ink: #ffffff;
  font-family: 'DM Sans', sans-serif;
  color: var(--pp-ink);
}
.dark .pp {
  --pp-surface: rgba(255, 255, 255, 0.04);
  --pp-sunken: rgba(255, 255, 255, 0.03);
  --pp-ink: hsl(var(--sand-100));
  --pp-ink-2: hsl(var(--sand-300));
  --pp-line: rgba(255, 255, 255, 0.1);
  --pp-brand: hsl(var(--primary));
  --pp-red: #ff7c82;
  --pp-blue: #6c93ff;
  --pp-card: #ffc93c;
  --pp-on-ink: #07120d;
}
.pp *:focus-visible { outline: 2px solid var(--pp-brand); outline-offset: 2px; }
.pp-display { font-family: 'DM Sans', sans-serif; letter-spacing: 0.01em; }
.pp-num { font-variant-numeric: tabular-nums; }
.pp-muted { color: var(--pp-ink-2); }
.pp-bc { border-color: var(--pp-line); }
.pp-divide > * { border-color: var(--pp-line); }
.pp-up { color: var(--pp-brand); }
.pp-down { color: var(--pp-red); }
.pp-track { background: var(--pp-line); }
.pp-skel { background: var(--pp-line); border-radius: 10px; }
.pp-panel { background: var(--pp-surface); border: 1px solid var(--pp-line); border-radius: 14px; }
.pp-sunken { background: var(--pp-sunken); }
.pp-select, .pp-btn {
  background: var(--pp-surface); border: 1px solid var(--pp-line); border-radius: 10px;
  color: var(--pp-ink); font-size: 14px; font-weight: 600; transition: border-color .15s;
}
.pp-select:hover, .pp-btn:hover { border-color: var(--pp-brand); }
.pp-strip { background: var(--pp-surface); border: 1px solid var(--pp-line); border-radius: 14px; overflow: hidden; }
.pp-strip > div { margin: -1px 0 0 -1px; width: calc(100% + 1px); }
.pp-cell { border: solid var(--pp-line); border-width: 1px 0 0 1px; }
.pp-hero {
  --pp-brand: hsl(var(--primary-light));
  --pp-red: #ff8f94;
  background-color: hsl(var(--primary-hover));
  background-image: repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 72px, rgba(255,255,255,0) 72px 144px);
  color: hsl(var(--primary-foreground));
  border-radius: 18px;
}
.dark .pp-hero { background-color: hsl(var(--background)); }
`;

/* ──────────────────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────────────────── */
const money = (value: number): string =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value || 0)} FCFA`;

const count = (value: number): string =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value || 0);

const axisTick = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.0', '')} M`;
  if (Math.abs(value) >= 1_000) return `${Math.round(value / 1_000)} k`;
  return String(value);
};

const safeDate = (date?: string | null): Date | null => {
  if (!date) return null;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const relativeDate = (date: string): string => {
  const parsed = safeDate(date);
  return parsed ? formatDistanceToNow(parsed, { addSuffix: true, locale: fr }) : 'Date inconnue';
};

const dateLabel = (date: string): string => {
  const parsed = safeDate(date);
  return parsed ? format(parsed, 'dd MMM', { locale: fr }) : date;
};

const TRANSACTION_LABEL: Record<string, string> = {
  DEPOT: 'Dépôt',
  RETRAIT: 'Retrait',
  GAIN: 'Gain',
};

const getRequestErrorMessage = (error: unknown): string => {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = error.response;
    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;
      if (data && typeof data === 'object' && 'message' in data) {
        const message = data.message;
        if (typeof message === 'string') return message;
        if (Array.isArray(message)) return message.join(', ');
      }
      if (response && typeof response === 'object' && 'status' in response && response.status === 403) {
        return 'Le serveur a refusé l’accès aux statistiques pour ce rôle. Vérifiez les permissions de l’endpoint pour ORGANIZER.';
      }
    }
  }
  return error instanceof Error ? error.message : 'Une erreur est survenue.';
};

/** Le chiffre du bandeau « roule » vers sa valeur, comme un tableau de score. Respecte prefers-reduced-motion. */
const useCountUp = (target: number, duration = 1000): number => {
  const [value, setValue] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const safe = Number.isFinite(target) ? target : 0;
    const reduce =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      from.current = safe;
      setValue(safe);
      return;
    }
    const origin = from.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(origin + (safe - origin) * eased);
      from.current = current;
      setValue(current);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
};

/* ──────────────────────────────────────────────────────────────
   Briques d'interface
   ────────────────────────────────────────────────────────────── */
const PitchLines = () => (
  <svg
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 h-full w-full"
    viewBox="0 0 800 320"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
    stroke="rgba(255,255,255,0.1)"
    strokeWidth="2"
  >
    <rect x="16" y="16" width="768" height="288" rx="4" />
    <line x1="400" y1="16" x2="400" y2="304" />
    <circle cx="400" cy="160" r="56" />
    <circle cx="400" cy="160" r="3" fill="rgba(255,255,255,0.1)" />
    <rect x="16" y="86" width="104" height="148" />
    <rect x="16" y="124" width="36" height="72" />
    <rect x="680" y="86" width="104" height="148" />
    <rect x="748" y="124" width="36" height="72" />
  </svg>
);

const Panel = ({
  title,
  subtitle,
  action,
  className = '',
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <section className={`pp-panel p-5 sm:p-6 ${className}`}>
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="pp-display text-[24px] font-bold leading-none">{title}</h2>
        {subtitle && <p className="pp-muted mt-1.5 text-[13px]">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

const RangeToggle = <T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) => (
  <div className="pp-bc flex rounded-[10px] border p-0.5" role="group" aria-label="Période">
    {options.map((option) => {
      const active = value === option.value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(option.value)}
          className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold transition ${active ? '' : 'pp-muted hover:opacity-80'}`}
          style={active ? { background: 'var(--pp-ink)', color: 'var(--pp-on-ink)' } : undefined}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

const Header = ({
  title,
  description,
  onRefresh,
  refreshing,
  updatedAt,
  controls,
}: {
  title: string;
  description: string;
  onRefresh: () => void;
  refreshing: boolean;
  updatedAt?: string;
  controls?: ReactNode;
}) => (
  <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
    <div className="min-w-0">
      <h1 className="pp-display text-[44px] font-extrabold leading-[0.95] sm:text-[56px]">{title}</h1>
      <p className="pp-muted mt-2 text-sm">{description}</p>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      {controls}
      {updatedAt && (
        <p className="pp-muted hidden text-xs sm:block">Mis à jour {relativeDate(updatedAt)}</p>
      )}
      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className="pp-btn inline-flex items-center gap-2 px-3.5 py-2.5 disabled:opacity-60"
      >
        <RefreshCw className={`h-4 w-4 ${refreshing ? 'motion-safe:animate-spin' : ''}`} />
        Actualiser
      </button>
    </div>
  </header>
);

const Trend = ({ pct }: { pct: number }) => {
  const up = (pct ?? 0) >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${up ? 'pp-up' : 'pp-down'}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? '+' : ''}
      {pct ?? 0} %
    </span>
  );
};

const Sparkline = ({
  values,
  color,
  className = 'h-10 w-24',
}: {
  values: number[];
  color: string;
  className?: string;
}) => {
  const id = `spark-${useId().replace(/:/g, '')}`;
  if (!values?.length) return null;
  return (
    <div className={`shrink-0 ${className}`} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={values.map((value, index) => ({ index, value }))}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.3 }} />
              <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${id})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

const Stat = ({
  label,
  value,
  icon: Icon,
  unit,
  trendPct,
  sparkline,
  className = '',
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  unit?: string;
  trendPct?: number;
  sparkline?: number[];
  className?: string;
}) => (
  <div className={`pp-cell min-w-0 p-5 ${className}`}>
    <div className="flex items-center justify-between gap-2">
      <p className="pp-muted text-[13px] font-medium">{label}</p>
      <Icon className="pp-muted h-4 w-4 shrink-0" />
    </div>
    <div className="mt-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="pp-display pp-num truncate text-[38px] font-bold leading-none">
          {count(value)}
          {unit && <span className="pp-muted ml-1.5 text-base font-semibold">{unit}</span>}
        </p>
        {trendPct !== undefined && (
          <div className="mt-2">
            <Trend pct={trendPct} />
          </div>
        )}
      </div>
      {sparkline && sparkline.length > 0 && (
        <Sparkline
          values={sparkline}
          color={(trendPct ?? 0) >= 0 ? 'var(--pp-brand)' : 'var(--pp-red)'}
          className="h-9 w-20"
        />
      )}
    </div>
  </div>
);

const SplitBar = ({
  segments,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
}) => {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <div>
      <div
        className="pp-track flex h-2.5 gap-[2px] overflow-hidden rounded-full"
        role="img"
        aria-label={segments.map((segment) => `${segment.label} : ${segment.value}`).join(', ')}
      >
        {segments.map(
          (segment) =>
            segment.value > 0 && (
              <span
                key={segment.label}
                className="h-full"
                style={{ width: `${(segment.value / total) * 100}%`, background: segment.color }}
              />
            ),
        )}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3">
        {segments.map((segment) => (
          <div key={segment.label}>
            <dt className="pp-muted flex items-center gap-1.5 text-xs">
              <span className="h-2 w-2 rounded-full" style={{ background: segment.color }} />
              {segment.label}
            </dt>
            <dd className="pp-display pp-num mt-1 text-[28px] font-bold leading-none">{count(segment.value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

const BarList = ({
  items,
  format: formatValue = count,
}: {
  items: Array<{ id: string; label: string; value: number; hint?: string }>;
  format?: (value: number) => string;
}) => {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ol className="space-y-4">
      {items.map((item, index) => (
        <li key={item.id}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate text-sm font-semibold">{item.label}</p>
            <p className="pp-num shrink-0 text-sm font-semibold">{formatValue(item.value)}</p>
          </div>
          <div className="pp-track mt-2 h-1.5 overflow-hidden rounded-full">
            <div
              className="h-full rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                background: index === 0 ? 'var(--pp-brand)' : 'var(--pp-ink-2)',
                opacity: index === 0 ? 1 : 0.55,
              }}
            />
          </div>
          {item.hint && <p className="pp-muted mt-1 text-xs">{item.hint}</p>}
        </li>
      ))}
    </ol>
  );
};

const DashboardTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="pp-bc rounded-xl border bg-white px-3 py-2 shadow-xl dark:bg-[hsl(var(--sand-50))]">
      {label && <p className="mb-1 text-xs text-slate-500 dark:text-slate-400">{dateLabel(label)}</p>}
      {payload.map((item) => (
        <p key={item.name} className="text-xs font-semibold text-slate-800 dark:text-white">
          <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: item.color }} />
          {item.name} : {money(Number(item.value ?? 0))}
        </p>
      ))}
    </div>
  );
};

const ChartKey = ({ items }: { items: Array<{ label: string; color: string }> }) => (
  <div className="flex flex-wrap gap-4">
    {items.map((item) => (
      <span key={item.label} className="pp-muted inline-flex items-center gap-2 text-xs">
        <span className="h-0.5 w-4 rounded-full" style={{ background: item.color }} />
        {item.label}
      </span>
    ))}
  </div>
);

const LoadingState = () => (
  <div className="space-y-6 motion-safe:animate-pulse" aria-busy="true" aria-label="Chargement">
    <div className="pp-skel h-12 w-72" />
    <div className="pp-skel h-64 w-full" />
    <div className="grid gap-4 sm:grid-cols-3">
      {[0, 1, 2].map((key) => (
        <div key={key} className="pp-skel h-28" />
      ))}
    </div>
    <div className="grid gap-4 xl:grid-cols-12">
      <div className="pp-skel h-80 xl:col-span-8" />
      <div className="pp-skel h-80 xl:col-span-4" />
    </div>
  </div>
);

const ErrorState = ({ message, retry }: { message: string; retry: () => void }) => (
  <div className="pp-panel flex min-h-64 flex-col items-center justify-center p-8 text-center" role="alert">
    <AlertCircle className="pp-down mb-3 h-9 w-9" />
    <p className="pp-display text-2xl font-bold">Impossible de charger les statistiques</p>
    <p className="pp-muted mt-2 max-w-lg text-sm">{message}</p>
    <button
      type="button"
      onClick={retry}
      className="mt-5 inline-flex items-center gap-2 rounded-[10px] bg-[hsl(var(--secondary))] px-4 py-2.5 text-sm font-semibold text-secondary-foreground transition hover:brightness-95"
    >
      <RefreshCw className="h-4 w-4" /> Réessayer
    </button>
  </div>
);

const EmptyState = ({ message }: { message: string }) => (
  <div className="pp-muted flex min-h-36 flex-col items-center justify-center gap-2 text-center text-sm">
    <Activity className="h-5 w-5 opacity-60" />
    <p className="max-w-sm">{message}</p>
  </div>
);

/* ──────────────────────────────────────────────────────────────
   Vue Super Admin
   ────────────────────────────────────────────────────────────── */
const platformRanges: Array<{ value: PlatformDashboardRange; label: string }> = [
  { value: '7d', label: '7 j' },
  { value: '30d', label: '30 j' },
  { value: '12m', label: '12 mois' },
];

const PlatformHero = ({ kpis }: { kpis: SuperAdminDashboardStats['kpis'] }) => {
  const gains = useCountUp(kpis.gainsPlateforme.value);
  const totalDepots = Number.isFinite(kpis.totalDepots.value) ? kpis.totalDepots.value : 0;
  const totalRetraits = Number.isFinite(kpis.totalRetraits.value) ? kpis.totalRetraits.value : 0;
  const netDeposits = totalDepots - totalRetraits;
  const roi = totalDepots > 0 ? (netDeposits / totalDepots) * 100 : null;
  const flows: Array<{ label: string; value: string; icon: LucideIcon; className?: string }> = [
    { label: 'Total dépôts', value: money(totalDepots), icon: ArrowDownLeft },
    { label: 'Total retraits', value: money(totalRetraits), icon: ArrowUpRight },
    {
      label: 'Bénéfice net (dépôts − retraits)',
      value: money(netDeposits),
      icon: CircleDollarSign,
      className: netDeposits < 0 ? 'text-[#ff8f94]' : 'text-[hsl(var(--primary-light))]',
    },
    {
      label: 'ROI (bénéfice net ÷ dépôts)',
      value: roi === null ? '—' : `${roi.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`,
      icon: Activity,
      className: roi !== null && roi < 0 ? 'text-[#ff8f94]' : 'text-[hsl(var(--primary-light))]',
    },
  ];

  return (
    <section className="pp-hero relative overflow-hidden">
      <PitchLines />
      <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-white/70">
            <CircleDollarSign className="h-4 w-4" /> Gains de la plateforme
          </p>
          <p className="pp-display pp-num mt-3 text-[64px] font-extrabold leading-[0.9] sm:text-[96px]">
            {count(gains)}
            <span className="ml-2 text-2xl font-bold text-white/60 sm:text-3xl">FCFA</span>
          </p>
          <div className="mt-4 flex items-center gap-3">
            <Trend pct={kpis.gainsPlateforme.trendPct} />
          </div>
          <Sparkline
            values={kpis.gainsPlateforme.sparkline ?? []}
            color="var(--pp-brand)"
            className="mt-5 h-16 w-full max-w-md"
          />
        </div>

        <dl className="flex flex-col justify-center divide-y divide-white/10 self-stretch">
          {flows.map(({ label, value, icon: Icon, className }) => (
            <div key={label} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <dt className="flex items-center gap-2 text-sm text-white/70">
                  <Icon className="h-4 w-4" /> {label}
                </dt>
                <dd className={`pp-display pp-num mt-1.5 truncate text-[32px] font-bold leading-none ${className ?? ''}`}>
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
        <p className="text-xs text-white/55 lg:col-span-2">
          Le bénéfice net affiché correspond aux dépôts moins les retraits sur la période sélectionnée ; le ROI est calculé sur les dépôts.
        </p>
      </div>
    </section>
  );
};

const SuperAdminDashboard = () => {
  const [range, setRange] = useState<PlatformDashboardRange>('30d');
  const query = useSuperAdminDashboardStats(range);
  const stats = query.data;

  if (query.isLoading) return <LoadingState />;
  if (query.isError || !stats) {
    return <ErrorState message={getRequestErrorMessage(query.error)} retry={() => void query.refetch()} />;
  }

  const tournamentsByOrg = [...stats.tournoisParOrganisation]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((organization, index) => ({
      id: `${organization.nom}-${index}`,
      label: organization.nom,
      value: organization.count,
    }));

  const topOrganizations = stats.topOrganisations.slice(0, 5).map((organization) => ({
    id: organization.organisationId,
    label: organization.nom,
    value: organization.revenus,
    hint: `${count(organization.nbTournois)} tournoi${organization.nbTournois > 1 ? 's' : ''}`,
  }));

  return (
    <div className="space-y-6">
      <Header
        title="Vue globale"
        description="Les indicateurs essentiels de la plateforme, en un regard."
        updatedAt={stats.generatedAt}
        refreshing={query.isFetching}
        onRefresh={() => void query.refetch()}
        controls={<RangeToggle<PlatformDashboardRange> value={range} options={platformRanges} onChange={setRange} />}
      />

      <PlatformHero kpis={stats.kpis} />

      <div className="pp-strip">
        <div className="grid sm:grid-cols-3">
          <Stat label="Organisations" value={stats.kpis.organisations.value} trendPct={stats.kpis.organisations.trendPct} sparkline={stats.kpis.organisations.sparkline} icon={Building2} />
          <Stat label="Tournois actifs" value={stats.kpis.tournoisActifs.value} trendPct={stats.kpis.tournoisActifs.trendPct} sparkline={stats.kpis.tournoisActifs.sparkline} icon={Trophy} />
          <Stat label="Utilisateurs" value={stats.kpis.utilisateurs.value} trendPct={stats.kpis.utilisateurs.trendPct} sparkline={stats.kpis.utilisateurs.sparkline} icon={Users} />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Panel
          title="Dépôts et retraits"
          subtitle="Flux financiers agrégés sur la période"
          className="xl:col-span-8"
          action={<ChartKey items={[{ label: 'Dépôts', color: 'var(--pp-brand)' }, { label: 'Retraits', color: 'var(--pp-blue)' }]} />}
        >
          {stats.depotsVsRetraits.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.depotsVsRetraits} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="ppDeposits" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" style={{ stopColor: 'var(--pp-brand)', stopOpacity: 0.28 }} />
                      <stop offset="100%" style={{ stopColor: 'var(--pp-brand)', stopOpacity: 0 }} />
                    </linearGradient>
                    <linearGradient id="ppWithdrawals" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" style={{ stopColor: 'var(--pp-blue)', stopOpacity: 0.2 }} />
                      <stop offset="100%" style={{ stopColor: 'var(--pp-blue)', stopOpacity: 0 }} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--pp-line)" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={dateLabel} tickLine={false} axisLine={false} tick={{ fill: 'var(--pp-ink-2)', fontSize: 11 }} />
                  <YAxis tickFormatter={axisTick} tickLine={false} axisLine={false} tick={{ fill: 'var(--pp-ink-2)', fontSize: 11 }} />
                  <Tooltip content={<DashboardTooltip />} cursor={{ stroke: 'var(--pp-ink-2)', strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="depots" name="Dépôts" stroke="var(--pp-brand)" strokeWidth={2.5} fill="url(#ppDeposits)" />
                  <Area type="monotone" dataKey="retraits" name="Retraits" stroke="var(--pp-blue)" strokeWidth={2.5} fill="url(#ppWithdrawals)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState message="Aucun mouvement financier sur cette période." />
          )}
        </Panel>

        <Panel title="Tournois par organisation" subtitle="Les organisations les plus actives" className="xl:col-span-4">
          {tournamentsByOrg.length ? <BarList items={tournamentsByOrg} /> : <EmptyState message="Aucune organisation à afficher." />}
        </Panel>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Panel title="Tickets" subtitle="Utilisation des tickets">
          {stats.tickets.total ? (
            <>
              <p className="pp-display pp-num mb-5 text-[56px] font-extrabold leading-none">
                {count(stats.tickets.total)}
                <span className="pp-muted ml-2 text-base font-semibold">au total</span>
              </p>
              <SplitBar
                segments={[
                  { label: 'Vendus', value: stats.tickets.vendus, color: 'var(--pp-brand)' },
                  { label: 'Utilisés', value: stats.tickets.utilises, color: 'var(--pp-blue)' },
                  { label: 'Expirés', value: stats.tickets.expires, color: 'var(--pp-red)' },
                ]}
              />
            </>
          ) : (
            <EmptyState message="Aucun ticket enregistré." />
          )}
        </Panel>

        <Panel title="Coupons paris" subtitle="Résultats et mises">
          <SplitBar
            segments={[
              { label: 'Gagnés', value: stats.couponsParis.gagnes, color: 'var(--pp-brand)' },
              { label: 'Perdus', value: stats.couponsParis.perdus, color: 'var(--pp-red)' },
              { label: 'En cours', value: stats.couponsParis.enCours, color: 'var(--pp-card)' },
            ]}
          />
          <div className="pp-sunken mt-5 rounded-[10px] p-4">
            <p className="pp-muted text-xs">Montant total misé</p>
            <p className="pp-display pp-num mt-1 text-[30px] font-bold leading-none">{money(stats.couponsParis.montantTotalMise)}</p>
          </div>
        </Panel>

        <Panel title="Coupons tournoi" subtitle="Vue d’ensemble des coupons">
          <dl className="pp-divide divide-y">
            {[
              { label: 'Total des coupons', value: count(stats.couponsTournoi.total) },
              { label: 'Coupons actifs', value: count(stats.couponsTournoi.actifs) },
              { label: 'Montant total', value: money(stats.couponsTournoi.montantTotal) },
            ].map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                <dt className="pp-muted text-[13px]">{row.label}</dt>
                <dd className="pp-display pp-num text-[26px] font-bold leading-none">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Top organisations" subtitle="Classement par revenus">
          {topOrganizations.length ? <BarList items={topOrganizations} format={money} /> : <EmptyState message="Aucune organisation classée." />}
        </Panel>
      </div>

      <Panel title="Dernières transactions" subtitle="Activité financière récente">
        {stats.dernieresTransactions.length ? (
          <ul>
            {stats.dernieresTransactions.slice(0, 8).map((transaction) => {
              const isDeposit = transaction.type === 'DEPOT';
              const isGain = transaction.type === 'GAIN';
              const Icon = isDeposit ? ArrowDownLeft : isGain ? Trophy : ArrowUpRight;
              const color = isDeposit ? 'var(--pp-brand)' : isGain ? 'var(--pp-card)' : 'var(--pp-red)';
              return (
                <li key={transaction.id} className="pp-bc flex items-center gap-4 border-b py-3.5 first:pt-0 last:border-0 last:pb-0">
                  <span className="pp-bc flex h-9 w-9 shrink-0 items-center justify-center rounded-full border" style={{ color }}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{transaction.utilisateur}</p>
                    <p className="pp-muted mt-0.5 text-xs">
                      {TRANSACTION_LABEL[transaction.type] ?? transaction.type}, {relativeDate(transaction.date)}
                    </p>
                  </div>
                  <p className="pp-display pp-num shrink-0 text-xl font-bold" style={{ color }}>
                    {isDeposit ? '+' : '−'}
                    {money(transaction.montant)}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState message="Aucune transaction récente." />
        )}
      </Panel>
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────
   Vue Organisation
   ────────────────────────────────────────────────────────────── */
type UpcomingMatch = NonNullable<OrganizationDashboardStats['prochainsMatchs']>[number];

const organizationRanges: Array<{ value: OrganizationDashboardRange; label: string }> = [
  { value: '7d', label: '7 j' },
  { value: '30d', label: '30 j' },
  { value: 'all', label: 'Tout' },
];

const TeamLogo = ({ logo, name, size = 'sm' }: { logo: string | null; name: string; size?: 'sm' | 'lg' }) => {
  const [failed, setFailed] = useState(false);
  const box = size === 'lg' ? 'h-14 w-14 text-lg' : 'h-6 w-6 text-[10px]';
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 font-bold ring-1 ring-black/5 ${box}`} style={{ background: size === 'lg' ? undefined : 'var(--pp-sunken)' }}>
      {logo && !failed ? (
        <img src={logo} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
};

const NextMatchBoard = ({ match, hasTournament }: { match?: UpcomingMatch; hasTournament: boolean }) => {
  if (!match) {
    return (
      <div className="flex items-center justify-center rounded-xl bg-black/25 p-6 text-center text-sm text-white/70 ring-1 ring-white/10">
        {hasTournament ? 'Aucun match programmé pour ce tournoi.' : 'Sélectionnez un tournoi pour voir son prochain match.'}
      </div>
    );
  }
  const date = safeDate(match.date);
  return (
    <div className="rounded-xl bg-black/25 p-5 ring-1 ring-white/10">
      <div className="flex items-center justify-between gap-2 text-xs text-white/70">
        <span>Prochain match</span>
        <span className="rounded-md bg-white/10 px-2 py-0.5 font-semibold text-white">{match.statut || 'À venir'}</span>
      </div>
      <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        {[match.equipeA, match.equipeB].map((team, index) => (
          <div key={index} className={`flex min-w-0 flex-col items-center gap-2 text-center ${index === 1 ? 'order-3' : 'order-1'}`}>
            <TeamLogo logo={team.logo} name={team.nom} size="lg" />
            <p className="w-full truncate text-sm font-semibold">{team.nom}</p>
          </div>
        ))}
        <div className="order-2 text-center">
          <p className="pp-display pp-num text-[44px] font-extrabold leading-none">{date ? format(date, 'HH:mm') : 'VS'}</p>
          <p className="mt-1 text-xs text-white/70">{date ? format(date, 'EEE d MMM', { locale: fr }) : 'Date à confirmer'}</p>
        </div>
      </div>
      <div className="mt-5 grid gap-1.5 border-t border-white/10 pt-4 text-xs text-white/70">
        <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /> {match.terrain || 'Terrain à confirmer'}</p>
        <p className="flex items-center gap-2"><Flag className="h-3.5 w-3.5 shrink-0" /> Arbitre : {match.arbitre || 'à confirmer'}</p>
      </div>
    </div>
  );
};

const OrganizationHero = ({
  organisation,
  match,
  hasTournament,
  onOpen,
}: {
  organisation: OrganizationDashboardStats['organisation'];
  match?: UpcomingMatch;
  hasTournament: boolean;
  onOpen: () => void;
}) => {
  const balance = useCountUp(organisation.solde);
  return (
    <section className="pp-hero relative overflow-hidden">
      <PitchLines />
      <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:gap-12">
        <div className="flex min-w-0 flex-col justify-between gap-8">
          <div>
            <p className="flex items-center gap-2 text-sm text-white/70">
              <Wallet className="h-4 w-4" /> Solde de l’organisation
            </p>
            <p className="pp-display pp-num mt-3 text-[64px] font-extrabold leading-[0.9] sm:text-[88px]">
              {count(balance)}
              <span className="ml-2 text-2xl font-bold text-white/60 sm:text-3xl">FCFA</span>
            </p>
            <p className="mt-3 text-sm text-white/70">{organisation.nom}</p>
          </div>
          <div>
            <button
              type="button"
              onClick={onOpen}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[hsl(var(--secondary))] px-4 py-2.5 text-sm font-semibold text-secondary-foreground transition hover:brightness-95"
            >
              Voir les transactions <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <NextMatchBoard match={match} hasTournament={hasTournament} />
      </div>
    </section>
  );
};

const MatchRow = ({ match }: { match: UpcomingMatch }) => {
  const date = safeDate(match.date);
  return (
    <li className="pp-bc flex items-start gap-4 border-b py-4 first:pt-0 last:border-0 last:pb-0">
      <div className="w-12 shrink-0 text-center">
        <p className="pp-display pp-num text-[32px] font-bold leading-none">{date ? format(date, 'dd') : '—'}</p>
        <p className="pp-muted mt-0.5 text-xs">{date ? format(date, 'MMM', { locale: fr }) : ''}</p>
      </div>
      <div className="min-w-0 flex-1">
        {[match.equipeA, match.equipeB].map((team, index) => (
          <div key={index} className="flex min-w-0 items-center gap-2 py-0.5 text-sm font-semibold">
            <TeamLogo logo={team.logo} name={team.nom} />
            <span className="truncate">{team.nom}</span>
          </div>
        ))}
        <p className="pp-muted mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{date ? format(date, 'HH:mm') : relativeDate(match.date)}</span>
          <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{match.terrain || 'Terrain à confirmer'}</span>
          <span className="inline-flex items-center gap-1"><Flag className="h-3 w-3" />{match.arbitre || 'Arbitre à confirmer'}</span>
        </p>
      </div>
      <span className="pp-sunken pp-muted shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold">{match.statut || 'À venir'}</span>
    </li>
  );
};

const PoolStandings = ({ pools }: { pools: OrganizationDashboardStats['classementPoules'] }) => {
  const [activePool, setActivePool] = useState('');
  const selectedPool = pools.find((pool) => pool.poule === activePool) ?? pools[0];

  useEffect(() => {
    if (!pools.some((pool) => pool.poule === activePool)) setActivePool(pools[0]?.poule ?? '');
  }, [activePool, pools]);

  return (
    <Panel title="Classement des poules" subtitle="Classement du tournoi sélectionné" className="xl:col-span-8">
      {!pools.length ? (
        <EmptyState message="Aucun classement de poule disponible." />
      ) : (
        <>
          <div className="pp-bc mb-4 flex flex-wrap gap-x-5 border-b" role="tablist" aria-label="Poules">
            {pools.map((pool) => {
              const active = selectedPool?.poule === pool.poule;
              return (
                <button
                  key={pool.poule}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActivePool(pool.poule)}
                  className={`-mb-px border-b-2 pb-2.5 text-sm font-semibold transition ${active ? '' : 'pp-muted border-transparent hover:opacity-80'}`}
                  style={active ? { borderColor: 'var(--pp-brand)' } : undefined}
                >
                  {pool.poule}
                </button>
              );
            })}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead>
                <tr className="pp-muted text-xs">
                  <th className="pb-3 pr-3 font-medium">Équipe</th>
                  {['Pts', 'J', 'G', 'N', 'P', 'Diff'].map((heading) => (
                    <th key={heading} className="px-2 pb-3 text-center font-medium">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(selectedPool?.equipes ?? []).map((team, index) => (
                  <tr key={team.equipeId} className="pp-bc border-t">
                    <td className="py-3 pr-3" style={index === 0 ? { boxShadow: 'inset 3px 0 0 var(--pp-brand)', paddingLeft: 12 } : { paddingLeft: 12 }}>
                      <div className="flex items-center gap-3">
                        <span className="pp-muted pp-num w-4 text-xs">{index + 1}</span>
                        <TeamLogo logo={team.logo} name={team.nom} />
                        <span className="max-w-44 truncate font-semibold">{team.nom}</span>
                      </div>
                    </td>
                    {[team.pts, team.j, team.g, team.n, team.p, team.diff].map((stat, statIndex) => (
                      <td
                        key={statIndex}
                        className={`pp-num px-2 py-3 text-center ${statIndex === 0 ? 'pp-display text-xl font-bold' : 'pp-muted'} ${statIndex === 5 && stat > 0 ? 'pp-up' : ''} ${statIndex === 5 && stat < 0 ? 'pp-down' : ''}`}
                      >
                        {statIndex === 5 && stat > 0 ? `+${stat}` : count(stat)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Panel>
  );
};

const OrganizationDashboard = () => {
  const navigate = useNavigate();
  const [range, setRange] = useState<OrganizationDashboardRange>('30d');
  const { activeOrganization, activeTournoi, tournois, loadingOrganizations, loadingTournois, error: contextError } = useTournament();
  const selectedTournamentId = useTournamentStore((state) => state.activeTournamentId);
  const selectTournament = useTournamentStore((state) => state.selectTournament);

  const availableSelected = tournois.find((tournament) => tournament.id === selectedTournamentId);
  const newestTournois = [...tournois].sort((a, b) => {
    const dateA = new Date(a.startDate ?? a.createdAt ?? 0).getTime() || 0;
    const dateB = new Date(b.startDate ?? b.createdAt ?? 0).getTime() || 0;
    return dateB - dateA;
  });
  const activeTournois = newestTournois.filter((tournament) =>
    ['active', 'en_cours', 'ongoing'].includes((tournament.status ?? '').toLowerCase()),
  );
  const recentTournament = (activeTournois.length ? activeTournois : newestTournois)[0];
  const defaultTournament = activeTournoi ?? recentTournament;
  const selectedTournament = availableSelected ?? defaultTournament;
  const selectedTournamentIdForDashboard = selectedTournament?.id ?? null;

  useEffect(() => {
    if (selectedTournamentIdForDashboard && selectedTournamentIdForDashboard !== selectedTournamentId) {
      selectTournament(selectedTournamentIdForDashboard);
    } else if (!selectedTournamentIdForDashboard && selectedTournamentId) {
      selectTournament(null);
    }
  }, [selectedTournamentIdForDashboard, selectedTournamentId, selectTournament]);

  const canFetch = !loadingOrganizations && !loadingTournois && Boolean(activeOrganization);
  const query = useOrganizationDashboardStats(range, activeOrganization?.id, selectedTournament?.id, canFetch);
  const stats = query.data;

  if (loadingOrganizations || loadingTournois) return <LoadingState />;
  if (contextError && !activeOrganization) {
    return <ErrorState message={contextError} retry={() => window.location.reload()} />;
  }
  if (!activeOrganization) {
    return <EmptyState message="Aucune organisation n’est associée à ce compte." />;
  }
  if (query.isLoading) return <LoadingState />;
  if (query.isError || !stats) {
    return <ErrorState message={getRequestErrorMessage(query.error)} retry={() => void query.refetch()} />;
  }

  const revenueData = stats.revenusParPeriode ?? [];
  const matches = [...(stats.prochainsMatchs ?? [])].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const nextMatch = selectedTournament ? matches[0] : undefined;
  const otherMatches = matches.slice(1, 6);
  const pools = stats.classementPoules ?? [];

  return (
    <div className="space-y-6">
      <Header
        title="Espace organisation"
        description={`Vue opérationnelle de ${stats.organisation.nom}.`}
        updatedAt={stats.generatedAt}
        refreshing={query.isFetching}
        onRefresh={() => void query.refetch()}
        controls={
          <label className="relative">
            <span className="sr-only">Choisir un tournoi</span>
            <select
              aria-label="Choisir un tournoi"
              className="pp-select min-w-52 appearance-none py-2.5 pl-3 pr-9 outline-none"
              value={selectedTournament?.id ?? ''}
              onChange={(event) => {
                const chosen = tournois.find((tournament) => tournament.id === event.target.value);
                if (chosen) selectTournament(chosen.id);
              }}
            >
              {!tournois.length && <option value="">Aucun tournoi disponible</option>}
              {newestTournois.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>
                  {tournament.editionDisplay || tournament.name}
                  {tournament.id === recentTournament?.id ? ' (récent)' : ''}
                </option>
              ))}
            </select>
            <ChevronDown className="pp-muted pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" />
          </label>
        }
      />

      <OrganizationHero
        organisation={stats.organisation}
        match={nextMatch}
        hasTournament={Boolean(selectedTournament)}
        onOpen={() => navigate(`/admin/organisations/${stats.organisation.id}`)}
      />

      {selectedTournament ? (
        <>
          <div className="pp-strip">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
              <Stat label="Équipes" value={stats.kpis.equipes} icon={Users} />
              <Stat label="Matchs joués" value={stats.kpis.matchsJoues} icon={Activity} />
              <Stat label="Buts marqués" value={stats.kpis.butsMarques} icon={Trophy} />
              <Stat label="Tickets vendus" value={stats.kpis.ticketsVendus} icon={Ticket} />
              <Stat
                label="Revenus"
                value={stats.kpis.revenus.value}
                unit="FCFA"
                trendPct={stats.kpis.revenus.trendPct}
                sparkline={stats.kpis.revenus.sparkline ?? []}
                icon={CircleDollarSign}
                className="col-span-2 sm:col-span-1"
              />
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-12">
            <Panel
              title="Revenus du tournoi"
              subtitle={selectedTournament.editionDisplay || selectedTournament.name}
              className="xl:col-span-7"
              action={<RangeToggle<OrganizationDashboardRange> value={range} options={organizationRanges} onChange={setRange} />}
            >
              {revenueData.length ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ppRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" style={{ stopColor: 'var(--pp-brand)', stopOpacity: 0.3 }} />
                          <stop offset="100%" style={{ stopColor: 'var(--pp-brand)', stopOpacity: 0 }} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--pp-line)" strokeDasharray="3 5" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={dateLabel} tickLine={false} axisLine={false} tick={{ fill: 'var(--pp-ink-2)', fontSize: 11 }} />
                      <YAxis tickFormatter={axisTick} tickLine={false} axisLine={false} tick={{ fill: 'var(--pp-ink-2)', fontSize: 11 }} />
                      <Tooltip content={<DashboardTooltip />} cursor={{ stroke: 'var(--pp-ink-2)', strokeDasharray: '3 3' }} />
                      <Area type="monotone" dataKey="montant" name="Revenus" stroke="var(--pp-brand)" strokeWidth={2.5} fill="url(#ppRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState message="Aucun revenu enregistré pour cette période." />
              )}
            </Panel>

            <Panel
              title="À suivre"
              subtitle={otherMatches.length ? `${otherMatches.length} autre${otherMatches.length > 1 ? 's' : ''} rencontre${otherMatches.length > 1 ? 's' : ''} au programme` : 'Calendrier du tournoi'}
              className="xl:col-span-5"
            >
              {otherMatches.length ? (
                <ul>
                  {otherMatches.map((match) => (
                    <MatchRow key={match.id} match={match} />
                  ))}
                </ul>
              ) : (
                <EmptyState message={nextMatch ? 'Pas d’autre match programmé après le prochain.' : 'Aucun prochain match programmé.'} />
              )}
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-12">
            <PoolStandings pools={pools} />
            <Panel title="Coupons paris du tournoi" subtitle="État des paris sur ce tournoi" className="xl:col-span-4">
              <SplitBar
                segments={[
                  { label: 'Gagnés', value: stats.couponsParis.gagnes, color: 'var(--pp-brand)' },
                  { label: 'Perdus', value: stats.couponsParis.perdus, color: 'var(--pp-red)' },
                  { label: 'En cours', value: stats.couponsParis.enCours, color: 'var(--pp-card)' },
                ]}
              />
              <p className="pp-muted pp-sunken mt-5 rounded-[10px] p-3 text-xs">Données limitées au tournoi sélectionné.</p>
            </Panel>
          </div>
        </>
      ) : (
        <div className="pp-panel p-8">
          <EmptyState message="Votre organisation n’a pas encore de tournoi. Les statistiques apparaîtront dès qu’un tournoi sera disponible." />
        </div>
      )}
    </div>
  );
};

/* ──────────────────────────────────────────────────────────────
   Point d'entrée
   ────────────────────────────────────────────────────────────── */
const Dashboard = () => {
  const { role } = useAdminAuth();

  return (
    <div className="pp">
      <style>{styles}</style>
      {role === 'SUPER_ADMIN' ? (
        <SuperAdminDashboard />
      ) : role === 'ORGANISATION' ? (
        <OrganizationDashboard />
      ) : (
        <div className="pp-panel p-8">
          <EmptyState message="Ce compte ne dispose pas d’un rôle back-office autorisé." />
        </div>
      )}
    </div>
  );
};

export default Dashboard;