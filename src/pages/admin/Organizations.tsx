// pages/admin/Organizations.tsx
// Liste des organisations accessibles par le compte connecté
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Ban,
  Building2,
  Check,
  ChevronsUpDown,
  MoreVertical,
  PlusCircle,
  RefreshCw,
  Search,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  useMyOrganizations,
  useOrganizations,
  useCreateOrganization,
  useAssignOrganizationOwner,
  useUsers,
} from '@/hooks/useAdminQueries';
import {
  AssignOrganizationOwnerInput,
  AssignOrganizationOwnerResponse,
  CreateOrganizationDTO,
  Organization,
} from '@/data/models/Organization';
import { UserDisplay } from '@/data/models/User';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { cn } from '@/lib/utils';
import { getOrganizationPath } from '@/lib/organizationRoutes';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useClientPagination } from '@/hooks/useClientPagination';
import ClientPagination from '@/components/ui/ClientPagination';
import { useTournament } from '@/contexts/TournamentContext';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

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
  initialOrganization?: Organization;
}

const CreateOrgForm: React.FC<CreateOrgFormProps> = ({
  onClose,
  initialOrganization,
}) => {
  const [step, setStep] = useState<'organization' | 'owner' | 'complete'>(
    initialOrganization ? 'owner' : 'organization',
  );
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugCustomized, setSlugCustomized] = useState(false);
  const [description, setDescription] = useState('');
  const [logo, setLogo] = useState<File | null>(null);
  const [createdOrganization, setCreatedOrganization] = useState<Organization | null>(
    initialOrganization ?? null,
  );
  const [ownerMethod, setOwnerMethod] = useState<'email' | 'newAccount'>('email');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerSearch, setOwnerSearch] = useState('');
  const [ownerPickerOpen, setOwnerPickerOpen] = useState(false);
  const [ownerFirstname, setOwnerFirstname] = useState('');
  const [ownerLastname, setOwnerLastname] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerResponse, setOwnerResponse] = useState<AssignOrganizationOwnerResponse | null>(null);
  const createOrg = useCreateOrganization();
  const assignOwner = useAssignOrganizationOwner();
  const usersQuery = useUsers(step === 'owner');
  const ownerCandidates = (usersQuery.data ?? []).filter(
    (user): user is UserDisplay & { email: string } =>
      Boolean(user.email) &&
      user.isActivated &&
      !user.isBlocked &&
      user.role?.toUpperCase() === 'USER',
  );
  const matchingOwners = ownerCandidates.filter((user) =>
    user.email.toLowerCase().includes(ownerSearch.trim().toLowerCase()),
  );

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) return;

    const dto: CreateOrganizationDTO = {
      name: name.trim(),
      slug: slug.trim(),
    };
    if (description.trim()) dto.description = description.trim();
    if (logo) dto.logo = logo;

    try {
      const organization = await createOrg.mutateAsync(dto);
      if (!organization.id) {
        throw new Error('L’organisation a été créée, mais son identifiant est absent de la réponse.');
      }
      setCreatedOrganization(organization);
      setStep('owner');
      toast.success('Organisation créée. Vous pouvez maintenant désigner son propriétaire.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur lors de la création');
    }
  };

  const handleAssignOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdOrganization) return;

    let data: AssignOrganizationOwnerInput;
    if (ownerMethod === 'email') {
      data = { email: ownerEmail.trim() };
    } else {
      data = {
        newAccount: {
          firstname: ownerFirstname.trim(),
          lastname: ownerLastname.trim(),
          email: ownerEmail.trim(),
          ...(ownerPhone.trim() ? { phone: ownerPhone.trim() } : {}),
          ...(ownerPassword ? { password: ownerPassword } : {}),
        },
      };
    }

    try {
      const result = await assignOwner.mutateAsync({
        organizationId: createdOrganization.id,
        data,
      });
      setOwnerResponse(result);
      setStep('complete');
      toast.success('Propriétaire associé à l’organisation.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur lors de l’association du propriétaire');
    }
  };

  if (step === 'complete') {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Le compte propriétaire a bien été associé à « {createdOrganization?.name} ».
        </p>
        {ownerResponse?.credentials?.password && (
          <div className="space-y-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-sm font-medium text-amber-900">
              Mot de passe initial — à transmettre au propriétaire, il ne sera affiché qu’une seule fois.
            </p>
            <Input value={ownerResponse.credentials.password} readOnly onFocus={(event) => event.target.select()} />
          </div>
        )}
        <DialogFooter>
          <Button type="button" onClick={onClose}>Terminer</Button>
        </DialogFooter>
      </div>
    );
  }

  if (step === 'owner') {
    const ownerIdentityRequired = ownerMethod === 'email'
      ? !ownerEmail.trim()
      : !ownerFirstname.trim() || !ownerLastname.trim() || !ownerEmail.trim();

    return (
      <form onSubmit={handleAssignOwner} className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Organisation « {createdOrganization?.name} » créée. Vous pouvez associer le propriétaire maintenant ou plus tard depuis les actions.
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="owner-method">Type de compte</Label>
          <Select
            value={ownerMethod}
            onValueChange={(value) => {
              if (value === 'email' || value === 'newAccount') setOwnerMethod(value);
            }}
          >
            <SelectTrigger id="owner-method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="email">Compte existant — e-mail</SelectItem>
              <SelectItem value="newAccount">Créer un compte</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {ownerMethod === 'newAccount' && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="owner-firstname">Prénom *</Label>
              <Input
                id="owner-firstname"
                value={ownerFirstname}
                onChange={(event) => setOwnerFirstname(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner-lastname">Nom *</Label>
              <Input
                id="owner-lastname"
                value={ownerLastname}
                onChange={(event) => setOwnerLastname(event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner-phone">Téléphone</Label>
              <Input
                id="owner-phone"
                type="tel"
                value={ownerPhone}
                onChange={(event) => setOwnerPhone(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner-password">Mot de passe initial (facultatif, 8 caractères minimum)</Label>
              <Input
                id="owner-password"
                type="password"
                minLength={8}
                value={ownerPassword}
                onChange={(event) => setOwnerPassword(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="owner-email">E-mail du compte propriétaire *</Label>
              <Input
                id="owner-email"
                type="email"
                placeholder="proprietaire@exemple.com"
                value={ownerEmail}
                onChange={(event) => setOwnerEmail(event.target.value)}
                required
              />
            </div>
          </>
        )}
        {ownerMethod === 'email' && (
          <div className="space-y-1.5">
            <Label htmlFor="owner-email">E-mail du compte propriétaire *</Label>
            <Popover
              open={ownerPickerOpen}
              onOpenChange={(open) => {
                setOwnerPickerOpen(open);
                if (open) setOwnerSearch('');
              }}
            >
              <PopoverTrigger asChild>
                <Button
                  id="owner-email"
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={ownerPickerOpen}
                  className="w-full justify-between font-normal"
                >
                  <span className={cn(!ownerEmail && 'text-muted-foreground')}>
                    {ownerEmail || 'Rechercher un compte par e-mail'}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    value={ownerSearch}
                    onValueChange={setOwnerSearch}
                    placeholder="Saisir au moins une lettre..."
                  />
                  <CommandList>
                    {!ownerSearch.trim() ? (
                      <CommandEmpty>Saisissez au moins une lettre pour rechercher un compte.</CommandEmpty>
                    ) : usersQuery.isLoading ? (
                      <div className="py-6 text-center text-sm text-muted-foreground">Chargement des comptes...</div>
                    ) : usersQuery.error ? (
                      <div className="px-4 py-6 text-center text-sm text-destructive">
                        Impossible de charger les comptes : {usersQuery.error.message}
                      </div>
                    ) : matchingOwners.length === 0 ? (
                      <CommandEmpty>Aucun compte actif trouvé pour cet e-mail.</CommandEmpty>
                    ) : (
                      <CommandGroup>
                        {matchingOwners.map((user) => (
                          <CommandItem
                            key={user.id}
                            value={user.email}
                            onSelect={() => {
                              setOwnerEmail(user.email);
                              setOwnerSearch('');
                              setOwnerPickerOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                'mr-2 h-4 w-4',
                                ownerEmail === user.email ? 'opacity-100' : 'opacity-0',
                              )}
                            />
                            <span>{user.email}</span>
                            <span className="ml-auto text-xs text-muted-foreground">
                              {[user.firstname, user.lastname].filter(Boolean).join(' ')}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {usersQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Chargement des comptes disponibles...</p>
            )}
            {usersQuery.error && (
              <p className="text-xs text-destructive">
                Impossible de charger les comptes : {usersQuery.error.message}
              </p>
            )}
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Plus tard
          </Button>
          <Button type="submit" disabled={assignOwner.isPending || ownerIdentityRequired}>
            {assignOwner.isPending ? 'Association...' : 'Associer le propriétaire'}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <form onSubmit={handleCreateOrganization} className="space-y-4">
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
        <Label htmlFor="org-logo">Logo</Label>
        <Input
          id="org-logo"
          type="file"
          accept="image/*"
          onChange={(e) => setLogo(e.target.files?.[0] ?? null)}
        />
        {logo && <p className="text-xs text-muted-foreground">{logo.name}</p>}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={createOrg.isPending}>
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

type SortKey = 'name' | 'tournaments' | 'members' | 'createdAt';
interface SortState {
  key: SortKey;
  dir: 'asc' | 'desc';
}

const thClass = 'whitespace-nowrap px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500';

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
  const { admin, role } = useAdminAuth();
  const { activeOrganization } = useTournament();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [ownerDialogOrganization, setOwnerDialogOrganization] = useState<Organization | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortState>({ key: 'name', dir: 'asc' });

  const mine = useMyOrganizations(role === 'ORGANISATION', activeOrganization?.id);
  const all = useOrganizations(role === 'SUPER_ADMIN');
  const { data: organizations, isLoading, isFetching, error, refetch } =
    role === 'SUPER_ADMIN' ? all : mine;
  const canCreateOrganization = role === 'SUPER_ADMIN';

  const rows = useMemo(
    () => (organizations ?? []).map((org) => ({ org, d: readOrg(org) })),
    [organizations],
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
  const pagination = useClientPagination(visible, `${search}|${sort.key}|${sort.dir}`);
  const paginatedOrganizations = pagination.paginatedItems;
  const profileOrganization = role === 'ORGANISATION'
    ? rows.find(({ org }) => org.id === (admin?.organizationId ?? activeOrganization?.id))?.org
      ?? ((admin?.organizationId ?? activeOrganization?.id) ? undefined : rows.length === 1 ? rows[0]?.org : undefined)
    : rows.find(({ org }) => org.id === activeOrganization?.id)?.org ?? rows[0]?.org;
  const profileDetails = profileOrganization ? readOrg(profileOrganization) : undefined;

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
            Une organisation regroupe vos tournois et vos membres. Vous pourrez associer un propriétaire maintenant ou plus tard depuis ses actions.
          </DialogDescription>
        </DialogHeader>
        <CreateOrgForm onClose={() => setDialogOpen(false)} />
      </DialogContent>
    </Dialog>
  );

  const ownerDialog = ownerDialogOrganization && (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) setOwnerDialogOrganization(null);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Associer un propriétaire</DialogTitle>
          <DialogDescription>
            Choisissez un compte actif ou créez le compte propriétaire de « {ownerDialogOrganization.name} ».
          </DialogDescription>
        </DialogHeader>
        <CreateOrgForm
          key={ownerDialogOrganization.id}
          initialOrganization={ownerDialogOrganization}
          onClose={() => setOwnerDialogOrganization(null)}
        />
      </DialogContent>
    </Dialog>
  );

  const ready = !isLoading && !error;

  if (role === 'ORGANISATION') {
    if (isLoading) {
      return (
        <div className="space-y-5">
          <Skeleton className="h-56 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-24 w-full rounded-xl" />)}
          </div>
        </div>
      );
    }

    if (error || !profileOrganization || !profileDetails) {
      return (
        <Card className="border-destructive/50">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-destructive">
              {error
                ? error instanceof Error ? error.message : 'Impossible de charger votre organisation.'
                : "Aucune organisation n'est associée à votre compte."}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Réessayer
            </Button>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-6 p-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">Mon organisation</h1>
            <p className="mt-1 text-sm text-gray-500">Informations et espace de gestion</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />
            Actualiser
          </Button>
        </header>

        <Card className="overflow-hidden border-gray-100 shadow-sm">
          <CardContent className="p-0">
            <div className="h-2 bg-primary" />
            <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
              <OrgLogo
                name={profileOrganization.name}
                logo={profileDetails.logo}
                className="h-32 w-32 rounded-2xl text-3xl sm:h-40 sm:w-40"
              />
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-bold text-[#1E293B] sm:text-3xl">{profileOrganization.name}</h2>
                  <StatusBadge suspended={isSuspended(profileOrganization)} />
                </div>
                <p className="max-w-3xl whitespace-pre-wrap text-base leading-relaxed text-gray-600">
                  {profileDetails.description || 'Aucune description renseignée.'}
                </p>
                <dl className="grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    { label: 'E-mail', value: profileDetails.email ?? profileOrganization.email },
                    { label: 'Téléphone', value: profileDetails.phone ?? profileOrganization.phone },
                    { label: 'Adresse', value: profileDetails.location ?? profileOrganization.address },
                    { label: 'Site web', value: profileOrganization.website },
                    { label: 'Créée le', value: profileDetails.createdAt ? formatDate(profileDetails.createdAt) : undefined },
                  ].map(({ label, value }) => (
                    <div key={label} className="min-w-0 rounded-lg bg-gray-50 px-4 py-3">
                      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
                      <dd className="mt-1 break-words text-sm font-medium text-[#1E293B]">{value || 'Non renseigné'}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Organisations</h1>
          <p className="mt-1 text-sm text-gray-500">
            {isLoading
              ? 'Chargement…'
              : `${total} organisation${total > 1 ? 's' : ''} au total`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />
            Actualiser
          </Button>
          {createDialog}
          {ownerDialog}
        </div>
      </header>

      {/* Statistiques */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total des organisations', value: total, icon: Building2 },
          { label: 'Organisations actives', value: rows.filter(({ org }) => !isSuspended(org)).length, icon: Shield },
          { label: 'Organisations suspendues', value: rows.filter(({ org }) => isSuspended(org)).length, icon: Ban },
          { label: 'Tournois organisés', value: rows.reduce((count, { d }) => count + (d.tournaments ?? 0), 0), icon: Trophy },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="border-gray-100 shadow-sm">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-[#1E293B]">{formatNumber(value)}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Barre d'outils */}
      {total > 0 && (
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  pagination.resetPage();
                }}
                placeholder="Rechercher une organisation"
                className="pl-9"
                aria-label="Rechercher une organisation"
              />
            </div>
            <p className="text-sm text-gray-500">
              {visible.length} résultat{visible.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      )}

      {/* Chargement */}
      {isLoading && (
        <Card>
          <CardContent className="space-y-3 p-6">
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
      {ready && visible.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full min-w-[900px]">
              <thead className="bg-gray-50/50">
                <tr>
                  <SortHeader label="Organisation" sortKey="name" sort={sort} onSort={handleSort} />
                  <th className={thClass}>Contact</th>
                  <SortHeader label="Tournois" sortKey="tournaments" sort={sort} onSort={handleSort} align="right" />
                  <SortHeader label="Membres" sortKey="members" sort={sort} onSort={handleSort} align="right" />
                  <SortHeader label="Créée le" sortKey="createdAt" sort={sort} onSort={handleSort} />
                  <th className={thClass}>Statut</th>
                  <th className={cn(thClass, 'text-right')}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedOrganizations.map(({ org, d }) => (
                  <tr key={org.id} className="transition-colors hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <OrgLogo name={org.name} logo={d.logo} className="h-10 w-10" />
                        <div className="min-w-0">
                          <p className="max-w-[20rem] truncate font-medium">{org.name}</p>
                          <p className="max-w-[24rem] truncate text-xs text-muted-foreground">
                            {d.description || 'Aucune description'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p className="max-w-[16rem] truncate">{d.email ?? '—'}</p>
                      <p className="text-xs text-muted-foreground">{d.phone ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-sm tabular-nums">
                      {d.tournaments === undefined ? '—' : formatNumber(d.tournaments)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm tabular-nums">
                      {d.members === undefined ? '—' : formatNumber(d.members)}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {d.createdAt ? formatDate(d.createdAt) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge suspended={isSuspended(org)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Actions pour ${org.name}`}>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canCreateOrganization && !org.hasActiveOwner && (
                            <DropdownMenuItem onSelect={() => setOwnerDialogOrganization(org)}>
                              <Users className="mr-2 h-4 w-4" />
                              Associer un propriétaire
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onSelect={() => navigate(getOrganizationPath(org))}>
                            <Building2 className="mr-2 h-4 w-4" />
                            Ouvrir l’espace
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => navigate(getOrganizationPath(org, 'tournois'))}>
                            <Trophy className="mr-2 h-4 w-4" />
                            Voir les tournois
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => navigate(getOrganizationPath(org, 'membres'))}>
                            <Users className="mr-2 h-4 w-4" />
                            Voir les membres
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ClientPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            firstItem={pagination.firstItem}
            lastItem={pagination.lastItem}
            itemLabel="organisations"
            onPageChange={pagination.setPage}
          />
        </>
      )}
    </div>
  );
};

export default Organizations;