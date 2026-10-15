import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useOrganizations, useTournois } from '@/hooks/useAdminQueries';
import { useTournament } from '@/contexts/TournamentContext';
import teamService from '@/api/services/teamService';
import { TeamDisplay } from '@/data/models/Team';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const getTeamTournamentId = (team: TeamDisplay): string | undefined => {
  const related = team as TeamDisplay & {
    tournoiId?: string;
    tournamentId?: string;
    tournoi?: { id: string };
  };
  return related.tournoiId ?? related.tournamentId ?? related.tournoi?.id;
};

const PlatformTeams = () => {
  const navigate = useNavigate();
  const { organizations, selectOrganization } = useTournament();
  const teamsQuery = useQuery({ queryKey: ['platform-teams'], queryFn: () => teamService.getAllTeams() });
  const tournamentsQuery = useTournois();
  const organizationsQuery = useOrganizations();
  const [organizationId, setOrganizationId] = useState('');
  const [tournamentId, setTournamentId] = useState('');
  const tournaments = useMemo(() => tournamentsQuery.data ?? [], [tournamentsQuery.data]);
  const allTeams = teamsQuery.data ?? [];
  const eligibleTournaments = useMemo(() => tournaments.filter((tournament) =>
    !organizationId || (tournament.organizationId ?? tournament.organization?.id) === organizationId,
  ), [tournaments, organizationId]);
  const filteredTeams = allTeams.filter((team) => {
    const teamTournamentId = getTeamTournamentId(team);
    if (tournamentId && teamTournamentId !== tournamentId) return false;
    if (!organizationId) return true;
    const tournament = tournaments.find((item) => item.id === teamTournamentId);
    const teamOrganizationId = (team as TeamDisplay & { organizationId?: string }).organizationId
      ?? tournament?.organizationId
      ?? tournament?.organization?.id;
    return teamOrganizationId === organizationId;
  });

  const openTeamTournament = (team: TeamDisplay) => {
    const tournament = tournaments.find((item) => item.id === getTeamTournamentId(team));
    const teamOrgId = (team as TeamDisplay & { organizationId?: string }).organizationId
      ?? tournament?.organizationId
      ?? tournament?.organization?.id;
    const organization = organizations.find((item) => item.id === teamOrgId);
    if (!tournament || !organization) return;
    selectOrganization(organization);
    navigate(`/admin/tournois/${tournament.id}/equipes`);
  };

  const isLoading = teamsQuery.isLoading || tournamentsQuery.isLoading || organizationsQuery.isLoading;
  if (isLoading) return <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full" />)}</div>;

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Toutes les équipes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Filtrez les équipes par organisation et par tournoi.</p>
      </header>
      {(teamsQuery.error || tournamentsQuery.error || organizationsQuery.error) && (
        <p role="alert" className="text-sm text-destructive">
          {(teamsQuery.error ?? tournamentsQuery.error ?? organizationsQuery.error)?.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filtrer par organisation"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={organizationId}
          onChange={(event) => { setOrganizationId(event.target.value); setTournamentId(''); }}
        >
          <option value="">Toutes les organisations</option>
          {(organizationsQuery.data ?? []).map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
        </select>
        <select
          aria-label="Filtrer par tournoi"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={tournamentId}
          onChange={(event) => setTournamentId(event.target.value)}
        >
          <option value="">Tous les tournois</option>
          {eligibleTournaments.map((tournament) => <option key={tournament.id} value={tournament.id}>{tournament.editionDisplay ?? tournament.name}</option>)}
        </select>
      </div>
      {filteredTeams.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Aucune équipe pour ces filtres.</CardContent></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredTeams.map((team) => {
            const tournament = tournaments.find((item) => item.id === getTeamTournamentId(team));
            return (
              <Card key={team.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{team.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {tournament?.editionDisplay ?? 'Tournoi non renseigné'}
                  </p>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{team.commune || '—'}</span>
                  {tournament && <Button size="sm" variant="outline" onClick={() => openTeamTournament(team)}>Gérer</Button>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default PlatformTeams;
