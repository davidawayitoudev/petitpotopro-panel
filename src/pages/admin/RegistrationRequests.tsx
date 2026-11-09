import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Info, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournament } from '@/contexts/TournamentContext';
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

const RegistrationRequests = () => {
  const { role } = useAdminAuth();
  const { activeOrganization, activeTournoi } = useTournament();
  const tournamentsQuery = useTournois();
  const [searchParams] = useSearchParams();
  const requestedTournamentId = searchParams.get('tournamentId');
  const [selectedTournament, setSelectedTournament] = useState(requestedTournamentId ?? activeTournoi?.id ?? '');
  const [status, setStatus] = useState<RegistrationStatus | 'all'>('pending');
  const [reviewNote, setReviewNote] = useState('');
  const [approveJson, setApproveJson] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const queryClient = useQueryClient();
  const tournamentId = selectedTournament;
  const orgId = role === 'ORGANISATION' ? activeOrganization?.id : undefined;
  const query = useRegistrationRequests({
    status: status === 'all' ? undefined : status,
    tournamentId: tournamentId || undefined,
  }, orgId && tournamentId ? { organizationId: orgId, tournamentId } : undefined,
  role === 'SUPER_ADMIN' || Boolean(orgId && tournamentId));

  const tournaments = (tournamentsQuery.data ?? []).filter((tournament) =>
    role === 'SUPER_ADMIN'
      || !activeOrganization
      || (tournament.organizationId ?? tournament.organization?.id) === activeOrganization.id,
  );
  useEffect(() => {
    if (requestedTournamentId) setSelectedTournament(requestedTournamentId);
    else if (activeTournoi?.id) setSelectedTournament(activeTournoi.id);
  }, [activeTournoi?.id, requestedTournamentId]);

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
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'L’action sur la demande a échoué.');
    }
  };

  const requestText = (value: unknown): string => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return '—';
  };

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

      <Card>
        <CardHeader><CardTitle className="text-base">Demandes ({query.data?.length ?? 0})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {query.isLoading ? (
            <p className="text-sm text-muted-foreground">Chargement des demandes…</p>
          ) : query.data?.length ? query.data.map((request) => (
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
                    {request.contact_phone ?? 'Téléphone non fourni'} · {request.status}
                    {request.created_at ? ` · ${new Date(request.created_at).toLocaleDateString('fr-FR')}` : ''}
                  </p>
                  {request.review_note && <p className="mt-1 text-sm">Note : {request.review_note}</p>}
                </div>
                {request.status === 'pending' && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">À traiter</span>
                )}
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
                <div className="space-y-3 border-t pt-3">
                  <textarea
                    aria-label="Décisions joueurs (JSON, optionnel)"
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                    rows={2}
                    value={approveJson}
                    onChange={(event) => setApproveJson(event.target.value)}
                    placeholder={'Décisions joueurs (ex. {"0":{"action":"create","justification":"Licence vérifiée"}})'}
                  />
                  <textarea
                    aria-label="Note de revue"
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                    rows={2}
                    value={reviewNote}
                    onChange={(event) => setReviewNote(event.target.value)}
                    placeholder="Note requise pour refuser ou demander des informations"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => void runAction(request.id, 'approve')}>
                      <Check className="mr-2 h-4 w-4" /> Approuver
                    </Button>
                    <Button variant="outline" onClick={() => void runAction(request.id, 'needs-info')}>
                      <Info className="mr-2 h-4 w-4" /> Demander des informations
                    </Button>
                    <Button variant="destructive" onClick={() => void runAction(request.id, 'reject')}>
                      <X className="mr-2 h-4 w-4" /> Refuser
                    </Button>
                  </div>
                </div>
              )}
            </article>
          )) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Aucune demande pour ces filtres.</p>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default RegistrationRequests;
