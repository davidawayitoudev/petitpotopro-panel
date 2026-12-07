import React, { useMemo, useState } from 'react';
import { Eye, Loader2, MoreHorizontal, Pencil, Plus, Search, Trash2, UserRound, Users, UserRoundCheck } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournament } from '@/contexts/TournamentContext';
import { useOrganizationRoute } from '@/hooks/useOrganizationRoute';
import {
  useAddOrganizationMember,
  useDeactivateOrganizationMember,
  useOrganizationMembers,
  useReactivateOrganizationMember,
  useUpdateOrganizationMember,
} from '@/hooks/useAdminQueries';
import { AddOrganizationMemberInput, OrganizationMember } from '@/data/models/Organization';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { useClientPagination } from '@/hooks/useClientPagination';
import ClientPagination from '@/components/ui/ClientPagination';
import { toast } from 'sonner';
import { StatCard, StatsGrid } from '@/components/admin/StatCard';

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
  || member.account?.email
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

// ─── Page ─────────────────────────────────────────────────────────────────────

const OrganizationMembers: React.FC = () => {
  const { organization, organizationId: orgId, loadingOrganizations } = useOrganizationRoute();
  const { admin } = useAdminAuth();
  const { activeOrganization } = useTournament();
  const canReadOrganization = Boolean(orgId) && organization?.id === orgId;
  const query = useOrganizationMembers(canReadOrganization ? orgId : undefined);
  const membershipRole = organization?.membershipRole ?? activeOrganization?.membershipRole;
  const canManageMembers = membershipRole === 'OWNER' || membershipRole === 'ADMIN';
  const addMember = useAddOrganizationMember();
  const updateMember = useUpdateOrganizationMember();
  const deactivateMember = useDeactivateOrganizationMember();
  const reactivateMember = useReactivateOrganizationMember();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [role, setRole] = useState<AddOrganizationMemberInput['role']>('STAFF');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [selectedMember, setSelectedMember] = useState<OrganizationMember | null>(null);
  const [viewMember, setViewMember] = useState<OrganizationMember | null>(null);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [nextRole, setNextRole] = useState<AddOrganizationMemberInput['role']>('STAFF');
  const [actionError, setActionError] = useState('');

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
  const pagination = useClientPagination(visibleMembers, `${search}|${roleFilter}`);
  const paginatedMembers = pagination.paginatedItems;

  const handleAddMember = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!orgId || !accountEmail) return;

    addMember.mutate(
      { orgId, data: { email: accountEmail.trim(), role } },
      {
        onSuccess: () => {
          setAccountEmail('');
          setRole('STAFF');
          setDialogOpen(false);
          toast.success('Le membre a été ajouté ou réactivé.');
        },
        onError: (error) => toast.error(`Impossible d’ajouter ce membre : ${error.message}`),
      },
    );
  };

  const openRoleDialog = (member: OrganizationMember) => {
    setSelectedMember(member);
    setNextRole(member.role === 'OWNER' ? 'STAFF' : member.role);
    setActionError('');
    setRoleDialogOpen(true);
  };

  const handleUpdateRole = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!orgId || !selectedMember) return;
    setActionError('');
    updateMember.mutate(
      { orgId, memberId: selectedMember.id, data: { role: nextRole } },
      {
        onSuccess: () => {
          setRoleDialogOpen(false);
          setSelectedMember(null);
        },
        onError: (error) => setActionError(error.message),
      },
    );
  };

  const handleDeactivate = () => {
    if (!orgId || !selectedMember) return;
    setActionError('');
    deactivateMember.mutate(
      { orgId, memberId: selectedMember.id },
      {
        onSuccess: () => {
          setDeactivateDialogOpen(false);
          setSelectedMember(null);
        },
        onError: (error) => setActionError(error.message),
      },
    );
  };

  const handleReactivate = (member: OrganizationMember) => {
    if (!orgId) return;
    reactivateMember.mutate(
      { orgId, memberId: member.id },
      {
        onSuccess: () => toast.success(`${getMemberName(member)} a été réactivé.`),
        onError: (error) => toast.error(`Impossible de réactiver ce membre : ${error.message}`),
      },
    );
  };

  if (loadingOrganizations) {
    return <div className="flex min-h-48 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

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
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">
            Membres de {organization?.name ?? activeOrganization?.name ?? 'l’organisation'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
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

      <StatsGrid>
        <StatCard label="Total des adhésions" value={members.length} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Membres actifs" value={members.filter((member) => member.isActive).length} icon={<UserRoundCheck className="h-5 w-5" />} accentClassName="bg-emerald-50 text-emerald-600" />
        <StatCard label="Désactivés" value={members.filter((member) => !member.isActive).length} icon={<UserRound className="h-5 w-5" />} accentClassName="bg-muted text-muted-foreground" />
        <StatCard label="Administrateurs" value={(roleCounts.OWNER ?? 0) + (roleCounts.ADMIN ?? 0)} icon={<UserRound className="h-5 w-5" />} accentClassName="bg-amber-50 text-amber-600" />
      </StatsGrid>

      {/* Barre d'outils */}
      {members.length > 0 && (
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              {filterChips.map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setRoleFilter(chip.value);
                    pagination.resetPage();
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                    roleFilter === chip.value
                      ? 'bg-primary text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {chip.label} ({chip.count})
                </button>
              ))}
            </div>
            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  pagination.resetPage();
                }}
                placeholder="Rechercher par nom ou e-mail"
                className="pl-9"
                aria-label="Rechercher un membre"
              />
            </div>
          </div>
        </div>
      )}

      {/* Chargement */}
      {query.isLoading && (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">Chargement des membres…</CardContent></Card>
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

      {!query.isLoading && !query.isError && visibleMembers.length > 0 && (
        <>
        <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full min-w-[900px]">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Membre</th>
                <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Contact</th>
                <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Rôle</th>
                <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Date d’ajout</th>
                <th className="px-4 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedMembers.map((member) => {
                const name = getMemberName(member);
                const isCurrentUser = member.account?.id === admin?.id;
                const canManageThisMember = canManageMembers && member.role !== 'OWNER';
                return (
                  <tr key={member.id} className={`transition-colors hover:bg-gray-50/50 ${member.isActive ? '' : 'bg-muted/40 text-muted-foreground'}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <MemberAvatar member={member} name={name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {name}
                            {isCurrentUser && <Badge variant="outline" className="ml-2 align-middle text-xs">Vous</Badge>}
                            {!member.isActive && <Badge variant="secondary" className="ml-2 align-middle text-xs">Désactivé</Badge>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p>{member.account?.email ?? '—'}</p>
                      <p className="text-xs text-muted-foreground">{member.account?.phone ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-center"><RoleBadge role={member.role} /></td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {member.createdAt ? new Date(member.createdAt).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Actions pour ${name}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setViewMember(member)}>
                            <Eye className="mr-2 h-4 w-4" />
                            Voir les détails
                          </DropdownMenuItem>
                          {canManageThisMember && !member.isActive && (
                            <DropdownMenuItem
                              disabled={reactivateMember.isPending}
                              onSelect={() => handleReactivate(member)}
                            >
                              <UserRoundCheck className="mr-2 h-4 w-4" />
                              Réactiver
                            </DropdownMenuItem>
                          )}
                          {canManageThisMember && member.isActive && (
                            <>
                              <DropdownMenuItem onSelect={() => openRoleDialog(member)}>
                                <Pencil className="mr-2 h-4 w-4" />
                                Modifier le rôle
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onSelect={() => {
                                  setSelectedMember(member);
                                  setActionError('');
                                  setDeactivateDialogOpen(true);
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Désactiver le membre
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {pagination.totalPages > 1 && (
          <ClientPagination
            page={pagination.page}
            total={pagination.total}
            totalPages={pagination.totalPages}
            firstItem={pagination.firstItem}
            lastItem={pagination.lastItem}
            itemLabel="membres"
            onPageChange={pagination.setPage}
          />
        )}
        </>
      )}

      <Dialog open={Boolean(viewMember)} onOpenChange={(open) => !open && setViewMember(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Détails du membre</DialogTitle>
            <DialogDescription>Informations du compte dans cette organisation.</DialogDescription>
          </DialogHeader>
          {viewMember && (
            <div className="flex items-start gap-4 py-2">
              <MemberAvatar member={viewMember} name={getMemberName(viewMember)} />
              <div className="min-w-0 space-y-2 text-sm">
                <p className="font-semibold">{getMemberName(viewMember)}</p>
                <p className="break-all text-muted-foreground">{viewMember.account?.email ?? 'E-mail non renseigné'}</p>
                <p className="text-muted-foreground">{viewMember.account?.phone ?? 'Téléphone non renseigné'}</p>
                <RoleBadge role={viewMember.role} />
                <p className="text-xs text-muted-foreground">
                  Membre depuis {viewMember.createdAt ? new Date(viewMember.createdAt).toLocaleDateString('fr-FR') : 'date inconnue'}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewMember(null)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifier le rôle</DialogTitle>
            <DialogDescription>
              Choisissez le rôle de {selectedMember ? getMemberName(selectedMember) : 'ce membre'} dans l’organisation.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleUpdateRole}>
            <div className="space-y-2">
              <Label htmlFor="organization-member-edit-role">Rôle</Label>
              <Select value={nextRole} onValueChange={(value) => setNextRole(value as AddOrganizationMemberInput['role'])}>
                <SelectTrigger id="organization-member-edit-role"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="STAFF">Membre</SelectItem>
                  <SelectItem value="MANAGER">Gestionnaire</SelectItem>
                  <SelectItem value="ADMIN">Administrateur</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRoleDialogOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={updateMember.isPending}>
                {updateMember.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Désactiver ce membre ?</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedMember
                ? `${getMemberName(selectedMember)} perdra son accès à cette organisation.`
                : 'Ce membre perdra son accès à cette organisation.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deactivateMember.isPending}>Annuler</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeactivate}
              disabled={deactivateMember.isPending}
            >
              {deactivateMember.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Désactiver
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
              <Label htmlFor="organization-member-email">E-mail du compte</Label>
              <Input
                id="organization-member-email"
                type="email"
                value={accountEmail}
                onChange={(event) => setAccountEmail(event.target.value)}
                placeholder="nom@exemple.com"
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
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={!accountEmail || addMember.isPending}>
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