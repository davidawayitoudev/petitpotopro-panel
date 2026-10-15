import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { LayoutGrid, List, Loader2, Plus, Search, UserRound, Users } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournament } from '@/contexts/TournamentContext';
import {
  useAddOrganizationMember,
  useOrganizationMembers,
} from '@/hooks/useAdminQueries';
import { AddOrganizationMemberInput, OrganizationMember } from '@/data/models/Organization';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

// ─── Rôles ────────────────────────────────────────────────────────────────────

const roleLabels: Record<string, string> = {
  OWNER: 'Propriétaire',
  ADMIN: 'Administrateur',
  MANAGER: 'Gestionnaire',
  STAFF: 'Membre',
};

const roleOrder = ['OWNER', 'ADMIN', 'MANAGER', 'STAFF'];

const roleStyles: Record<string, string> = {
  OWNER: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  ADMIN: 'bg-primary/15 text-primary',
  MANAGER: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  STAFF: 'bg-secondary text-secondary-foreground',
};

const RoleBadge: React.FC<{ role: string }> = ({ role }) => (
  <span
    className={cn(
      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
      roleStyles[role] ?? roleStyles.STAFF,
    )}
  >
    {roleLabels[role] ?? role}
  </span>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getMemberName = (member: OrganizationMember): string =>
  [member.account?.firstname, member.account?.lastname].filter(Boolean).join(' ').trim()
  || member.account?.nom
  || member.account?.email
  || member.account?.id
  || 'Membre';

const getInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '?';

const MemberAvatar: React.FC<{ member: OrganizationMember; name: string }> = ({ member, name }) =>
  member.account?.avatar ? (
    <img src={member.account.avatar} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
  ) : (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
      aria-hidden="true"
    >
      {name === 'Membre' ? <UserRound className="h-5 w-5" /> : getInitials(name)}
    </div>
  );

type ViewMode = 'grid' | 'list';

// ─── Page ─────────────────────────────────────────────────────────────────────

const OrganizationMembers: React.FC = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const { admin } = useAdminAuth();
  const { activeOrganization, organizations } = useTournament();
  const organization = organizations.find((item) => item.id === orgId);
  const canReadOrganization = activeOrganization?.id === orgId || organization?.id === orgId;
  const query = useOrganizationMembers(canReadOrganization ? orgId : undefined);
  const membershipRole = organization?.membershipRole ?? activeOrganization?.membershipRole;
  const canManageMembers = membershipRole === 'OWNER' || membershipRole === 'ADMIN';
  const addMember = useAddOrganizationMember();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [role, setRole] = useState<AddOrganizationMemberInput['role']>('STAFF');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [view, setView] = useState<ViewMode>('grid');

  const members = query.data ?? [];

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    members.forEach((member) => {
      counts[member.role] = (counts[member.role] ?? 0) + 1;
    });
    return counts;
  }, [members]);

  const visibleMembers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return members
      .filter((member) => roleFilter === 'ALL' || member.role === roleFilter)
      .filter((member) => {
        if (!term) return true;
        return (
          getMemberName(member).toLowerCase().includes(term)
          || member.account?.email?.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role));
  }, [members, roleFilter, search]);

  const handleAddMember = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!orgId || !accountId) return;

    addMember.mutate(
      { orgId, data: { accountId, role } },
      {
        onSuccess: () => {
          setAccountId('');
          setRole('STAFF');
          setDialogOpen(false);
        },
      },
    );
  };

  if (!orgId || !canReadOrganization) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Organisation inaccessible</AlertTitle>
        <AlertDescription>Cette organisation n’est pas disponible dans votre contexte.</AlertDescription>
      </Alert>
    );
  }

  const filterChips = [
    { value: 'ALL', label: 'Tous', count: members.length },
    ...roleOrder
      .filter((value) => roleCounts[value])
      .map((value) => ({ value, label: roleLabels[value], count: roleCounts[value] })),
  ];

  return (
    <section className="space-y-6">
      {/* En-tête */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Users className="h-6 w-6 text-primary" />
            Membres de {organization?.name ?? activeOrganization?.name ?? 'l’organisation'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {query.isLoading
              ? 'Chargement des membres…'
              : `${members.length} membre${members.length === 1 ? '' : 's'}`}
          </p>
        </div>
        {canManageMembers && (
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un membre
          </Button>
        )}
      </header>

      {/* Barre d'outils */}
      {members.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-56 max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher par nom ou e-mail"
                className="pl-9"
                aria-label="Rechercher un membre"
              />
            </div>
            <div
              className="ml-auto inline-flex rounded-lg border bg-muted/40 p-0.5"
              role="group"
              aria-label="Mode d’affichage"
            >
              {([
                { mode: 'grid', icon: LayoutGrid, label: 'Grille' },
                { mode: 'list', icon: List, label: 'Liste' },
              ] as const).map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  aria-pressed={view === mode}
                  aria-label={label}
                  className={cn(
                    'rounded-md p-1.5 text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    view === mode && 'bg-background text-foreground shadow-sm',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par rôle">
            {filterChips.map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setRoleFilter(chip.value)}
                aria-pressed={roleFilter === chip.value}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  roleFilter === chip.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent/50',
                )}
              >
                {chip.label}
                <span className={cn('text-xs', roleFilter === chip.value ? 'opacity-80' : 'opacity-60')}>
                  {chip.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chargement */}
      {query.isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <Card key={item}>
              <CardContent className="flex items-center gap-3 p-4">
                <Skeleton className="h-11 w-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Erreur */}
      {query.isError && (
        <Alert variant="destructive">
          <AlertTitle>Impossible de charger les membres</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{query.error.message}</span>
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Réessayer
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Vide */}
      {!query.isLoading && !query.isError && members.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
              <Users className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-semibold">Aucun membre</p>
            <p className="text-sm text-muted-foreground">
              Cette organisation n’a pas encore de membres.
            </p>
            {canManageMembers && (
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Ajouter un membre
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {!query.isLoading && !query.isError && members.length > 0 && visibleMembers.length === 0 && (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            Aucun membre ne correspond à votre recherche.
          </CardContent>
        </Card>
      )}

      {/* Grille */}
      {!query.isLoading && !query.isError && visibleMembers.length > 0 && view === 'grid' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleMembers.map((member) => {
            const name = getMemberName(member);
            const isCurrentUser = member.account?.id === admin?.id;
            return (
              <Card key={member.id}>
                <CardContent className="flex flex-col items-center gap-3 p-5 text-center">
                  <MemberAvatar member={member} name={name} />
                  <div className="w-full min-w-0">
                    <p className="truncate font-semibold">
                      {name}
                      {isCurrentUser && <Badge variant="outline" className="ml-2 align-middle text-xs">Vous</Badge>}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {member.account?.email ?? '—'}
                    </p>
                  </div>
                  <RoleBadge role={member.role} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Liste */}
      {!query.isLoading && !query.isError && visibleMembers.length > 0 && view === 'list' && (
        <Card>
          <ul className="divide-y">
            {visibleMembers.map((member) => {
              const name = getMemberName(member);
              const isCurrentUser = member.account?.id === admin?.id;
              return (
                <li key={member.id} className="flex items-center gap-3 px-4 py-3">
                  <MemberAvatar member={member} name={name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {name}
                      {isCurrentUser && <span className="ml-2 text-xs font-normal text-muted-foreground">(vous)</span>}
                    </p>
                    {member.account?.email && (
                      <p className="truncate text-sm text-muted-foreground">{member.account.email}</p>
                    )}
                  </div>
                  <RoleBadge role={member.role} />
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Dialogue d'ajout */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter un membre</DialogTitle>
            <DialogDescription>
              Saisissez l’identifiant du compte et choisissez son rôle dans l’organisation.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleAddMember}>
            <div className="space-y-2">
              <Label htmlFor="organization-member-account">Identifiant du compte</Label>
              <Input
                id="organization-member-account"
                value={accountId}
                onChange={(event) => setAccountId(event.target.value)}
                placeholder="UUID du compte"
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="organization-member-role">Rôle</Label>
              <Select value={role} onValueChange={(value) => setRole(value as AddOrganizationMemberInput['role'])}>
                <SelectTrigger id="organization-member-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STAFF">Membre</SelectItem>
                  <SelectItem value="MANAGER">Gestionnaire</SelectItem>
                  <SelectItem value="ADMIN">Administrateur</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {addMember.isError && (
              <Alert variant="destructive">
                <AlertTitle>Échec de l’ajout</AlertTitle>
                <AlertDescription>{addMember.error.message}</AlertDescription>
              </Alert>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={!accountId || addMember.isPending}>
                {addMember.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Ajouter
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default OrganizationMembers;