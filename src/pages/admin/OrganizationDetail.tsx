// pages/admin/OrganizationDetail.tsx
// Détail d'une organisation : infos, solde, tournois et membres
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  PlusCircle,
  RefreshCw,
  Trophy,
  UserRound,
  Users,
  Wallet,
  Pencil,
} from 'lucide-react';
import {
  useOrganizationById,
  useOrganizationBalance,
  useOrganizationMembers,
  useOrganizationTournois,
  useUpdateOrganization,
} from '@/hooks/useAdminQueries';
import { useTournament } from '@/contexts/TournamentContext';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useOrganizationRoute } from '@/hooks/useOrganizationRoute';
import { getTournamentPath } from '@/lib/tournamentRoutes';
import { slugifyRouteSegment } from '@/lib/organizationRoutes';
import { TournoiDisplay } from '@/data/models/Tournoi';
import { OrganizationMember, UpdateOrganizationDTO } from '@/data/models/Organization';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { CreateTournoiDialog } from './components/tournois/CreateTournoiDialog';
import { cn } from '@/lib/utils';
import { EditOrganizationDialog } from './components/organizations/EditOrganizationDialog';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusMeta: Record<string, { label: string; dot: string }> = {
  active:    { label: 'En cours',  dot: 'bg-emerald-500' },
  upcoming:  { label: 'À venir',   dot: 'bg-amber-500' },
  finished:  { label: 'Terminé',   dot: 'bg-slate-400' },
  draft:     { label: 'Brouillon', dot: 'bg-slate-300' },
  cancelled: { label: 'Annulé',    dot: 'bg-red-500' },
};

const roleLabels: Record<string, string> = {
  OWNER: 'Propriétaire',
  ADMIN: 'Administrateur',
  MANAGER: 'Gestionnaire',
  STAFF: 'Membre',
};

const getInitials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('') || '?';

const getMemberName = (member: OrganizationMember): string =>
  [member.account?.firstname, member.account?.lastname].filter(Boolean).join(' ').trim()
  || member.account?.email
  || member.account?.id
  || 'Membre';

const formatMoney = (amount: number | string | undefined) =>
  amount === undefined ? '—' : `${Number(amount).toLocaleString('fr-FR')} FCFA`;

const OrganizationLogo: React.FC<{ name: string; logo?: string }> = ({ name, logo }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [logo]);

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-xl font-semibold text-primary">
      {logo && !failed ? (
        <img
          src={logo}
          alt={`Logo de ${name}`}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
};

// ─── Page ─────────────────────────────────────────────────────────────────────

const OrganizationDetail: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAdminAuth();
  const { organization, organizationId: orgId, loadingOrganizations } = useOrganizationRoute();
  const {
    activeOrganization,
    selectOrganization,
    selectTournoi,
    refreshTournois,
    refreshOrganizations,
  } = useTournament();
  const [showCreateTournoi, setShowCreateTournoi] = useState(false);
  const [showEditOrganization, setShowEditOrganization] = useState(false);
  const updateOrganization = useUpdateOrganization();

  const canReadOrganization = Boolean(orgId) && (
    role === 'SUPER_ADMIN' || organization?.id === orgId
  );
  const queryOrgId = canReadOrganization ? orgId : undefined;
  const { data: org, isLoading: loadingOrg } = useOrganizationById(queryOrgId);
  const { data: members, isLoading: loadingMembers, refetch: refetchMembers } = useOrganizationMembers(queryOrgId);
  const { data: tournois, isLoading: loadingTournois, refetch: refetchTournois } = useOrganizationTournois(queryOrgId);
  const { data: balance, isLoading: loadingBalance, isError: balanceError } = useOrganizationBalance(queryOrgId);

  const handleSelectTournoi = (tournoi: TournoiDisplay) => {
    if (role === 'SUPER_ADMIN' && activeOrganization?.id !== orgId) {
      if (organization) {
        selectOrganization(organization);
        navigate('/admin/tournois');
      }
      return;
    }
    selectTournoi(tournoi as TournoiDisplay);
    navigate(getTournamentPath(tournoi, organization ? [organization] : [], 'dashboard', organization));
  };

  const handleCreateTournoiSuccess = async () => {
    setShowCreateTournoi(false);
    refetchTournois();
    refreshTournois();
    toast.success('Tournoi créé avec succès');
  };

  const handleUpdateOrganization = async (data: UpdateOrganizationDTO) => {
    if (!orgId) return;
    try {
      const updatedOrganization = await updateOrganization.mutateAsync({ organizationId: orgId, data });
      setShowEditOrganization(false);
      toast.success('Les informations de l’organisation ont été mises à jour.');
      try {
        await refreshOrganizations();
      } catch {
        toast.error('Les modifications sont enregistrées, mais la liste des organisations n’a pas pu être actualisée.');
        return;
      }
      const updatedSlug = updatedOrganization.slug ?? data.slug;
      navigate(`/admin/organisations/${encodeURIComponent(slugifyRouteSegment(updatedSlug))}`, { replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de modifier l’organisation.');
    }
  };

  // ── États de garde ──

  if (loadingOrganizations) {
    return <div className="space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-24 w-full" /></div>;
  }

  const backButton = (
    <Button variant="ghost" onClick={() => navigate('/admin/organisations')} className="mt-4">
      <ArrowLeft className="mr-2 h-4 w-4" />
      Retour aux organisations
    </Button>
  );

  if (!canReadOrganization) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Cette organisation n’est pas accessible avec votre compte.</p>
        {backButton}
      </div>
    );
  }

  if (loadingOrg) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!org) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Organisation introuvable.</p>
        {backButton}
      </div>
    );
  }

  const suspended = org.status?.toUpperCase() === 'SUSPENDED' || Boolean(org.isSuspended);
  const canEditOrganization = role === 'SUPER_ADMIN'
    || (
      role === 'ORGANISATION'
      && activeOrganization?.id === orgId
      && ['OWNER', 'ADMIN'].includes(activeOrganization.membershipRole ?? '')
    );
  const createdAt = new Date(org.createdAt);
  const createdAtLabel = Number.isNaN(createdAt.getTime())
    ? undefined
    : createdAt.toLocaleDateString('fr-FR');
  const organizationDetails = [
    { label: 'E-mail', value: org.email },
    { label: 'Téléphone', value: org.phone },
    { label: 'Adresse', value: org.address },
    { label: 'Site web', value: org.website },
    { label: 'Identifiant', value: org.slug },
    { label: 'Créée le', value: createdAtLabel },
  ];

  return (
    <div className="space-y-6">
      {/* Retour */}
      <Button variant="ghost" size="sm" onClick={() => navigate('/admin/organisations')} className="-ml-2">
        <ArrowLeft className="mr-1 h-4 w-4" />
        Organisations
      </Button>

      {/* En-tête */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <OrganizationLogo name={org.name} logo={org.logo} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight">{org.name}</h1>
              {suspended ? (
                <Badge variant="destructive">Suspendue</Badge>
              ) : (
                <Badge variant="outline" className="gap-1.5 font-normal">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active
                </Badge>
              )}
            </div>
            {org.description && (
              <p className="mt-1 max-w-prose text-sm text-muted-foreground">{org.description}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEditOrganization && (
            <Button size="sm" variant="outline" onClick={() => setShowEditOrganization(true)}>
              <Pencil className="mr-2 h-4 w-4" />
              Modifier
            </Button>
          )}
          <Button size="sm" onClick={() => setShowCreateTournoi(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Créer un tournoi
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-5">
          <h2 className="font-semibold">Informations de l’organisation</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {organizationDetails.map(({ label, value }) => (
              <div key={label} className="min-w-0 rounded-lg bg-muted/50 px-4 py-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
                <dd className="mt-1 break-words text-sm font-medium">{value || 'Non renseigné'}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {/* Solde */}
      <Card>
        <CardContent className="p-0">
          {loadingBalance ? (
            <div className="p-5">
              <Skeleton className="h-14 w-full" />
            </div>
          ) : balanceError ? (
            <p className="p-5 text-sm text-destructive">
              Impossible de charger le solde de cette organisation.
            </p>
          ) : balance ? (
            <dl>
              <div className="flex items-center gap-4 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Wallet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">Solde de l’organisation</dt>
                  <dd className="truncate text-xl font-semibold tabular-nums">{formatMoney(balance.totalBalance)}</dd>
                </div>
              </div>
            </dl>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">Aucune donnée de solde disponible.</p>
          )}
        </CardContent>
      </Card>

      {/* Onglets */}
      <Tabs defaultValue="tournois">
        <TabsList>
          <TabsTrigger value="tournois" className="flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Tournois
            {tournois && <Badge variant="secondary" className="ml-1 text-xs">{tournois.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="membres" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Membres
            {members && <Badge variant="secondary" className="ml-1 text-xs">{members.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        {/* ── Tournois ── */}
        <TabsContent value="tournois" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => refetchTournois()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Actualiser
            </Button>
          </div>

          {loadingTournois && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
          )}

          {!loadingTournois && tournois?.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center gap-3 p-10">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                  <Trophy className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">Aucun tournoi dans cette organisation.</p>
                <Button size="sm" onClick={() => setShowCreateTournoi(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Créer le premier tournoi
                </Button>
              </CardContent>
            </Card>
          )}

          {!loadingTournois && (tournois?.length ?? 0) > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {tournois!.map((tournoi) => {
                const meta = tournoi.status ? statusMeta[tournoi.status] : undefined;
                return (
                  <button
                    key={tournoi.id}
                    type="button"
                    onClick={() => handleSelectTournoi(tournoi as TournoiDisplay)}
                    className="group rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Card className="h-full transition-colors group-hover:border-primary/40">
                      <CardContent className="flex items-center gap-3 p-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                          <Trophy className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{tournoi.name}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {tournoi.editionName || 'Sans édition'}
                          </p>
                        </div>
                        {meta && (
                          <Badge variant="outline" className="gap-1.5 font-normal">
                            <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
                            {meta.label}
                          </Badge>
                        )}
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                      </CardContent>
                    </Card>
                  </button>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ── Membres ── */}
        <TabsContent value="membres" className="mt-4 space-y-3">
          <div className="flex justify-end">
            <Button variant="outline" size="sm" onClick={() => refetchMembers()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Actualiser
            </Button>
          </div>

          {loadingMembers && (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          )}

          {!loadingMembers && members?.length === 0 && (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Aucun membre dans cette organisation.
              </CardContent>
            </Card>
          )}

          {!loadingMembers && (members?.length ?? 0) > 0 && (
            <Card>
              <ul className="divide-y">
                {members!.map((member) => {
                  const name = getMemberName(member);
                  return (
                    <li key={member.id} className="flex items-center gap-3 px-4 py-3">
                      {member.account?.avatar ? (
                        <img src={member.account.avatar} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
                          aria-hidden="true"
                        >
                          {name === 'Membre' ? <UserRound className="h-4 w-4" /> : getInitials(name)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{name}</p>
                        {member.account?.email && name !== member.account.email && (
                          <p className="truncate text-xs text-muted-foreground">{member.account.email}</p>
                        )}
                      </div>
                      {member.role && (
                        <Badge variant="secondary" className="font-normal">
                          {roleLabels[member.role] ?? member.role}
                        </Badge>
                      )}
                      {member.isActive && (
                        <Badge variant="default">
                          Actif
                        </Badge>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog création tournoi */}
      {showCreateTournoi && (
        <CreateTournoiDialog
          open={showCreateTournoi}
          onClose={() => setShowCreateTournoi(false)}
          organizationId={orgId}
          onSuccess={handleCreateTournoiSuccess}
        />
      )}

      <EditOrganizationDialog
        organization={org}
        open={showEditOrganization}
        onOpenChange={setShowEditOrganization}
        onSave={(data) => void handleUpdateOrganization(data)}
        saving={updateOrganization.isPending}
      />
    </div>
  );
};

export default OrganizationDetail;