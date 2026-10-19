import { useMemo, useState } from 'react';
import { useOrganizationRanking, useOrganizations, useTournois } from '@/hooks/useAdminQueries';
import { useUrlPagination } from '@/hooks/useUrlPagination';
import ServerPagination from '@/components/ui/ServerPagination';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

type RankingMetric = 'tickets' | 'coupons' | 'tournoiCoupons' | 'total';
type SortOrder = 'asc' | 'desc';

const OrganizationRanking = () => {
  const pagination = useUrlPagination('organizationRanking');
  const organizationsQuery = useOrganizations();
  const tournamentsQuery = useTournois();
  const [organizationId, setOrganizationId] = useState('');
  const [tournamentId, setTournamentId] = useState('');
  const [period, setPeriod] = useState('all');
  const [sortBy, setSortBy] = useState<RankingMetric>('total');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const tournaments = useMemo(
    () => (tournamentsQuery.data ?? []).filter((item) =>
      !organizationId || (item.organizationId ?? item.organization?.id) === organizationId,
    ),
    [tournamentsQuery.data, organizationId],
  );

  const rankingQuery = useOrganizationRanking({
    ...pagination.query,
    organizationId: organizationId || undefined,
    tournoiId: tournamentId || undefined,
    period,
    sortBy,
    sortOrder,
  });
  const ranking = rankingQuery.data;
  const resetPage = () => pagination.resetPage();

  const errorMessage = organizationsQuery.error?.message
    ?? tournamentsQuery.error?.message
    ?? rankingQuery.error?.message;

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Classement des organisations</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Classement agrégé des tickets et coupons de la plateforme.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Filtrer par organisation"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={organizationId}
          onChange={(event) => {
            setOrganizationId(event.target.value);
            setTournamentId('');
            resetPage();
          }}
        >
          <option value="">Toutes les organisations</option>
          {(organizationsQuery.data ?? []).map((organization) => (
            <option key={organization.id} value={organization.id}>{organization.name}</option>
          ))}
        </select>
        <select
          aria-label="Filtrer par tournoi"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={tournamentId}
          onChange={(event) => { setTournamentId(event.target.value); resetPage(); }}
        >
          <option value="">Tous les tournois</option>
          {tournaments.map((tournament) => (
            <option key={tournament.id} value={tournament.id}>
              {tournament.editionDisplay ?? tournament.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Période du classement"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={period}
          onChange={(event) => { setPeriod(event.target.value); resetPage(); }}
        >
          <option value="all">Toute période</option>
          <option value="7d">7 derniers jours</option>
          <option value="30d">30 derniers jours</option>
          <option value="90d">90 derniers jours</option>
        </select>
        <select
          aria-label="Critère de classement"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={sortBy}
          onChange={(event) => {
            setSortBy(event.target.value as RankingMetric);
            resetPage();
          }}
        >
          <option value="tickets">Tickets</option>
          <option value="coupons">Coupons</option>
          <option value="tournoiCoupons">Coupons tournoi</option>
          <option value="total">Total</option>
        </select>
        <select
          aria-label="Ordre de tri"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={sortOrder}
          onChange={(event) => {
            setSortOrder(event.target.value as SortOrder);
            resetPage();
          }}
        >
          <option value="desc">Décroissant</option>
          <option value="asc">Croissant</option>
        </select>
      </div>

      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}

      <Card>
        <CardHeader><CardTitle className="text-base">Organisations classées</CardTitle></CardHeader>
        <CardContent className="p-0">
          {rankingQuery.isLoading ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3].map((item) => <Skeleton key={item} className="h-10 w-full" />)}
            </div>
          ) : !rankingQuery.isError && ranking?.data.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Aucune organisation pour ces filtres.</p>
          ) : ranking?.data && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Rang</th>
                      <th className="px-4 py-3">Organisation</th>
                      <th className="px-4 py-3 text-right">Tickets</th>
                      <th className="px-4 py-3 text-right">Coupons</th>
                      <th className="px-4 py-3 text-right">Coupons tournoi</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {ranking.data.map((row) => (
                      <tr key={row.organizationId}>
                        <td className="px-4 py-3">
                          <span className={row.rank <= 3
                            ? 'inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-800'
                            : 'px-2 text-muted-foreground'}>
                            {row.rank}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium">{row.organizationName}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{row.tickets}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{row.coupons}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{row.tournoiCoupons}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">{row.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ServerPagination
                page={pagination.page}
                limit={pagination.limit}
                total={ranking.total}
                totalPages={ranking.totalPages}
                onPageChange={pagination.setPage}
                onLimitChange={pagination.setLimit}
              />
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default OrganizationRanking;
