import { FormEvent, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, Plus, Send } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useMyTeams, useTournois } from '@/hooks/useAdminQueries';
import competitionAdminService from '@/api/services/competitionAdminService';
import { CreateTeamPlayerInvitationInput } from '@/data/models/CompetitionAdmin';

const MyTeams = () => {
  const teamsQuery = useMyTeams();
  const tournamentsQuery = useTournois();
  const queryClient = useQueryClient();
  const [teamId, setTeamId] = useState('');
  const [tournamentId, setTournamentId] = useState('');
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [inviteMode, setInviteMode] = useState<'licence' | 'new'>('licence');
  const [licenceNo, setLicenceNo] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [transferPlayerId, setTransferPlayerId] = useState('');
  const [toTournamentTeamId, setToTournamentTeamId] = useState('');
  const [transferType, setTransferType] = useState<'transfer' | 'loan'>('transfer');
  const [loanUntil, setLoanUntil] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const teams = teamsQuery.data ?? [];
  const selectedTeam = teams.find((team) => team.id === teamId);
  const complete = async (action: () => Promise<unknown>, success: string) => {
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await action();
      setSuccessMessage(success);
      await queryClient.invalidateQueries({ queryKey: ['competition', 'my-teams'] });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'L’opération a échoué.');
    }
  };

  const createParticipation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tournamentId || !teamId || selectedPlayers.length === 0) return;
    void complete(
      () => competitionAdminService.createParticipation(tournamentId, { teamId, playerIds: selectedPlayers }),
      'Demande de participation créée.',
    );
  };

  const invitePlayer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!teamId) return;
    const data: CreateTeamPlayerInvitationInput = inviteMode === 'licence'
      ? { licenceNo: licenceNo.trim() }
      : {
          newPlayer: {
            hasLicence: false,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            birthDate,
            ...(phone.trim() ? { phone: phone.trim() } : {}),
          },
        };
    void complete(() => competitionAdminService.invitePlayerToTeam(teamId, data), 'Invitation de joueur envoyée.');
  };

  const createTransfer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!tournamentId || !transferPlayerId || !toTournamentTeamId) return;
    void complete(
      () => competitionAdminService.createTransfer(tournamentId, {
        playerId: transferPlayerId,
        toTournamentTeamId,
        type: transferType,
        ...(transferType === 'loan' && loanUntil ? { loanUntil: new Date(`${loanUntil}T23:59:59`).toISOString() } : {}),
      }),
      'Demande de transfert envoyée.',
    );
  };

  if (teamsQuery.isLoading || tournamentsQuery.isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">Chargement des équipes et tournois…</p>;
  }
  if (teamsQuery.isError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Impossible de charger vos équipes</AlertTitle>
        <AlertDescription>{teamsQuery.error.message}</AlertDescription>
      </Alert>
    );
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold">Mes équipes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Gestion réservée au staff des équipes auxquelles votre compte est associé.</p>
      </header>
      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
      {successMessage && <p role="status" className="text-sm text-emerald-700">{successMessage}</p>}
      {teams.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">Aucune équipe active liée à ce compte.</CardContent></Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span>Équipe</span>
              <select className="w-full rounded-md border bg-background px-3 py-2" value={teamId} onChange={(event) => setTeamId(event.target.value)}>
                <option value="">Choisir une équipe</option>
                {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm">
              <span>Tournoi</span>
              <select className="w-full rounded-md border bg-background px-3 py-2" value={tournamentId} onChange={(event) => setTournamentId(event.target.value)}>
                <option value="">Choisir un tournoi</option>
                {(tournamentsQuery.data ?? []).map((tournament) => <option key={tournament.id} value={tournament.id}>{tournament.editionDisplay ?? tournament.name}</option>)}
              </select>
            </label>
          </div>
          {selectedTeam && (
            <Card>
              <CardHeader><CardTitle>Effectif de {selectedTeam.name}</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {selectedTeam.players.map((player) => {
                  const name = [player.firstName, player.lastName].filter(Boolean).join(' ') || player.licenceNo || 'Joueur';
                  return (
                    <label key={player.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedPlayers.includes(player.id)}
                        onChange={(event) => setSelectedPlayers((current) => event.target.checked
                          ? [...current, player.id]
                          : current.filter((id) => id !== player.id))}
                      />
                      {name}
                    </label>
                  );
                })}
                {selectedTeam.players.length === 0 && <p className="text-sm text-muted-foreground">Aucun joueur actif dans l’effectif.</p>}
                <form onSubmit={createParticipation}>
                  <Button className="mt-3" disabled={!teamId || !tournamentId || !selectedPlayers.length}>
                    <Plus className="mr-2 h-4 w-4" /> Demander la participation au tournoi
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Inviter un joueur</CardTitle></CardHeader>
              <CardContent>
                <form className="space-y-3" onSubmit={invitePlayer}>
                  <select className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={inviteMode} onChange={(event) => setInviteMode(event.target.value as 'licence' | 'new')}>
                    <option value="licence">Joueur déjà licencié</option>
                    <option value="new">Nouvelle identité à vérifier</option>
                  </select>
                  {inviteMode === 'licence' ? (
                    <Input value={licenceNo} onChange={(event) => setLicenceNo(event.target.value)} placeholder="Numéro de licence" required />
                  ) : (
                    <>
                      <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Prénom" required />
                      <Input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Nom" required />
                      <Input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} required />
                      <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Téléphone (facultatif)" />
                    </>
                  )}
                  <Button disabled={!teamId}><Send className="mr-2 h-4 w-4" /> Envoyer l’invitation</Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><ArrowLeftRight className="h-4 w-4" /> Demander un transfert ou prêt</CardTitle></CardHeader>
              <CardContent>
                <form className="space-y-3" onSubmit={createTransfer}>
                  <select className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={transferPlayerId} onChange={(event) => setTransferPlayerId(event.target.value)} required>
                    <option value="">Choisir un joueur de l’équipe</option>
                    {(selectedTeam?.players ?? []).map((player) => <option key={player.id} value={player.id}>{[player.firstName, player.lastName].filter(Boolean).join(' ') || player.licenceNo || 'Joueur'}</option>)}
                  </select>
                  <Input value={toTournamentTeamId} onChange={(event) => setToTournamentTeamId(event.target.value)} placeholder="Identifiant de la participation d’arrivée" required />
                  <select className="w-full rounded-md border bg-background px-3 py-2 text-sm" value={transferType} onChange={(event) => setTransferType(event.target.value as 'transfer' | 'loan')}>
                    <option value="transfer">Transfert</option><option value="loan">Prêt</option>
                  </select>
                  {transferType === 'loan' && <Input type="date" value={loanUntil} onChange={(event) => setLoanUntil(event.target.value)} required />}
                  <Button disabled={!teamId || !tournamentId}><ArrowLeftRight className="mr-2 h-4 w-4" /> Envoyer la demande</Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </main>
  );
};

export default MyTeams;
