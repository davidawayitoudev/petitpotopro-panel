// pages/admin/Organizations.tsx
// Liste des organisations accessibles par le compte connecté
import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  ChevronRight,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  Phone,
  PlusCircle,
  RefreshCw,
  Search,
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useMyOrganizations, useOrganizations, useCreateOrganization } from '@/hooks/useAdminQueries';
import { CreateOrganizationDTO } from '@/data/models/Organization';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { cn } from '@/lib/utils';

// ─── Lecture tolérante des champs d'une organisation ─────────────────────────
// Les colonnes / infos n'apparaissent que si au moins une organisation a la donnée.
// Si vos champs API portent d'autres noms, ajoutez-les dans les listes de `readOrg`.

type Raw = Record<string, unknown>;

interface OrgDetails {
  description?: string;
  logo?: string;
  email?: string;
  phone?: string;
  location?: string;
  tournaments?: number;
  members?: number;
  createdAt?: Date;
}

const pick = (raw: Raw, keys: string[]): unknown => {
  for (const key of keys) {
    const value = raw[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
};

const asText = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value.trim() || undefined;
  if (typeof value === 'number') return String(value);
  return undefined;
};

const asNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return undefined;
};

const countOf = (raw: Raw, numericKeys: string[], listKeys: string[]): number | undefined => {
  const direct = asNumber(pick(raw, numericKeys));
  if (direct !== undefined) return direct;
  const counter = raw._count as Raw | undefined;
  if (counter && typeof counter === 'object') {
    const fromCounter = asNumber(pick(counter, listKeys));
    if (fromCounter !== undefined) return fromCounter;
  }
  for (const key of listKeys) {
    if (Array.isArray(raw[key])) return (raw[key] as unknown[]).length;
  }
  return undefined;
};

const readOrg = (org: object): OrgDetails => {
  const raw = org as Raw;
  const created = asText(pick(raw, ['createdAt', 'created_at']));
  const createdDate = created ? new Date(created) : undefined;
  const location = [
    asText(pick(raw, ['address', 'adresse'])),
    asText(pick(raw, ['city', 'ville'])),
    asText(pick(raw, ['country', 'pays'])),
  ]
    .filter(Boolean)
    .join(', ');

  return {
    description: asText(raw.description),
    logo: asText(pick(raw, ['logo', 'logoUrl', 'logo_url', 'image', 'avatar'])),
    email: asText(pick(raw, ['email', 'contactEmail'])),
    phone: asText(pick(raw, ['phone', 'telephone', 'contactPhone'])),
    location: location || undefined,
    tournaments: countOf(raw, ['tournamentsCount', 'tournoisCount', 'nbTournois', 'tournamentCount'], ['tournaments', 'tournois']),
    members: countOf(raw, ['membersCount', 'nbMembres', 'memberCount', 'usersCount'], ['members', 'membres', 'users']),
    createdAt: createdDate && !Number.isNaN(createdDate.getTime()) ? createdDate : undefined,
  };
};

// ─── Helpers d'affichage ──────────────────────────────────────────────────────

const getInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '?';

const isSuspended = (org: { status?: string; isSuspended?: boolean }): boolean =>
  org.status?.toUpperCase() === 'SUSPENDED' || Boolean(org.isSuspended);

const formatNumber = (value: number): string =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value);

const formatDate = (date: Date): string => format(date, 'dd MMM yyyy', { locale: fr });

const slugify = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const OrgLogo: React.FC<{ name: string; logo?: string; className?: string }> = ({ name, logo, className }) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(logo) && !failed;
  return (
    <div
      className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border text-sm font-semibold',
        showImage ? 'bg-background' : 'border-transparent bg-primary/10 text-primary',
        className,
      )}
    >
      {showImage ? (
        <img
          src={logo}
          alt={`Logo de ${name}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
};

const StatusBadge: React.FC<{ suspended: boolean }> = ({ suspended }) =>
  suspended ? (
    <Badge variant="destructive">Suspendue</Badge>
  ) : (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Active
    </Badge>
  );

// ─── Formulaire de création ───────────────────────────────────────────────────

interface CreateOrgFormProps {
  onClose: () => void;
}

const CreateOrgForm: React.FC<CreateOrgFormProps> = ({ onClose }) => {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugCustomized, setSlugCustomized] = useState(false);
  const [description, setDescription] = useState('');
  const [logo, setLogo] = useState('');
  const createOrg = useCreateOrganization();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;

    const dto: CreateOrganizationDTO = { name: name.trim(), slug: slug.trim() };
    if (description.trim()) dto.description = description.trim();
    if (logo.trim()) dto.logo = logo.trim();

    createOrg.mutate(dto, {
      onSuccess: () => {
        toast.success('Organisation créée avec succès');
        onClose();
      },
      onError: (error: Error) => {
        toast.error(error.message || 'Erreur lors de la création');
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="org-name">Nom de l'organisation *</Label>
        <Input
          id="org-name"
          placeholder="Ex: Club Petitpoto Paris"
          value={name}
          onChange={(e) => {
            const value = e.target.value;
            setName(value);
            if (!slugCustomized) setSlug(slugify(value));
          }}
          required
          autoFocus
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="org-slug">Identifiant URL *</Label>
        <Input
          id="org-slug"
          placeholder="club-petitpoto-paris"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugCustomized(true);
          }}
          required
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
        />
        <p className="text-xs text-muted-foreground">Doit être unique et sans espace.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="org-desc">Description</Label>
        <Textarea
          id="org-desc"
          placeholder="Description de l'organisation..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="org-logo">URL du logo</Label>
        <Input
          id="org-logo"
          type="url"
          placeholder="https://..."
          value={logo}
          onChange={(e) => setLogo(e.target.value)}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" disabled={createOrg.isPending || !name.trim() || !slug.trim()}>
          {createOrg.isPending ? 'Création...' : 'Créer'}
        </Button>
      </DialogFooter>
    </form>
  );
};

// ─── Tableau ──────────────────────────────────────────────────────────────────

type ViewMode = 'table' | 'cards';
type SortKey = 'name' | 'tournaments' | 'members' | 'createdAt';
interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

const thClass = 'whitespace-nowrap px-4 py-4 text-left text-base font-bold text-foreground';

const SortHeader: React.FC<{
  label: string;
  sortKey: SortKey;
  sort: SortState;
  onSort: (key: SortKey) => void;
  align?: 'left' | 'right';
}> = ({ label, sortKey, sort, onSort, align = 'left' }) => {
  const active = sort.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={cn(thClass, align === 'right' && 'text-right')}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active && 'text-foreground',
        )}
      >
        {label}
        <Icon className={cn('h-3.5 w-3.5', !active && 'opacity-40')} />
      </button>
    </th>
  );
};

// ─── Page principale ─────────────────────────────────────────────────────────

const Organizations: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAdminAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<ViewMode>('table');
  const [sort, setSort] = useState<SortState>({ key: 'name', dir: 'asc' });

  const mine = useMyOrganizations(role === 'ORGANISATION');
  const all = useOrganizations(role === 'SUPER_ADMIN');
  const { data: organizations, isLoading, isFetching, error, refetch } =
    role === 'SUPER_ADMIN' ? all : mine;
  const canCreateOrganization = role === 'SUPER_ADMIN' || role === 'ORGANISATION';

  const rows = useMemo(
    () => (organizations ?? []).map((org) => ({ org, d: readOrg(org) })),
    [organizations],
  );

  // Une colonne n'est affichée que si au moins une organisation a la donnée.
  const has = useMemo(
    () => ({
      description: rows.some((r) => r.d.description),
      contact: rows.some((r) => r.d.email || r.d.phone),
      location: rows.some((r) => r.d.location),
      tournaments: rows.some((r) => r.d.tournaments !== undefined),
      members: rows.some((r) => r.d.members !== undefined),
      createdAt: rows.some((r) => r.d.createdAt),
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = term
      ? rows.filter(({ org, d }) =>
          [org.name, d.description, d.email, d.phone, d.location].some((value) =>
            value?.toLowerCase().includes(term),
          ),
        )
      : rows;

    const valueOf = ({ org, d }: (typeof rows)[number]): string | number => {
      switch (sort.key) {
        case 'name':
          return org.name.toLowerCase();
        case 'tournaments':
          return d.tournaments ?? -1;
        case 'members':
          return d.members ?? -1;
        case 'createdAt':
          return d.createdAt?.getTime() ?? 0;
      }
    };

    return [...list].sort((a, b) => {
      const va = valueOf(a);
      const vb = valueOf(b);
      const result =
        typeof va === 'string' && typeof vb === 'string' ? va.localeCompare(vb, 'fr') : Number(va) - Number(vb);
      return sort.dir === 'asc' ? result : -result;
    });
  }, [rows, search, sort]);

  const total = rows.length;

  const handleSort = (key: SortKey) =>
    setSort((current) =>
      current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );

  const createDialog = canCreateOrganization && (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <PlusCircle className="mr-2 h-4 w-4" />
          Nouvelle organisation
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Créer une organisation</DialogTitle>
          <DialogDescription>
            Une organisation regroupe vos tournois et vos membres.
          </DialogDescription>
        </DialogHeader>
        <CreateOrgForm onClose={() => setDialogOpen(false)} />
      </DialogContent>
    </Dialog>
  );

  const ready = !isLoading && !error;

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Organisations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLoading
              ? 'Chargement…'
              : `${total} organisation${total > 1 ? 's' : ''} au total. Gérez leurs tournois et leurs membres.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />
            Actualiser
          </Button>
          {createDialog}
        </div>
      </div>

      {/* Barre d'outils : recherche + mode d'affichage */}
      {total > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une organisation"
              className="pl-9"
              aria-label="Rechercher une organisation"
            />
          </div>
          <div
            className="ml-auto inline-flex rounded-lg border bg-muted/40 p-0.5"
            role="group"
            aria-label="Mode d'affichage"
          >
            {([
              { mode: 'table', icon: List, label: 'Tableau' },
              { mode: 'cards', icon: LayoutGrid, label: 'Cartes' },
            ] as const).map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                aria-pressed={view === mode}
                aria-label={label}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  view === mode && 'bg-background font-medium text-foreground shadow-sm',
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chargement */}
      {isLoading && view === 'table' && (
        <Card>
          <CardContent className="space-y-3 p-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="hidden h-4 flex-1 md:block" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      {isLoading && view === 'cards' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-16 w-16 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Erreur */}
      {!isLoading && error && (
        <Card className="border-destructive/50">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-destructive">
              {(error as Error).message || 'Erreur lors du chargement des organisations.'}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Aucune organisation */}
      {ready && total === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-4 p-12">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
              <Building2 className="h-7 w-7 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="font-semibold">Aucune organisation</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {canCreateOrganization
                  ? 'Créez votre première organisation pour commencer.'
                  : "Vous n'êtes rattaché à aucune organisation pour le moment."}
              </p>
            </div>
            {canCreateOrganization && (
              <Button onClick={() => setDialogOpen(true)}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Créer une organisation
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recherche sans résultat */}
      {ready && total > 0 && visible.length === 0 && (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            Aucun résultat pour « {search} ».
          </CardContent>
        </Card>
      )}

      {/* Tableau */}
      {ready && visible.length > 0 && view === 'table' && (
        <div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-base">
              <thead>
                <tr className="border-b-2 border-border">
                  <th scope="col" className={cn(thClass, 'w-14')}>#</th>
                  <SortHeader label="Organisation" sortKey="name" sort={sort} onSort={handleSort} />
                  {has.description && <th scope="col" className={thClass}>Description</th>}
                  {has.contact && <th scope="col" className={thClass}>Contact</th>}
                  {has.location && <th scope="col" className={thClass}>Localisation</th>}
                  {has.tournaments && <SortHeader label="Tournois" sortKey="tournaments" sort={sort} onSort={handleSort} align="right" />}
                  {has.members && <SortHeader label="Membres" sortKey="members" sort={sort} onSort={handleSort} align="right" />}
                  {has.createdAt && <SortHeader label="Créée le" sortKey="createdAt" sort={sort} onSort={handleSort} />}
                  <th scope="col" className={thClass}>Statut</th>
                  <th scope="col" className="w-10 px-4 py-4">
                    <span className="sr-only">Ouvrir</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map(({ org, d }, index) => (
                  <tr
                    key={org.id}
                    onClick={() => navigate(`/admin/organisations/${org.id}`)}
                    className="group cursor-pointer border-b border-border transition-colors odd:bg-muted/50 hover:bg-accent/60"
                  >
                    <td className="px-4 py-4 font-bold tabular-nums">{index + 1}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <OrgLogo name={org.name} logo={d.logo} className="h-10 w-10" />
                        <Link
                          to={`/admin/organisations/${org.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="block max-w-[16rem] truncate rounded font-semibold transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {org.name}
                        </Link>
                      </div>
                    </td>
                    {has.description && (
                      <td className="max-w-xs px-4 py-4 text-muted-foreground">
                        <p className="line-clamp-2" title={d.description}>
                          {d.description || '—'}
                        </p>
                      </td>
                    )}
                    {has.contact && (
                      <td className="px-4 py-4">
                        {d.email || d.phone ? (
                          <div className="space-y-0.5">
                            {d.email && <p className="max-w-[14rem] truncate">{d.email}</p>}
                            {d.phone && <p className="text-sm text-muted-foreground">{d.phone}</p>}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    )}
                    {has.location && (
                      <td className="max-w-[14rem] px-4 py-4 text-muted-foreground">
                        <p className="truncate" title={d.location}>{d.location || '—'}</p>
                      </td>
                    )}
                    {has.tournaments && (
                      <td className="px-4 py-4 text-right tabular-nums">
                        {d.tournaments !== undefined ? formatNumber(d.tournaments) : '—'}
                      </td>
                    )}
                    {has.members && (
                      <td className="px-4 py-4 text-right tabular-nums">
                        {d.members !== undefined ? formatNumber(d.members) : '—'}
                      </td>
                    )}
                    {has.createdAt && (
                      <td className="whitespace-nowrap px-4 py-4 text-muted-foreground">
                        {d.createdAt ? formatDate(d.createdAt) : '—'}
                      </td>
                    )}
                    <td className="px-4 py-4">
                      <StatusBadge suspended={isSuspended(org)} />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-4 text-sm text-muted-foreground">
            {visible.length} organisation{visible.length > 1 ? 's' : ''} affichée{visible.length > 1 ? 's' : ''} sur {total}
          </div>
        </div>
      )}

      {/* Cartes */}
      {ready && visible.length > 0 && view === 'cards' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map(({ org, d }) => {
            const stats = [
              d.tournaments !== undefined && { label: 'Tournois', value: formatNumber(d.tournaments) },
              d.members !== undefined && { label: 'Membres', value: formatNumber(d.members) },
            ].filter(Boolean) as Array<{ label: string; value: string }>;

            return (
              <Link
                key={org.id}
                to={`/admin/organisations/${org.id}`}
                className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full overflow-hidden transition-colors group-hover:border-primary/50">
                  <CardContent className="flex h-full flex-col gap-4 p-5">
                    <div className="flex items-start gap-4">
                      <OrgLogo name={org.name} logo={d.logo} className="h-16 w-16 text-lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold leading-tight">{org.name}</p>
                        <div className="mt-2">
                          <StatusBadge suspended={isSuspended(org)} />
                        </div>
                        {d.createdAt && (
                          <p className="mt-2 text-xs text-muted-foreground">Créée le {formatDate(d.createdAt)}</p>
                        )}
                      </div>
                    </div>

                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {d.description || 'Aucune description.'}
                    </p>

                    {(d.email || d.phone || d.location) && (
                      <ul className="space-y-1.5 text-sm">
                        {d.email && (
                          <li className="flex items-center gap-2">
                            <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <span className="truncate">{d.email}</span>
                          </li>
                        )}
                        {d.phone && (
                          <li className="flex items-center gap-2">
                            <Phone className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <span className="truncate">{d.phone}</span>
                          </li>
                        )}
                        {d.location && (
                          <li className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                            <span className="truncate">{d.location}</span>
                          </li>
                        )}
                      </ul>
                    )}

                    {stats.length > 0 && (
                      <dl className="flex gap-2">
                        {stats.map((stat) => (
                          <div key={stat.label} className="min-w-0 flex-1 rounded-lg bg-muted/50 px-3 py-2">
                            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                            <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{stat.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t pt-3 text-sm text-muted-foreground">
                      <span>Tournois et membres</span>
                      <span className="flex items-center gap-1 font-medium text-foreground transition-transform group-hover:translate-x-0.5">
                        Ouvrir
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Organizations;