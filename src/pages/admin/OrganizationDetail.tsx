// pages/admin/OrganizationDetail.tsx
// Détail d'une organisation : infos, solde, tournois et membres
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  PlusCircle,
  RefreshCw,
  Trophy,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import {
  useOrganizationById,
  useOrganizationBalance,
  useOrganizationMembers,
  useOrganizationTournois,
} from '@/hooks/useAdminQueries';
import { useTournament } from '@/contexts/TournamentContext';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { TournoiDisplay } from '@/data/models/Tournoi';
import { OrganizationMember } from '@/data/models/Organization';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { CreateTournoiDialog } from './components/tournois/CreateTournoiDialog';
import { cn } from '@/lib/utils';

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

// ─── Page ─────────────────────────────────────────────────────────────────────

const OrganizationDetail: React.FC = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { role } = useAdminAuth();
  const {
    activeOrganization,
    organizations: accessibleOrganizations,
    loadingOrganizations,
    selectOrganization,
    selectTournoi,
    refreshTournois,
  } = useTournament();
  const [showCreateTournoi, setShowCreateTournoi] = useState(false);

  const canReadOrganization = role === 'SUPER_ADMIN'
    || accessibleOrganizations.some((organization) => organization.id === orgId);
  const queryOrgId = canReadOrganization ? orgId : undefined;
  const { data: org, isLoading: loadingOrg } = useOrganizationById(queryOrgId);
  const { data: members, isLoading: loadingMembers, refetch: refetchMembers } = useOrganizationMembers(queryOrgId);
  const { data: tournois, isLoading: loadingTournois, refetch: refetchTournois } = useOrganizationTournois(queryOrgId);
  const { data: balance, isLoading: loadingBalance, isError: balanceError } = useOrganizationBalance(queryOrgId);

  const handleSelectTournoi = (tournoi: TournoiDisplay) => {
    if (role === 'SUPER_ADMIN' && activeOrganization?.id !== orgId) {
      const organization = accessibleOrganizations.find((item) => item.id === orgId);
      if (organization) {
        selectOrganization(organization);
        navigate('/admin/tournois');
      }
      return;
    }
    selectTournoi(tournoi as TournoiDisplay);
    navigate(`/admin/tournois/${tournoi.id}/dashboard`);
  };

  const handleCreateTournoiSuccess = async () => {
    setShowCreateTournoi(false);
    refetchTournois();
    refreshTournois();
    toast.success('Tournoi créé avec succès');
  };

  // ── États de garde ──

  if (role === 'ORGANISATION' && loadingOrganizations) {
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
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-xl font-semibold text-primary"
            aria-hidden="true"
          >
            {getInitials(org.name)}
          </div>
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
          <Button size="sm" onClick={() => setShowCreateTournoi(true)}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Créer un tournoi
          </Button>
        </div>
      </div>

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
    </div>
  );
};

export default OrganizationDetail;