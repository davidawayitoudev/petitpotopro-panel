import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ClipboardList, Info, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AppDialog } from '@/components/ui/AppDialog';
import { StatsGrid, StatCard } from '@/components/admin/StatCard';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournament } from '@/contexts/TournamentContext';
import { getTournamentRouteKey } from '@/lib/tournamentRoutes';
import { useRegistrationRequests, useTournois } from '@/hooks/useAdminQueries';
import competitionAdminService from '@/api/services/competitionAdminService';
import {
  ApproveRegistrationInput,
  RegistrationStatus,
} from '@/data/models/CompetitionAdmin';

const statuses: Array<{ value: RegistrationStatus | 'all'; label: string }> = [
  { value: 'all', label: 'Tous les statuts' },
  { value: 'pending', label: 'En attente' },
  { value: 'needs_info', label: 'Informations demandées' },
  { value: 'approved', label: 'Approuvées' },
  { value: 'rejected', label: 'Refusées' },
];

const requestText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '—';
};

const RegistrationRequests = () => {
  const { role } = useAdminAuth();
  const { activeOrganization, activeTournoi, organizations } = useTournament();
  const tournamentsQuery = useTournois();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTournamentRef = searchParams.get('tournament') ?? searchParams.get('tournamentId');
  const [selectedTournament, setSelectedTournament] = useState(activeTournoi?.id ?? '');
  const [status, setStatus] = useState<RegistrationStatus | 'all'>('pending');
  const [reviewNote, setReviewNote] = useState('');
  const [approveJson, setApproveJson] = useState('');
  const [search, setSearch] = useState('');
  const [selectedAction, setSelectedAction] = useState<{
    requestId: string;
    action: 'approve' | 'reject' | 'needs-info';
  } | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const queryClient = useQueryClient();
  const tournaments = (tournamentsQuery.data ?? []).filter((tournament) =>
    role === 'SUPER_ADMIN'
      || !activeOrganization
      || (tournament.organizationId ?? tournament.organization?.id) === activeOrganization.id,
  );
  const requestedTournament = tournaments.find((tournament) =>
    tournament.id === requestedTournamentRef
    || tournament.slug === requestedTournamentRef
    || getTournamentRouteKey(tournament, organizations, activeOrganization) === requestedTournamentRef,
  );
  const tournamentId = selectedTournament;
  const orgId = role === 'ORGANISATION' ? activeOrganization?.id : undefined;
  const query = useRegistrationRequests({
    status: status === 'all' ? undefined : status,
    tournamentId: tournamentId || undefined,
  }, orgId && tournamentId ? { organizationId: orgId, tournamentId } : undefined,
  role === 'SUPER_ADMIN' || Boolean(orgId && tournamentId));
  const requests = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (query.data ?? []).filter((request) => {
      if (!term) return true;
      const teamName = request.team_summary?.teamName
        ?? requestText(request.payload?.teamName ?? request.payload?.team_name);
      return [teamName, request.contact_phone, request.review_note]
        .some((value) => value?.toLocaleLowerCase().includes(term));
    });
  }, [query.data, search]);
  useEffect(() => {
    if (requestedTournament) {
      setSelectedTournament(requestedTournament.id);
      const canonicalKey = getTournamentRouteKey(requestedTournament, organizations, activeOrganization);
      if (requestedTournamentRef !== canonicalKey || searchParams.has('tournamentId')) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('tournamentId');
        nextParams.set('tournament', canonicalKey);
        setSearchParams(nextParams, { replace: true });
      }
    } else if (!requestedTournamentRef && activeTournoi?.id) {
      setSelectedTournament(activeTournoi.id);
    }
  }, [activeOrganization, activeTournoi?.id, organizations, requestedTournament, requestedTournamentRef, searchParams, setSearchParams]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['registration-requests'] });
  const runAction = async (requestId: string, action: 'approve' | 'reject' | 'needs-info') => {
    setErrorMessage('');
    try {
      if (action === 'approve') {
        let body: ApproveRegistrationInput | undefined;
        if (approveJson.trim()) {
          const parsed: unknown = JSON.parse(approveJson);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            throw new Error('Les décisions de validation doivent être un objet JSON.');
          }
          body = parsed as ApproveRegistrationInput;
        }
        if (role === 'SUPER_ADMIN') {
          await competitionAdminService.approveAdminRegistration(requestId, body);
        } else if (orgId && tournamentId) {
          await competitionAdminService.approveOrganizationRegistration(orgId, tournamentId, requestId, body);
        }
      } else {
        if (!reviewNote.trim()) throw new Error('Une note de revue est obligatoire.');
        const body = { reviewNote: reviewNote.trim() };
        if (role === 'SUPER_ADMIN') {
          if (action === 'reject') await competitionAdminService.rejectAdminRegistration(requestId, body);
          else await competitionAdminService.requestAdminRegistrationInfo(requestId, body);
        } else if (orgId && tournamentId) {
          if (action === 'reject') {
            await competitionAdminService.rejectOrganizationRegistration(orgId, tournamentId, requestId, body);
          } else {
            await competitionAdminService.requestOrganizationRegistrationInfo(orgId, tournamentId, requestId, body);
          }
        }
      }
      await invalidate();
      return true;
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'L’action sur la demande a échoué.');
      return false;
    }
  };

  const confirmAction = async () => {
    if (!selectedAction) return;
    setActionPending(true);
    const succeeded = await runAction(selectedAction.requestId, selectedAction.action);
    setActionPending(false);
    if (succeeded) {
      setSelectedAction(null);
      setReviewNote('');
      setApproveJson('');
    }
  };

  const statusLabel = (value: RegistrationStatus) =>
    statuses.find((item) => item.value === value)?.label ?? value;

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Demandes d’inscription</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {role === 'SUPER_ADMIN'
            ? 'Demandes de toutes les organisations.'
            : `Demandes de ${activeOrganization?.name ?? 'votre organisation'}.`}
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            aria-label="Rechercher une demande"
            placeholder="Rechercher une équipe ou un contact"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select
          aria-label="Filtrer les demandes par tournoi"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={selectedTournament}
          onChange={(event) => setSelectedTournament(event.target.value)}
        >
          <option value="">{role === 'SUPER_ADMIN' ? 'Tous les tournois' : 'Choisir un tournoi'}</option>
          {tournaments.map((tournament) => (
            <option key={tournament.id} value={tournament.id}>
              {tournament.editionDisplay ?? tournament.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrer les demandes par statut"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={status}
          onChange={(event) => setStatus(event.target.value as RegistrationStatus | 'all')}
        >
          {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </div>

      {role === 'ORGANISATION' && (!orgId || !tournamentId) && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Sélectionnez d’abord une organisation et un tournoi dans le contexte du back-office.
        </p>
      )}
      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
      {query.isError && <p role="alert" className="text-sm text-destructive">{query.error.message}</p>}

      <StatsGrid className="sm:grid-cols-3">
        <StatCard label="Demandes affichées" value={requests.length} icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="En attente" value={(query.data ?? []).filter((request) => request.status === 'pending').length} icon={<Info className="h-5 w-5" />} accentClassName="bg-amber-50 text-amber-600" />
        <StatCard label="Approuvées" value={(query.data ?? []).filter((request) => request.status === 'approved').length} icon={<Check className="h-5 w-5" />} accentClassName="bg-emerald-50 text-emerald-600" />
      </StatsGrid>

      <Card>
        <CardHeader><CardTitle className="text-base">Demandes ({requests.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {query.isLoading ? (
            <p className="text-sm text-muted-foreground">Chargement des demandes…</p>
          ) : query.isError ? (
            <Button variant="outline" onClick={() => void query.refetch()}>Réessayer</Button>
          ) : requests.length ? requests.map((request) => (
            <article key={request.id} className="space-y-4 rounded-xl border border-gray-100 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    {request.team_summary?.teamName
                      ?? (requestText(request.payload?.teamName ?? request.payload?.team_name) === '—'
                        ? 'Demande d’inscription d’équipe'
                        : requestText(request.payload?.teamName ?? request.payload?.team_name))}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {request.contact_phone ?? 'Téléphone non fourni'}
                    {request.created_at ? ` · ${new Date(request.created_at).toLocaleDateString('fr-FR')}` : ''}
                  </p>
                  {request.review_note && <p className="mt-1 text-sm">Note : {request.review_note}</p>}
                </div>
                <Badge
                  variant={request.status === 'rejected' ? 'destructive' : request.status === 'approved' ? 'default' : 'secondary'}
                  className={request.status === 'pending' ? 'bg-amber-100 text-amber-800 hover:bg-amber-100' : ''}
                >
                  {statusLabel(request.status)}
                </Badge>
              </div>
              {request.team_summary && (
                <div className="flex flex-col gap-4 rounded-lg bg-muted/40 p-3 sm:flex-row">
                  {request.team_summary.logoUrl ? (
                    <img
                      src={request.team_summary.logoUrl}
                      alt={`Logo de ${request.team_summary.teamName}`}
                      className="h-20 w-20 shrink-0 rounded-lg border bg-background object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border bg-background text-xs text-muted-foreground">
                      Sans logo
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{request.team_summary.teamName}</p>
                    <p className="text-sm text-muted-foreground">
                      {request.team_summary.city || 'Ville non renseignée'}
                      {request.team_summary.coachName ? ` · Coach : ${request.team_summary.coachName}` : ''}
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {request.team_summary.playerCount} joueur(s)
                    </p>
                    {request.team_summary.players.length > 0 && (
                      <ul className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                        {request.team_summary.players.map((player, index) => (
                          <li key={`${request.id}-player-${index}`} className="text-muted-foreground">
                            {player.name || `Joueur ${index + 1}`}
                            {player.numeroMaillot !== null ? ` · #${player.numeroMaillot}` : ''}
                            {player.position ? ` · ${player.position}` : ''}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
              {request.payload && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-primary">Voir les informations transmises</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs">
                    {JSON.stringify(request.payload, null, 2)}
                  </pre>
                </details>
              )}
              {request.status === 'pending' && (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Button onClick={() => setSelectedAction({ requestId: request.id, action: 'approve' })}>
                      <Check className="mr-2 h-4 w-4" /> Approuver
                    </Button>
                    <Button variant="outline" onClick={() => setSelectedAction({ requestId: request.id, action: 'needs-info' })}>
                      <Info className="mr-2 h-4 w-4" /> Demander des informations
                    </Button>
                    <Button variant="destructive" onClick={() => setSelectedAction({ requestId: request.id, action: 'reject' })}>
                      <X className="mr-2 h-4 w-4" /> Refuser
                    </Button>
                  </div>
              )}
            </article>
          )) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Aucune demande pour ces filtres.</p>
          )}
        </CardContent>
      </Card>
      <AppDialog
        open={Boolean(selectedAction)}
        onOpenChange={(open) => { if (!open && !actionPending) setSelectedAction(null); }}
        title={selectedAction?.action === 'approve'
          ? 'Approuver la demande'
          : selectedAction?.action === 'reject'
            ? 'Refuser la demande'
            : 'Demander des informations'}
        description="Confirmez votre décision avant de la transmettre."
        footer={(
          <>
            <Button variant="outline" onClick={() => setSelectedAction(null)} disabled={actionPending}>Annuler</Button>
            <Button
              variant={selectedAction?.action === 'reject' ? 'destructive' : 'default'}
              onClick={() => void confirmAction()}
              disabled={actionPending}
            >
              {actionPending ? 'Traitement…' : 'Confirmer'}
            </Button>
          </>
        )}
      >
        {selectedAction?.action === 'approve' ? (
          <textarea
            aria-label="Décisions joueurs (JSON, optionnel)"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            rows={4}
            value={approveJson}
            onChange={(event) => setApproveJson(event.target.value)}
            placeholder={'Décisions joueurs (ex. {"0":{"action":"create","justification":"Licence vérifiée"}})'}
          />
        ) : (
          <textarea
            aria-label="Note de revue"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            rows={3}
            value={reviewNote}
            onChange={(event) => setReviewNote(event.target.value)}
            placeholder="Note requise pour refuser ou demander des informations"
          />
        )}
      </AppDialog>
    </section>
  );
};

export default RegistrationRequests;
