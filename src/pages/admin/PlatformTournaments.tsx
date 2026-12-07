import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Trophy } from 'lucide-react';
import { useTournois, useOrganizations } from '@/hooks/useAdminQueries';
import { useTournament } from '@/contexts/TournamentContext';
import { getTournamentPath } from '@/lib/tournamentRoutes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const statusLabels: Record<string, string> = {
  active: 'En cours',
  upcoming: 'À venir',
  finished: 'Terminé',
  draft: 'Brouillon',
  cancelled: 'Annulé',
};

const PlatformTournaments = () => {
  const navigate = useNavigate();
  const { selectOrganization, organizations } = useTournament();
  const tournamentsQuery = useTournois();
  const organizationsQuery = useOrganizations();
  const [organizationFilter, setOrganizationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const tournaments = useMemo(() => tournamentsQuery.data ?? [], [tournamentsQuery.data]);
  const filteredTournaments = useMemo(() => tournaments.filter((tournament) => {
    const organizationId = tournament.organizationId ?? tournament.organization?.id ?? '';
    return (!organizationFilter || organizationId === organizationFilter)
      && (!statusFilter || (tournament.status ?? '').toLowerCase() === statusFilter);
  }), [tournaments, organizationFilter, statusFilter]);

  const openTournament = (tournament: typeof tournaments[number]) => {
    const organizationId = tournament.organizationId ?? tournament.organization?.id;
    const organization = organizations.find((item) => item.id === organizationId);
    if (!organization) return;
    selectOrganization(organization);
    navigate(getTournamentPath(tournament, organizations, 'dashboard', organization));
  };

  if (tournamentsQuery.isLoading || organizationsQuery.isLoading) {
    return <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full" />)}</div>;
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Tous les tournois</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tournois de toutes les organisations de la plateforme.</p>
      </header>
      {(tournamentsQuery.error || organizationsQuery.error) && (
        <p role="alert" className="text-sm text-destructive">
          {(tournamentsQuery.error ?? organizationsQuery.error)?.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filtrer par organisation"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={organizationFilter}
          onChange={(event) => setOrganizationFilter(event.target.value)}
        >
          <option value="">Toutes les organisations</option>
          {(organizationsQuery.data ?? []).map((organization) => (
            <option key={organization.id} value={organization.id}>{organization.name}</option>
          ))}
        </select>
        <select
          aria-label="Filtrer par statut"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(statusLabels).map(([status, label]) => (
            <option key={status} value={status}>{label}</option>
          ))}
        </select>
      </div>
      {filteredTournaments.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Aucun tournoi pour ces filtres.</CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filteredTournaments.map((tournament) => {
            const orgName = tournament.organization?.name
              ?? organizations.find((item) => item.id === tournament.organizationId)?.name
              ?? 'Organisation inconnue';
            return (
              <Card key={tournament.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-4 p-4">
                  <div className="min-w-0">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Trophy className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">{tournament.editionDisplay ?? tournament.name}</span>
                    </CardTitle>
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <Building2 className="h-3 w-3" />{orgName}
                      {tournament.status && ` · ${statusLabels[tournament.status.toLowerCase()] ?? tournament.status}`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    disabled={!organizations.some((item) => item.id === (tournament.organizationId ?? tournament.organization?.id))}
                    onClick={() => openTournament(tournament)}
                  >
                    Ouvrir
                  </Button>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default PlatformTournaments;
