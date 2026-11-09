import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllTeams, useOrganizations, useTournois } from '@/hooks/useAdminQueries';
import { useTournament } from '@/contexts/TournamentContext';
import { TeamDisplay } from '@/data/models/Team';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { useClientPagination } from '@/hooks/useClientPagination';
import ClientPagination from '@/components/ui/ClientPagination';

type TeamRelations = TeamDisplay & {
  organizationId?: string;
  organization?: { id?: string; name?: string };
  tournoiId?: string;
  tournamentId?: string;
  tournoi?: {
    id?: string;
    name?: string;
    editionDisplay?: string;
    organizationId?: string;
    organization?: { id?: string; name?: string };
  };
  tournament?: {
    id?: string;
    name?: string;
    editionDisplay?: string;
    organizationId?: string;
    organization?: { id?: string; name?: string };
  };
};

const getTeamTournamentId = (team: TeamDisplay): string | undefined => {
  const related = team as TeamRelations;
  return related.tournoiId ?? related.tournamentId ?? related.tournoi?.id ?? related.tournament?.id;
};

const PlatformTeams = () => {
  const navigate = useNavigate();
  const { organizations, selectOrganization } = useTournament();
  const tournamentsQuery = useTournois();
  const organizationsQuery = useOrganizations();
  const [organizationId, setOrganizationId] = useState('');
  const [tournamentId, setTournamentId] = useState('');
  const [search, setSearch] = useState('');
  const teamsQuery = useAllTeams();
  const tournaments = useMemo(() => tournamentsQuery.data ?? [], [tournamentsQuery.data]);
  const teams = teamsQuery.data ?? [];
  const organizationById = useMemo(
    () => new Map(organizations.map((organization) => [organization.id, organization])),
    [organizations],
  );
  const eligibleTournaments = useMemo(() => tournaments.filter((tournament) =>
    !organizationId || (tournament.organizationId ?? tournament.organization?.id) === organizationId,
  ), [tournaments, organizationId]);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredTeams = teams.filter((team) => {
    const related = team as TeamRelations;
    const teamTournamentId = getTeamTournamentId(team);
    const tournament = tournaments.find((item) => item.id === teamTournamentId);
    const teamOrganizationId = related.organizationId
      ?? related.organization?.id
      ?? tournament?.organizationId
      ?? tournament?.organization?.id
      ?? related.tournoi?.organizationId
      ?? related.tournoi?.organization?.id
      ?? related.tournament?.organizationId
      ?? related.tournament?.organization?.id;
    const matchesSearch = !normalizedSearch || [
      team.name,
      team.coach,
      team.commune,
      related.organization?.name,
      related.tournoi?.name,
      related.tournament?.name,
      tournament?.name,
      tournament?.editionDisplay,
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
    return matchesSearch
      && (!organizationId || teamOrganizationId === organizationId)
      && (!tournamentId || teamTournamentId === tournamentId);
  });
  const pagination = useClientPagination(filteredTeams, `${search}|${organizationId}|${tournamentId}`);
  const paginatedTeams = pagination.paginatedItems;

  const openTeamTournament = (team: TeamDisplay) => {
    const related = team as TeamRelations;
    const teamTournamentId = getTeamTournamentId(team);
    const tournament = tournaments.find((item) => item.id === teamTournamentId);
    const tournamentRelation = related.tournoi ?? related.tournament;
    const teamOrgId = related.organizationId
      ?? related.organization?.id
      ?? tournamentRelation?.organizationId
      ?? tournamentRelation?.organization?.id
      ?? tournament?.organizationId
      ?? tournament?.organization?.id;
    const organization = organizations.find((item) => item.id === teamOrgId);
    if (!teamTournamentId) return;
    if (organization) selectOrganization(organization);
    navigate(`/admin/tournois/${teamTournamentId}/equipes`);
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
        <Input
          aria-label="Rechercher une équipe"
          className="w-full sm:w-64"
          placeholder="Rechercher une équipe…"
          value={search}
          onChange={(event) => { setSearch(event.target.value); pagination.resetPage(); }}
        />
        <select
          aria-label="Filtrer par organisation"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={organizationId}
          onChange={(event) => {
            setOrganizationId(event.target.value);
            setTournamentId('');
            pagination.resetPage();
          }}
        >
          <option value="">Toutes les organisations</option>
          {(organizationsQuery.data ?? []).map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
        </select>
        <select
          aria-label="Filtrer par tournoi"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={tournamentId}
          onChange={(event) => { setTournamentId(event.target.value); pagination.resetPage(); }}
        >
          <option value="">Tous les tournois</option>
          {eligibleTournaments.map((tournament) => <option key={tournament.id} value={tournament.id}>{tournament.editionDisplay ?? tournament.name}</option>)}
        </select>
      </div>
      {teamsQuery.isError ? (
        <div role="alert" className="rounded-xl border border-red-100 bg-white p-8 text-center text-sm text-red-600 shadow-sm">
          {teamsQuery.error.message}
        </div>
      ) : (
        filteredTeams.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <h3 className="mb-2 text-lg font-semibold text-gray-900">Aucune équipe trouvée</h3>
            <p className="text-sm text-gray-500">Aucune équipe ne correspond aux critères de recherche.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Équipe</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Organisation</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Tournoi</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Entraîneur</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Commune</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">MJ</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Points</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedTeams.map((team) => {
                      const related = team as TeamRelations;
                      const tournament = tournaments.find((item) => item.id === getTeamTournamentId(team));
                      const tournamentRelation = related.tournoi ?? related.tournament;
                      const organizationId = related.organizationId
                        ?? related.organization?.id
                        ?? tournament?.organizationId
                        ?? tournament?.organization?.id
                        ?? tournamentRelation?.organizationId
                        ?? tournamentRelation?.organization?.id;
                      const organizationName = related.organization?.name
                        ?? tournamentRelation?.organization?.name
                        ?? (organizationId ? organizationById.get(organizationId)?.name : undefined);
                      const tournamentName = tournament?.editionDisplay
                        ?? tournamentRelation?.editionDisplay
                        ?? tournamentRelation?.name;

                      return (
                        <tr key={team.id} className="transition-colors hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gradient-to-br from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10 text-sm font-bold text-[hsl(var(--primary))]">
                                {team.name.trim().slice(0, 2).toLocaleUpperCase()}
                              </div>
                              <p className="font-semibold text-gray-900">{team.name}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{organizationName ?? '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{tournamentName ?? '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{team.coach || '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{team.commune || '—'}</td>
                          <td className="px-4 py-3 text-center tabular-nums text-gray-700">{team.matchJoues ?? 0}</td>
                          <td className="px-4 py-3 text-center font-semibold tabular-nums text-gray-900">{team.points ?? 0}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => navigate(`/admin/platform/players?teamId=${encodeURIComponent(team.id)}`)}
                              >
                                Joueurs
                              </Button>
                              {getTeamTournamentId(team) && (
                                <Button size="sm" variant="outline" onClick={() => openTeamTournament(team)}>
                                  Gérer
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
            </div>
          </div>
        )
      )}
      {pagination.totalPages > 1 && (
        <ClientPagination
          page={pagination.page}
          total={pagination.total}
          totalPages={pagination.totalPages}
          firstItem={pagination.firstItem}
          lastItem={pagination.lastItem}
          itemLabel="équipes"
          onPageChange={pagination.setPage}
        />
      )}
    </section>
  );
};

export default PlatformTeams;
