import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Award,
  CalendarDays,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournament } from '@/contexts/TournamentContext';
import { useOrganizationRoute } from '@/hooks/useOrganizationRoute';
import { getTournamentPath } from '@/lib/tournamentRoutes';
import { useOrganizationTournois } from '@/hooks/useAdminQueries';
import organizationService from '@/api/services/organizationService';
import { CreateOrganizationTournoiDTO, Tournoi, UpdateTournoiDTO } from '@/data/models/Tournoi';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ─── Statuts ──────────────────────────────────────────────────────────────────

type StatusKey = 'ACTIVE' | 'SUSPENDED' | 'FINISHED' | 'UPCOMING' | 'OTHER';

const statusKey = (status?: string): StatusKey => {
  switch ((status ?? '').toUpperCase()) {
    case 'ACTIVE':
    case 'ONGOING':
      return 'ACTIVE';
    case 'SUSPENDED':
      return 'SUSPENDED';
    case 'FINISHED':
    case 'COMPLETED':
      return 'FINISHED';
    case 'UPCOMING':
      return 'UPCOMING';
    default:
      return 'OTHER';
  }
};

const statusMeta: Record<StatusKey, { label: string; dot: string }> = {
  ACTIVE: { label: 'Actif', dot: 'bg-emerald-500' },
  SUSPENDED: { label: 'Suspendu', dot: 'bg-red-500' },
  FINISHED: { label: 'Terminé', dot: 'bg-slate-400' },
  UPCOMING: { label: 'À venir', dot: 'bg-amber-500' },
  OTHER: { label: 'Non défini', dot: 'bg-slate-300' },
};

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const meta = statusMeta[statusKey(status)];
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
      {meta.label}
    </Badge>
  );
};

const TournamentLogo: React.FC<{
  name: string;
  logo?: string | null;
  className: string;
  iconClassName: string;
}> = ({ name, logo, className, iconClassName }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logo]);

  return (
    <div className={cn('flex shrink-0 items-center justify-center overflow-hidden bg-primary/10', className)}>
      {logo && !failed ? (
        <img
          src={logo}
          alt={`Logo de ${name}`}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Award className={cn(iconClassName, 'text-primary')} />
      )}
    </div>
  );
};

const formatDate = (value?: string | Date | null): string =>
  value ? format(new Date(value), 'd MMM yyyy', { locale: fr }) : '—';

type ViewMode = 'grid' | 'list';

// ─── Page ─────────────────────────────────────────────────────────────────────

const OrganizationTournaments: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { role } = useAdminAuth();
  const { organization, organizationId: orgId, loadingOrganizations } = useOrganizationRoute();
  const {
    activeOrganization,
    organizations,
    activeTournoi,
    selectOrganization,
    selectTournoi,
    refreshTournois,
  } = useTournament();
  const canReadOrganization = Boolean(orgId) && (
    role === 'SUPER_ADMIN'
    || activeOrganization?.id === orgId
    || organization?.id === orgId
  );
  const canManage = role === 'SUPER_ADMIN'
    || organization?.membershipRole === 'OWNER'
    || organization?.membershipRole === 'ADMIN'
    || activeOrganization?.membershipRole === 'OWNER'
    || activeOrganization?.membershipRole === 'ADMIN';
  const { data: tournois = [], isLoading, isError, error, refetch } = useOrganizationTournois(
    canReadOrganization ? orgId : undefined,
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournoi | null>(null);
  const [name, setName] = useState('');
  const [editionName, setEditionName] = useState('');
  const [edition, setEdition] = useState('');
  const [slug, setSlug] = useState('');
  const [logo, setLogo] = useState<File | null>(null);
  const [ticketsEnabled, setTicketsEnabled] = useState(false);
  const [bettingEnabled, setBettingEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [workingTournamentId, setWorkingTournamentId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'ALL' | StatusKey>('ALL');
  const [view, setView] = useState<ViewMode>('grid');

  const counts = useMemo(() => {
    const result: Partial<Record<StatusKey, number>> = {};
    tournois.forEach((tournament) => {
      const key = statusKey(tournament.status);
      result[key] = (result[key] ?? 0) + 1;
    });
    return result;
  }, [tournois]);

  const visibleTournois = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tournois
      .filter((tournament) => filter === 'ALL' || statusKey(tournament.status) === filter)
      .filter((tournament) =>
        !term
        || tournament.name.toLowerCase().includes(term)
        || tournament.editionName?.toLowerCase().includes(term),
      );
  }, [tournois, filter, search]);

  const reloadTournois = async () => {
    await queryClient.invalidateQueries({ queryKey: ['organizationTournois', orgId] });
    if (activeOrganization?.id === orgId) await refreshTournois();
  };

  const openCreateDialog = () => {
    setEditingTournament(null);
    setName('');
    setEditionName('');
    setEdition('');
    setSlug('');
    setLogo(null);
    setTicketsEnabled(false);
    setBettingEnabled(false);
    setDialogOpen(true);
  };

  const openEditDialog = (tournament: Tournoi) => {
    setEditingTournament(tournament);
    setName(tournament.name);
    setEditionName(tournament.editionName ?? '');
    setEdition(tournament.edition ? String(tournament.edition) : '');
    setSlug('');
    setLogo(null);
    setDialogOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!orgId || !name.trim()) return;
    setSaving(true);
    try {
      if (editingTournament) {
        const update: UpdateTournoiDTO = {
          id: editingTournament.id,
          name: name.trim(),
          editionName: editionName.trim() || undefined,
          edition: edition ? Number(edition) : undefined,
        };
        await organizationService.updateTournoi(orgId, editingTournament.id, update);
        toast.success('Tournoi modifié');
      } else {
        const create: CreateOrganizationTournoiDTO = {
          name: name.trim(),
          editionName: editionName.trim() || undefined,
          edition: edition ? Number(edition) : undefined,
          slug: slug.trim() || undefined,
          logo: logo ?? undefined,
          ticketsEnabled,
          bettingEnabled,
        };
        await organizationService.createTournoi(orgId, create);
        toast.success('Tournoi créé');
      }
      setDialogOpen(false);
      await reloadTournois();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Impossible d’enregistrer le tournoi');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSuspension = async (tournament: Tournoi) => {
    if (!orgId) return;
    const status = tournament.status?.toUpperCase() === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    setWorkingTournamentId(tournament.id);
    try {
      await organizationService.updateOrganizationTournoiStatus(orgId, tournament.id, status);
      toast.success(status === 'SUSPENDED' ? 'Tournoi suspendu' : 'Tournoi réactivé');
      await reloadTournois();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Impossible de changer le statut du tournoi');
    } finally {
      setWorkingTournamentId(null);
    }
  };

  const handleDelete = async (tournament: Tournoi) => {
    if (!orgId || !window.confirm(`Supprimer définitivement le tournoi « ${tournament.name} » ?`)) return;
    setWorkingTournamentId(tournament.id);
    try {
      await organizationService.deleteOrganizationTournoi(orgId, tournament.id);
      if (tournament.id === activeTournoi?.id) selectTournoi(null);
      toast.success('Tournoi supprimé');
      await reloadTournois();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'Impossible de supprimer le tournoi');
    } finally {
      setWorkingTournamentId(null);
    }
  };

  const openParticipationLink = (tournament: Tournoi) => {
    if (activeOrganization?.id !== orgId) {
      const selectedOrganization = organizations.find((item) => item.id === orgId);
      if (selectedOrganization) selectOrganization(selectedOrganization);
    }
    if (!organization) return;
    navigate(getTournamentPath(tournament, [organization], 'dashboard', organization));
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

  // Menu d'actions partagé entre la grille et la liste (fonction, pas composant : évite le remontage)
  const renderActions = (tournament: Tournoi) => {
    const isWorking = workingTournamentId === tournament.id;
    const suspended = statusKey(tournament.status) === 'SUSPENDED';
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            disabled={isWorking}
            aria-label={`Actions pour ${tournament.name}`}
          >
            {isWorking ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => openParticipationLink(tournament)}>
            <Link2 className="mr-2 h-4 w-4" />
            Lien de participation des équipes
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => openEditDialog(tournament)}>
            <Pencil className="mr-2 h-4 w-4" />
            Modifier
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void handleToggleSuspension(tournament)}>
            <Power className="mr-2 h-4 w-4" />
            {suspended ? 'Réactiver' : 'Suspendre'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => void handleDelete(tournament)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const filterChips: { value: 'ALL' | StatusKey; label: string; count: number }[] = [
    { value: 'ALL', label: 'Tous', count: tournois.length },
    ...(['ACTIVE', 'UPCOMING', 'FINISHED', 'SUSPENDED'] as StatusKey[])
      .filter((key) => counts[key])
      .map((key) => ({ value: key, label: statusMeta[key].label, count: counts[key] ?? 0 })),
  ];

  const hasData = !isLoading && !isError && tournois.length > 0;

  return (
    <section className="space-y-6">
      {/* En-tête */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Award className="h-6 w-6 text-primary" />
            Tournois de {organization?.name ?? activeOrganization?.name ?? 'l’organisation'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLoading
              ? 'Chargement…'
              : `${tournois.length} tournoi${tournois.length === 1 ? '' : 's'}`}
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau tournoi
          </Button>
        )}
      </header>

      {isError && (
        <Alert variant="destructive">
          <AlertTitle>Impossible de charger les tournois</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{error.message}</span>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>Réessayer</Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Barre d'outils */}
      {hasData && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-56 max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un tournoi"
                className="pl-9"
                aria-label="Rechercher un tournoi"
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

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par statut">
            {filterChips.map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setFilter(chip.value)}
                aria-pressed={filter === chip.value}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  filter === chip.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent/50',
                )}
              >
                {chip.label}
                <span className={cn('text-xs', filter === chip.value ? 'opacity-80' : 'opacity-60')}>
                  {chip.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chargement */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Card key={item}>
              <CardContent className="space-y-3 p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Vide */}
      {!isLoading && !isError && tournois.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
              <Award className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-semibold">Aucun tournoi</p>
            <p className="text-sm text-muted-foreground">
              {canManage
                ? 'Créez le premier tournoi de cette organisation.'
                : 'Cette organisation n’a pas encore de tournoi.'}
            </p>
            {canManage && (
              <Button onClick={openCreateDialog}>
                <Plus className="mr-2 h-4 w-4" />
                Créer un tournoi
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {hasData && visibleTournois.length === 0 && (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            Aucun tournoi ne correspond à ces filtres.
          </CardContent>
        </Card>
      )}

      {/* Grille */}
      {hasData && visibleTournois.length > 0 && view === 'grid' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleTournois.map((tournament) => (
            <Card key={tournament.id} className="transition-colors hover:border-primary/40">
              <CardContent className="flex h-full flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <TournamentLogo
                      name={tournament.name}
                      logo={tournament.logoUrl ?? tournament.logo}
                      className="h-11 w-11 rounded-xl"
                      iconClassName="h-5 w-5"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-semibold leading-tight">{tournament.name}</p>
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">
                        {tournament.editionName
                          || (tournament.edition ? `Édition ${tournament.edition}` : 'Sans édition')}
                      </p>
                    </div>
                  </div>
                  {canManage && renderActions(tournament)}
                </div>
                <div className="mt-auto flex items-center justify-between border-t pt-3 text-sm">
                  <StatusBadge status={tournament.status} />
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(tournament.createdAt)}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Liste */}
      {hasData && visibleTournois.length > 0 && view === 'list' && (
        <Card>
          <ul className="divide-y">
            {visibleTournois.map((tournament) => (
              <li key={tournament.id} className="flex items-center gap-4 px-4 py-3">
                <TournamentLogo
                  name={tournament.name}
                  logo={tournament.logoUrl ?? tournament.logo}
                  className="h-10 w-10 rounded-lg"
                  iconClassName="h-4 w-4"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{tournament.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {tournament.editionName
                      || (tournament.edition ? `Édition ${tournament.edition}` : 'Sans édition')}
                  </p>
                </div>
                <span className="hidden items-center gap-1.5 text-sm text-muted-foreground md:flex">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatDate(tournament.createdAt)}
                </span>
                <StatusBadge status={tournament.status} />
                {canManage && renderActions(tournament)}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Dialogue création / édition */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTournament ? 'Modifier le tournoi' : 'Créer un tournoi'}</DialogTitle>
            <DialogDescription>
              {editingTournament ? 'Mettez à jour les informations du tournoi.' : 'Ajoutez un tournoi à votre organisation.'}
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => void handleSave(event)}>
            <div className="space-y-2">
              <Label htmlFor="organization-tournament-name">Nom du tournoi</Label>
              <Input id="organization-tournament-name" value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="organization-tournament-edition-name">Nom de l’édition</Label>
                <Input id="organization-tournament-edition-name" value={editionName} onChange={(event) => setEditionName(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="organization-tournament-edition">Numéro d’édition</Label>
                <Input id="organization-tournament-edition" type="number" min="0" value={edition} onChange={(event) => setEdition(event.target.value)} />
              </div>
            </div>
            {!editingTournament && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="organization-tournament-slug">Identifiant URL</Label>
                  <Input
                    id="organization-tournament-slug"
                    value={slug}
                    onChange={(event) => setSlug(event.target.value)}
                    placeholder="tournoi-2026"
                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  />
                </div>
                <div className="flex flex-wrap gap-6">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={ticketsEnabled}
                      onChange={(event) => setTicketsEnabled(event.target.checked)}
                    />
                    Activer la billetterie
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={bettingEnabled}
                      onChange={(event) => setBettingEnabled(event.target.checked)}
                    />
                    Activer les paris
                  </label>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="organization-tournament-logo">Logo du tournoi</Label>
                  <Input
                    id="organization-tournament-logo"
                    type="file"
                    accept="image/*"
                    onChange={(event) => setLogo(event.target.files?.[0] ?? null)}
                  />
                  {logo && <p className="text-xs text-muted-foreground">{logo.name}</p>}
                </div>
              </>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>Annuler</Button>
              <Button type="submit" disabled={!name.trim() || saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingTournament ? 'Enregistrer' : 'Créer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default OrganizationTournaments;