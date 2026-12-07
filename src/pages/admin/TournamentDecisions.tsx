import { FormEvent, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, Search, Shield, UserRound, CalendarClock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { usePlayers } from '@/hooks/useAdminQueries';
import competitionAdminService from '@/api/services/competitionAdminService';
import { PlayerDisplay } from '@/data/models/Player';
import { useTournament } from '@/contexts/TournamentContext';
import { Badge } from '@/components/ui/badge';
import { StatsGrid, StatCard } from '@/components/admin/StatCard';

const playerLabel = (player: PlayerDisplay) =>
  [player.firstname, player.lastname].filter(Boolean).join(' ').trim() || player.fullName || player.name;

const TournamentDecisions = () => {
  const { activeTournoi, activeOrganization } = useTournament();
  const tournoiId = activeTournoi?.id ?? '';
  const queryClient = useQueryClient();
  const organizationId = activeTournoi?.id === tournoiId
    ? activeTournoi.organizationId || activeTournoi.organization?.id || activeOrganization?.id
    : activeOrganization?.id;
  const playersQuery = usePlayers(tournoiId, false, organizationId);
  const teamsQuery = useQuery({
    queryKey: ['transfer-teams', organizationId, tournoiId],
    queryFn: () => competitionAdminService.getTransferTeams(tournoiId),
    enabled: Boolean(tournoiId),
  });
  const transfersQuery = useQuery({
    queryKey: ['tournament-transfers', tournoiId],
    queryFn: () => competitionAdminService.getTransfers(tournoiId),
    enabled: Boolean(tournoiId),
  });
  const [search, setSearch] = useState('');
  const [transferSearch, setTransferSearch] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerDisplay | null>(null);
  const [destinationTeamId, setDestinationTeamId] = useState('');
  const [transferType, setTransferType] = useState<'transfer' | 'loan'>('transfer');
  const [loanUntil, setLoanUntil] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const matchingPlayers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return [];
    return (playersQuery.data ?? [])
      .filter((player) =>
        playerLabel(player).toLocaleLowerCase().includes(query)
        || player.licenceNo?.toLocaleLowerCase().includes(query),
      )
      .slice(0, 8);
  }, [playersQuery.data, search]);

  const destinationTeams = (teamsQuery.data ?? []).filter(
    (team) => team.teamId !== selectedPlayer?.team?.id,
  );
  const transfers = transfersQuery.data ?? [];
  const statusLabels: Record<string, string> = {
    pending: 'En attente',
    approved: 'Accepté',
    completed: 'Terminé',
    rejected: 'Refusé',
  };
  const visibleTransfers = transfers.filter((transfer) => {
    const term = transferSearch.trim().toLocaleLowerCase();
    return !term || [
      transfer.first_name,
      transfer.last_name,
      transfer.from_team_name,
      transfer.to_team_name,
    ].some((value) => value?.toLocaleLowerCase().includes(term));
  });
  const selectedDestination = destinationTeams.find(
    (team) => team.tournamentTeamId === destinationTeamId,
  );

  const submitTransfer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPlayer) {
      setErrorMessage('Recherchez puis sélectionnez un joueur.');
      return;
    }
    if (!destinationTeamId) {
      setErrorMessage('Sélectionnez obligatoirement l’équipe d’arrivée.');
      return;
    }
    if (transferType === 'loan' && !loanUntil) {
      setErrorMessage('Indiquez la date de fin du prêt.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await competitionAdminService.createTransfer(tournoiId, {
        playerId: selectedPlayer.id,
        toTournamentTeamId: destinationTeamId,
        type: transferType,
        ...(transferType === 'loan' ? { loanUntil } : {}),
      });
      setSuccessMessage('La demande de transfert a été envoyée pour validation.');
      setSearch('');
      setSelectedPlayer(null);
      setDestinationTeamId('');
      setLoanUntil('');
      await queryClient.invalidateQueries({ queryKey: ['players'] });
      await queryClient.invalidateQueries({ queryKey: ['tournament-transfers', tournoiId] });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'La demande de transfert a échoué.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Transfert de joueurs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {activeTournoi?.editionDisplay ?? activeTournoi?.name ?? 'Tournoi'}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Recherchez le joueur, vérifiez son équipe actuelle, puis choisissez l’équipe d’arrivée.
        </p>
      </header>

      <StatsGrid className="sm:grid-cols-3">
        <StatCard label="Total des demandes" value={transfers.length} icon={<ArrowRightLeft className="h-5 w-5" />} />
        <StatCard label="En attente" value={transfers.filter((transfer) => transfer.status === 'pending').length} icon={<CalendarClock className="h-5 w-5" />} accentClassName="bg-amber-50 text-amber-600" />
        <StatCard label="Traitées" value={transfers.filter((transfer) => transfer.status !== 'pending').length} icon={<CheckCircle2 className="h-5 w-5" />} accentClassName="bg-emerald-50 text-emerald-600" />
      </StatsGrid>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Historique des transferts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {transfersQuery.isLoading ? (
            <p className="text-sm text-muted-foreground">Chargement des transferts…</p>
          ) : transfersQuery.isError ? (
            <div className="space-y-2">
              <p role="alert" className="text-sm text-destructive">{transfersQuery.error.message}</p>
              <Button variant="outline" size="sm" onClick={() => void transfersQuery.refetch()}>Réessayer</Button>
            </div>
          ) : transfers.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Aucune demande de transfert pour ce tournoi.
            </p>
          ) : (
            <>
              <Input
                value={transferSearch}
                onChange={(event) => setTransferSearch(event.target.value)}
                placeholder="Rechercher un joueur ou une équipe"
                aria-label="Filtrer l’historique des transferts"
              />
              {visibleTransfers.length === 0 ? (
                <p className="p-4 text-center text-sm text-muted-foreground">Aucun transfert ne correspond à la recherche.</p>
              ) : visibleTransfers.map((transfer) => (
                <article key={transfer.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {transfer.photo_url
                      ? <img src={transfer.photo_url} alt="" className="h-11 w-11 rounded-full object-cover" />
                      : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted"><UserRound className="h-5 w-5 text-muted-foreground" /></span>}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{[transfer.first_name, transfer.last_name].filter(Boolean).join(' ') || 'Joueur'}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <span>{transfer.from_team_name}</span>
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        <span>{transfer.to_team_name}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-xs text-muted-foreground">
                      <p>{new Date(transfer.created_at).toLocaleDateString('fr-FR')}</p>
                      <p>{transfer.type === 'loan' ? 'Prêt' : 'Transfert'}</p>
                    </div>
                    <Badge variant={transfer.status === 'pending' ? 'secondary' : transfer.status === 'rejected' ? 'destructive' : 'outline'}>
                      {statusLabels[transfer.status] ?? transfer.status}
                    </Badge>
                  </div>
                </article>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      {playersQuery.isError && <p role="alert" className="text-sm text-destructive">{playersQuery.error.message}</p>}
      {teamsQuery.isError && <p role="alert" className="text-sm text-destructive">{teamsQuery.error.message}</p>}
      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
      {successMessage && <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">{successMessage}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Demander un transfert
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={(event) => void submitTransfer(event)}>
            <div className="space-y-2">
              <label htmlFor="transfer-player-search" className="text-sm font-medium">
                Joueur — nom ou numéro de licence
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="transfer-player-search"
                  className="pl-9"
                  value={selectedPlayer ? playerLabel(selectedPlayer) : search}
                  onChange={(event) => {
                    setSelectedPlayer(null);
                    setSearch(event.target.value);
                    setErrorMessage('');
                  }}
                  placeholder="Rechercher un joueur ou une licence"
                  autoComplete="off"
                />
              </div>
              {playersQuery.isLoading && <p className="text-sm text-muted-foreground">Chargement des joueurs…</p>}
              {!selectedPlayer && search.trim() && !playersQuery.isLoading && (
                <div className="divide-y rounded-md border">
                  {matchingPlayers.length ? matchingPlayers.map((player) => (
                    <button
                      key={player.id}
                      type="button"
                      className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-muted"
                      onClick={() => {
                        setSelectedPlayer(player);
                        setSearch('');
                        setErrorMessage('');
                        setDestinationTeamId('');
                      }}
                    >
                      <span>
                        <span className="block font-medium">{playerLabel(player)}</span>
                        <span className="text-xs text-muted-foreground">
                          Licence : {player.licenceNo ?? 'non renseignée'}
                        </span>
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {player.team?.name ?? 'Sans équipe'}
                      </span>
                    </button>
                  )) : (
                    <p className="p-3 text-sm text-muted-foreground">Aucun joueur correspondant dans ce tournoi.</p>
                  )}
                </div>
              )}
            </div>

            {selectedPlayer && (
              <div className="grid items-center gap-3 rounded-lg border bg-muted/30 p-4 md:grid-cols-[1fr_auto_1fr]">
                <div className="flex min-w-0 items-center gap-3 rounded-md bg-background p-3">
                  {selectedPlayer.team?.logo ? (
                    <img src={selectedPlayer.team.logo} alt="" className="h-12 w-12 rounded-md object-contain" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-md bg-muted">
                      <UserRound className="h-5 w-5 text-muted-foreground" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{playerLabel(selectedPlayer)}</p>
                    <p className="text-xs text-muted-foreground">
                      Licence : {selectedPlayer.licenceNo ?? 'non renseignée'}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-sm">
                      <Shield className="h-4 w-4" />
                      {selectedPlayer.team?.name ?? 'Équipe actuelle inconnue'}
                    </p>
                  </div>
                </div>

                <ArrowRightLeft className="mx-auto h-6 w-6 text-primary" aria-label="Transfert vers" />

                <div className="space-y-2">
                  <label htmlFor="transfer-destination" className="text-sm font-medium">
                    Équipe d’arrivée <span className="text-destructive">*</span>
                  </label>
                  <select
                    id="transfer-destination"
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                    value={destinationTeamId}
                    onChange={(event) => setDestinationTeamId(event.target.value)}
                    required
                    disabled={teamsQuery.isLoading || destinationTeams.length === 0}
                  >
                    <option value="">
                      {teamsQuery.isLoading ? 'Chargement des équipes…' : 'Sélectionner une équipe'}
                    </option>
                    {destinationTeams.map((team) => (
                      <option key={team.tournamentTeamId} value={team.tournamentTeamId}>
                        {team.name}{team.city ? ` — ${team.city}` : ''}
                      </option>
                    ))}
                  </select>
                  {!teamsQuery.isLoading && destinationTeams.length === 0 && (
                    <p className="text-xs text-muted-foreground">Aucune autre équipe approuvée dans ce tournoi.</p>
                  )}
                  {selectedDestination?.logoUrl && (
                    <img src={selectedDestination.logoUrl} alt={`Logo de ${selectedDestination.name}`} className="h-10 w-10 rounded object-contain" />
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="transfer-type" className="text-sm font-medium">Type de mouvement</label>
                <select
                  id="transfer-type"
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={transferType}
                  onChange={(event) => setTransferType(event.target.value as 'transfer' | 'loan')}
                >
                  <option value="transfer">Transfert définitif</option>
                  <option value="loan">Prêt temporaire</option>
                </select>
              </div>
              {transferType === 'loan' && (
                <div className="space-y-2">
                  <label htmlFor="transfer-loan-until" className="text-sm font-medium">Fin du prêt</label>
                  <Input
                    id="transfer-loan-until"
                    type="date"
                    value={loanUntil}
                    onChange={(event) => setLoanUntil(event.target.value)}
                    required
                  />
                </div>
              )}
            </div>

            <Button type="submit" disabled={submitting || !selectedPlayer || !destinationTeamId}>
              {submitting ? 'Envoi…' : 'Envoyer la demande de transfert'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
};

export default TournamentDecisions;
