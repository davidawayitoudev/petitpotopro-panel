import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useCompetitionReviewQueue, useOrganizations } from '@/hooks/useAdminQueries';
import competitionAdminService from '@/api/services/competitionAdminService';
import { OrganizationLimitsInput } from '@/data/models/CompetitionAdmin';

type RecordValue = Record<string, unknown>;

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const records = (value: unknown): RecordValue[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const labelFor = (item: RecordValue): string => {
  for (const key of ['name', 'firstName', 'firstname', 'licenceNo', 'licence_no', 'email', 'reason']) {
    if (typeof item[key] === 'string' && item[key]) return item[key] as string;
  }
  return 'Élément à examiner';
};

const CompetitionReviewQueue = () => {
  const queryClient = useQueryClient();
  const queue = useCompetitionReviewQueue();
  const organizationsQuery = useOrganizations();
  const [organizationId, setOrganizationId] = useState('');
  const [maxTeams, setMaxTeams] = useState('');
  const [maxPlayers, setMaxPlayers] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [claimId, setClaimId] = useState('');
  const [claimStatus, setClaimStatus] = useState<'approved' | 'rejected'>('approved');
  const [claimNote, setClaimNote] = useState('');
  const [invitationId, setInvitationId] = useState('');
  const [cancelEntityType, setCancelEntityType] = useState<'player' | 'team'>('player');
  const [cancelEntityId, setCancelEntityId] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [mergeKeepId, setMergeKeepId] = useState('');
  const [mergeId, setMergeId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const organization = (organizationsQuery.data ?? []).find((item) => item.id === organizationId);
  const reviewPlayers = records(queue.data?.players);
  const teamClaims = records(queue.data?.teamClaims);
  const duplicateGroups = records(queue.data?.duplicates);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['competition-review-queue'] }),
      queryClient.invalidateQueries({ queryKey: ['organization-limits', organizationId] }),
    ]);
  };

  const perform = async (action: () => Promise<unknown>) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await action();
      setSuccessMessage('Action effectuée.');
      await refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'L’action a échoué.');
    }
  };

  const saveLimits = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!organizationId) return;
    const input: OrganizationLimitsInput = {
      maxTeamsCreated: maxTeams ? Number(maxTeams) : null,
      maxPlayersCreated: maxPlayers ? Number(maxPlayers) : null,
      isVerified,
    };
    if ((input.maxTeamsCreated !== null && !Number.isInteger(input.maxTeamsCreated))
      || (input.maxPlayersCreated !== null && !Number.isInteger(input.maxPlayersCreated))) {
      setErrorMessage('Les quotas doivent être des nombres entiers.');
      return;
    }
    await perform(() => competitionAdminService.setOrganizationLimits(organizationId, input));
  };

  const setOrganization = async (nextId: string) => {
    setOrganizationId(nextId);
    if (!nextId) return;
    setErrorMessage('');
    try {
      const limits = await competitionAdminService.getOrganizationLimits(nextId);
      setMaxTeams(limits.max_teams_created === null ? '' : String(limits.max_teams_created));
      setMaxPlayers(limits.max_players_created === null ? '' : String(limits.max_players_created));
      setIsVerified(limits.is_verified);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Impossible de charger les quotas.');
    }
  };

  if (queue.isError) {
    return (
      <Alert variant="destructive">
        <ShieldAlert className="h-4 w-4" />
        <AlertTitle>Impossible de charger la file de revue</AlertTitle>
        <AlertDescription>{queue.error.message}</AlertDescription>
      </Alert>
    );
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Revue plateforme</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Joueurs signalés, doublons, revendications d’équipe et quotas d’organisation.
          </p>
        </div>
        <Button variant="outline" onClick={() => void queue.refetch()}>
          <RefreshCw className="mr-2 h-4 w-4" /> Actualiser
        </Button>
      </header>
      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
      {successMessage && <p role="status" className="text-sm text-emerald-700">{successMessage}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Joueurs à examiner', reviewPlayers.length],
          ['Revendi­cations d’équipe', teamClaims.length],
          ['Groupes de doublons', duplicateGroups.length],
        ].map(([title, count]) => (
          <Card key={title}>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{title}</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{count}</p></CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Joueurs à examiner</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {queue.isLoading ? <p className="text-sm text-muted-foreground">Chargement…</p> : reviewPlayers.length ? (
            reviewPlayers.map((player, index) => {
              const playerId = typeof player.id === 'string' ? player.id : '';
              const suspended = player.status === 'suspended' || player.suspended === true;
              return (
                <div key={playerId || index} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{labelFor(player)}</p>
                    <p className="text-xs text-muted-foreground">
                      {typeof player.lastNameInitial === 'string' ? player.lastNameInitial : ''}
                      {player.needs_review === true || player.needsReview === true ? ' · À vérifier' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {playerId && (player.needs_review === true || player.needsReview === true) && (
                      <Button size="sm" variant="outline" onClick={() => void perform(() => competitionAdminService.reviewPlayer(playerId, { resolved: true }))}>
                        <Check className="mr-1 h-4 w-4" /> Résoudre
                      </Button>
                    )}
                    {playerId && (
                      <Button size="sm" variant={suspended ? 'outline' : 'destructive'} onClick={() => void perform(() => suspended
                        ? competitionAdminService.unsuspendPlayer(playerId)
                        : competitionAdminService.suspendPlayer(playerId))}>
                        {suspended ? 'Réactiver' : 'Suspendre'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          ) : <p className="text-sm text-muted-foreground">Aucun joueur en attente de revue.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Revendications d’équipe</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {teamClaims.length ? teamClaims.map((claim, index) => {
            const claimIdValue = typeof claim.id === 'string' ? claim.id : '';
            return (
              <div key={claimIdValue || index} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                <p className="font-medium">{labelFor(claim)}</p>
                <div className="flex gap-2">
                  {claimIdValue && (
                    <>
                      <Button size="sm" onClick={() => void perform(() => competitionAdminService.decideTeamClaimAsAdmin(
                        claimIdValue,
                        { status: 'approved' },
                      ))}>Approuver</Button>
                      <Button size="sm" variant="destructive" onClick={() => void perform(() => competitionAdminService.decideTeamClaimAsAdmin(
                        claimIdValue,
                        { status: 'rejected', reviewNote: 'Revendication refusée après vérification.' },
                      ))}>Refuser</Button>
                    </>
                  )}
                </div>
              </div>
            );
          }) : <p className="text-sm text-muted-foreground">Aucune revendication en attente.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Approuver une invitation de joueur</CardTitle></CardHeader>
        <CardContent>
          <form
            className="flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              void perform(async () => {
                await competitionAdminService.approveTeamPlayerInvitation(invitationId.trim());
                setInvitationId('');
              });
            }}
          >
            <Input
              value={invitationId}
              onChange={(event) => setInvitationId(event.target.value)}
              placeholder="Identifiant de l’invitation"
              required
            />
            <Button disabled={!invitationId.trim()}>Approuver l’invitation</Button>
          </form>
          <p className="mt-2 text-xs text-muted-foreground">
            Le backend ne fournit pas de liste des invitations en attente ; utilisez l’identifiant reçu lors de la création.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Doublons de joueurs</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {duplicateGroups.length ? duplicateGroups.map((group, index) => {
            const players = records(group.players);
            return (
              <div key={index} className="rounded-lg border p-3">
                <p className="font-medium">{typeof group.reason === 'string' ? group.reason : 'Doublons détectés'}</p>
                <p className="mt-1 text-sm text-muted-foreground">{players.map(labelFor).join(' · ')}</p>
              </div>
            );
          }) : <p className="text-sm text-muted-foreground">Aucun doublon signalé.</p>}
          <form
            className="grid gap-3 border-t pt-4 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void perform(() => competitionAdminService.mergePlayers({ keepId: mergeKeepId, mergeId }));
            }}
          >
            <Input value={mergeKeepId} onChange={(event) => setMergeKeepId(event.target.value)} placeholder="ID du joueur à conserver" required />
            <Input value={mergeId} onChange={(event) => setMergeId(event.target.value)} placeholder="ID du joueur à fusionner" required />
            <Button className="sm:col-span-2" disabled={!mergeKeepId || !mergeId}>Fusionner les joueurs</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Quotas d’organisation</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <select
            aria-label="Organisation des quotas"
            className="rounded-md border bg-background px-3 py-2 text-sm"
            value={organizationId}
            onChange={(event) => void setOrganization(event.target.value)}
          >
            <option value="">Sélectionner une organisation</option>
            {(organizationsQuery.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          {organizationId && (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => void saveLimits(event)}>
              <label className="space-y-1 text-sm">
                <span>Maximum d’équipes (vide = illimité)</span>
                <Input type="number" min="0" value={maxTeams} onChange={(event) => setMaxTeams(event.target.value)} />
              </label>
              <label className="space-y-1 text-sm">
                <span>Maximum de joueurs (vide = illimité)</span>
                <Input type="number" min="0" value={maxPlayers} onChange={(event) => setMaxPlayers(event.target.value)} />
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" checked={isVerified} onChange={(event) => setIsVerified(event.target.checked)} />
                Organisation vérifiée
              </label>
              <Button className="sm:col-span-2">Enregistrer les quotas de {organization?.name}</Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Annuler une création issue d’une demande</CardTitle></CardHeader>
        <CardContent>
          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              void perform(() => competitionAdminService.cancelCreation({
                entityType: cancelEntityType,
                entityId: cancelEntityId,
                reason: cancelReason,
              }));
            }}
          >
            <select
              aria-label="Type d’entité"
              className="rounded-md border bg-background px-3 py-2 text-sm"
              value={cancelEntityType}
              onChange={(event) => setCancelEntityType(event.target.value as 'player' | 'team')}
            >
              <option value="player">Joueur</option><option value="team">Équipe</option>
            </select>
            <Input value={cancelEntityId} onChange={(event) => setCancelEntityId(event.target.value)} placeholder="Identifiant de l’entité" required />
            <Input className="sm:col-span-2" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder="Motif obligatoire" required />
            <Button variant="destructive" className="sm:col-span-2">Annuler la création</Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
};

export default CompetitionReviewQueue;
