import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Copy, Loader2, Search, Share2, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import competitionAdminService from '@/api/services/competitionAdminService';
import type {
  InviteRegistrationRequestInput,
  PublicInvitePlayer,
  PublicInviteTeam,
  PublicTournamentInvite,
  PublicLicenceResult,
} from '@/data/models/CompetitionAdmin';

interface NewPlayerInput {
  firstName: string;
  lastName: string;
  poste: string;
  numeroMaillot: string;
  licenceNo: string;
  hasLicence: boolean;
  dateNaissance: string;
  age: string;
  phone: string;
  photo: string;
  verifiedLicence?: PublicLicenceResult;
  licenceError?: string;
  verifyingLicence: boolean;
}

const emptyPlayer = (): NewPlayerInput => ({
  firstName: '',
  lastName: '',
  poste: '',
  numeroMaillot: '',
  licenceNo: '',
  hasLicence: false,
  dateNaissance: '',
  age: '',
  phone: '',
  photo: '',
  verifyingLicence: false,
});

const getErrorMessage = (cause: unknown, fallback: string): string => {
  if (cause instanceof AxiosError) {
    const data = cause.response?.data as { message?: unknown } | undefined;
    if (typeof data?.message === 'string') return data.message;
    if (Array.isArray(data?.message)) {
      return data.message.filter((message): message is string => typeof message === 'string').join(' ');
    }
  }
  return cause instanceof Error ? cause.message : fallback;
};

const PublicTournamentInvite = () => {
  const { token = '' } = useParams<{ token: string }>();
  const [invite, setInvite] = useState<PublicTournamentInvite | null>(null);
  const [loadingInvite, setLoadingInvite] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [teamSearch, setTeamSearch] = useState('');
  const [teams, setTeams] = useState<PublicInviteTeam[]>([]);
  const [teamSearchPage, setTeamSearchPage] = useState(1);
  const [teamSearchHasMore, setTeamSearchHasMore] = useState(false);
  const [teamSearchLoading, setTeamSearchLoading] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [selectedTeamName, setSelectedTeamName] = useState('');
  const [existingPlayers, setExistingPlayers] = useState<PublicInvitePlayer[]>([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>([]);
  const [playerDetails, setPlayerDetails] = useState<Record<string, { numeroMaillot: string; poste: string }>>({});
  const [loadingPlayers, setLoadingPlayers] = useState(false);
  const [teamSearchError, setTeamSearchError] = useState('');
  const [newPlayerRowsVisible, setNewPlayerRowsVisible] = useState(false);
  const [useExistingTeam, setUseExistingTeam] = useState(true);
  const [teamName, setTeamName] = useState('');
  const [teamCoach, setTeamCoach] = useState('');
  const [teamCity, setTeamCity] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [teamLogo, setTeamLogo] = useState<File | undefined>();
  const [newPlayers, setNewPlayers] = useState<NewPlayerInput[]>([emptyPlayer()]);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [teamLogoPreview, setTeamLogoPreview] = useState('');

  useEffect(() => {
    if (!teamLogo) {
      setTeamLogoPreview('');
      return;
    }
    const objectUrl = URL.createObjectURL(teamLogo);
    setTeamLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [teamLogo]);

  useEffect(() => {
    if (!token) {
      setInvite(null);
      setLoadingInvite(false);
      setErrorMessage('Lien d’invitation introuvable.');
      return;
    }

    const fetchInvite = async () => {
      setLoadingInvite(true);
      setErrorMessage('');
      try {
        const data = await competitionAdminService.getPublicInvite(token);
        setInvite(data);
      } catch (error) {
        setInvite(null);
        setErrorMessage(getErrorMessage(error, 'Ce lien est invalide ou n’est plus actif.'));
      } finally {
        setLoadingInvite(false);
      }
    };

    void fetchInvite();
  }, [token]);

  useEffect(() => {
    if (!token || !teamSearch.trim()) {
      setTeams([]);
      setTeamSearchHasMore(false);
      setTeamSearchLoading(false);
      setTeamSearchError('');
      return;
    }

    let active = true;
    setTeams([]);
    setTeamSearchPage(1);
    setTeamSearchLoading(true);
    const timeout = window.setTimeout(() => {
      void (async () => {
        try {
          const result = await competitionAdminService.searchPublicInviteTeams(token, teamSearch.trim(), 1);
          if (active) {
            setTeams(result.items);
            setTeamSearchPage(result.page);
            setTeamSearchHasMore(result.page * result.limit < result.total);
            setTeamSearchError('');
          }
        } catch (error) {
          if (active) {
            setTeams([]);
            setTeamSearchHasMore(false);
            setTeamSearchError(getErrorMessage(error, 'La recherche des équipes a échoué.'));
          }
        } finally {
          if (active) setTeamSearchLoading(false);
        }
      })();
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [teamSearch, token]);

  const loadMoreTeams = async () => {
    if (!token || !teamSearch.trim() || teamSearchLoading || !teamSearchHasMore) return;
    setTeamSearchLoading(true);
    setTeamSearchError('');
    try {
      const nextPage = teamSearchPage + 1;
      const result = await competitionAdminService.searchPublicInviteTeams(token, teamSearch.trim(), nextPage);
      setTeams((current) => [...current, ...result.items]);
      setTeamSearchPage(result.page);
      setTeamSearchHasMore(result.page * result.limit < result.total);
    } catch (error) {
      setTeamSearchError(getErrorMessage(error, 'Le chargement des équipes a échoué.'));
    } finally {
      setTeamSearchLoading(false);
    }
  };

  const loadTeamPlayers = async (teamId: string) => {
    if (!token || !teamId) {
      setExistingPlayers([]);
      setSelectedPlayerIds([]);
      setPlayerDetails({});
      return;
    }

    setLoadingPlayers(true);
    setExistingPlayers([]);
    setSelectedPlayerIds([]);
    try {
      const players = await competitionAdminService.getPublicInviteTeamPlayers(token, teamId);
      setExistingPlayers(players);
      setSelectedPlayerIds([]);
      setPlayerDetails(Object.fromEntries(players.map((player) => [player.id, {
        numeroMaillot: player.numeroMaillot === undefined ? '' : String(player.numeroMaillot),
        poste: player.poste ?? '',
      }])));
    } catch (error) {
      setExistingPlayers([]);
      setSelectedPlayerIds([]);
      setPlayerDetails({});
      setErrorMessage(getErrorMessage(error, 'Impossible de charger les joueurs de cette équipe.'));
    } finally {
      setLoadingPlayers(false);
    }
  };

  const toggleSelectedPlayer = (playerId: string) => {
    setSelectedPlayerIds((current) =>
      current.includes(playerId) ? current.filter((id) => id !== playerId) : [...current, playerId],
    );
  };

  const updateNewPlayer = <K extends keyof NewPlayerInput>(index: number, key: K, value: NewPlayerInput[K]) => {
    setNewPlayers((current) => current.map((player, playerIndex) => (
      playerIndex === index ? { ...player, [key]: value } : player
    )));
  };

  const addPlayerLine = () => setNewPlayers((current) => [...current, emptyPlayer()]);
  const removePlayerLine = (index: number) => {
    setNewPlayers((current) => (current.length > 1 ? current.filter((_, playerIndex) => playerIndex !== index) : current));
  };

  const updatePlayerDetail = (playerId: string, key: 'numeroMaillot' | 'poste', value: string) => {
    setPlayerDetails((current) => ({
      ...current,
      [playerId]: { ...current[playerId], [key]: value },
    }));
  };

  const selectTeamLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setTeamLogo(undefined);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Le logo doit être une image JPG, PNG ou WebP.');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Le logo ne doit pas dépasser 2 Mo.');
      event.target.value = '';
      return;
    }
    setErrorMessage('');
    setTeamLogo(file);
  };

  const verifyPlayerLicence = async (index: number) => {
    const player = newPlayers[index];
    const licenceNo = player.licenceNo.trim();
    if (!licenceNo) {
      updateNewPlayer(index, 'licenceError', 'Saisissez un numéro de licence.');
      return;
    }
    updateNewPlayer(index, 'verifyingLicence', true);
    updateNewPlayer(index, 'licenceError', '');
    updateNewPlayer(index, 'verifiedLicence', undefined);
    try {
      const result = await competitionAdminService.verifyPublicLicence(licenceNo);
      if (result.type !== 'joueur' || result.status !== 'active') {
        throw new Error('Cette licence ne correspond pas à un joueur actif.');
      }
      updateNewPlayer(index, 'verifiedLicence', result);
    } catch (error) {
      updateNewPlayer(index, 'licenceError', getErrorMessage(error, 'Licence introuvable.'));
    } finally {
      updateNewPlayer(index, 'verifyingLicence', false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setErrorMessage('');

    try {
      if (!contactPhone.trim()) {
        throw new Error('Saisissez un numéro de téléphone de contact.');
      }
      const players: InviteRegistrationRequestInput['players'] = [];

      if (useExistingTeam) {
        if (!selectedTeamId) {
          throw new Error('Sélectionnez une équipe existante pour poursuivre.');
        }
        selectedPlayerIds.forEach((playerId) => {
          const match = existingPlayers.find((player) => player.id === playerId);
          if (!match) return;
          const details = playerDetails[playerId];
          players.push({
            playerId,
            numeroMaillot: details?.numeroMaillot ? Number(details.numeroMaillot) : undefined,
            poste: details?.poste.trim() || undefined,
          });
        });
      }

      if (!useExistingTeam || newPlayerRowsVisible) {
        newPlayers.forEach((player) => {
          const hasContent = Boolean(
            player.hasLicence
              ? player.licenceNo.trim()
              : player.firstName.trim() || player.lastName.trim() || player.dateNaissance || player.age,
          );
          if (!hasContent) return;
          if (player.hasLicence) {
            if (!player.licenceNo.trim()) {
              throw new Error('Saisissez le numéro de licence de chaque joueur licencié.');
            }
            if (!player.verifiedLicence) {
              throw new Error(`Vérifiez la licence ${player.licenceNo.trim()} avant l’envoi.`);
            }
            players.push({
              licenceNo: player.licenceNo.trim(),
              numeroMaillot: player.numeroMaillot ? Number(player.numeroMaillot) : undefined,
              poste: player.poste.trim() || undefined,
            });
            return;
          }
          if (!player.firstName.trim() || !player.lastName.trim() || (!player.dateNaissance && !player.age)) {
            throw new Error('Renseignez le prénom, le nom et l’âge ou la date de naissance de chaque nouveau joueur.');
          }
          if (player.dateNaissance && player.age) {
            throw new Error('Renseignez soit l’âge, soit la date de naissance du joueur.');
          }
          if (player.age && (!Number.isInteger(Number(player.age)) || Number(player.age) < 0 || Number(player.age) > 120)) {
            throw new Error('L’âge doit être compris entre 0 et 120 ans.');
          }
          players.push({
            firstName: player.firstName.trim(),
            lastName: player.lastName.trim(),
            poste: player.poste.trim() || undefined,
            numeroMaillot: player.numeroMaillot ? Number(player.numeroMaillot) : undefined,
            dateNaissance: player.dateNaissance || undefined,
            age: player.age ? Number(player.age) : undefined,
            phone: player.phone.trim() || undefined,
            photo: player.photo.trim() || undefined,
          });
        });
      }

      if (!players.length) {
        throw new Error('Ajoutez au moins un joueur à la demande.');
      }

      const payload: InviteRegistrationRequestInput = {
        team: useExistingTeam
          ? { existingTeamId: selectedTeamId, contactPhone: contactPhone.trim() }
          : {
              name: teamName.trim(),
              coach: teamCoach.trim() || undefined,
              city: teamCity.trim(),
              contactPhone: contactPhone.trim(),
            },
        players,
      };

      await competitionAdminService.createPublicInviteRegistration(token, payload, teamLogo);
      setSubmitted(true);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'L’envoi de la demande a échoué.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inviteUrl = token ? `${window.location.origin}/inscription/${token}` : '';
  const playerSummary = [
    ...existingPlayers
      .filter((player) => selectedPlayerIds.includes(player.id))
      .map((player) => `${player.firstName ?? ''} ${player.lastName ?? ''}`.trim()),
    ...newPlayers
      .filter((player) => player.hasLicence ? player.verifiedLicence : player.firstName.trim() || player.lastName.trim())
      .map((player) => player.hasLicence
        ? player.verifiedLicence?.name ?? player.licenceNo
        : `${player.firstName} ${player.lastName}`.trim()),
  ];

  if (loadingInvite) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center p-6">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Chargement du lien…
        </div>
      </main>
    );
  }

  if (errorMessage && !invite) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <Card>
          <CardContent className="p-6">
            <p role="alert" className="text-sm text-destructive">{errorMessage}</p>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!invite) {
    return null;
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Invitation</p>
            <h1 className="text-2xl font-bold">{invite.name}</h1>
          </div>
          {invite.isActive ? <Badge>Ouvert</Badge> : <Badge variant="secondary">Fermé</Badge>}
        </div>
        {invite.logo && <img src={invite.logo} alt={invite.name} className="h-20 w-20 rounded-xl object-cover" />}
        {(invite.startDate || invite.endDate) && (
          <p className="text-sm text-muted-foreground">
            {invite.startDate ? `Du ${new Date(invite.startDate).toLocaleDateString('fr-FR')} ` : ''}
            {invite.endDate ? `au ${new Date(invite.endDate).toLocaleDateString('fr-FR')}` : ''}
          </p>
        )}
      </header>

      {submitted ? (
        <Card>
          <CardContent className="flex items-start gap-3 p-6">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div>
              <h2 className="font-semibold">Demande envoyée</h2>
              <p className="text-sm text-muted-foreground">Votre inscription est en attente de validation par l’organisateur.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" />
                Équipe
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant={useExistingTeam ? 'default' : 'outline'} onClick={() => setUseExistingTeam(true)}>
                  J’utilise une équipe existante
                </Button>
                <Button type="button" variant={!useExistingTeam ? 'default' : 'outline'} onClick={() => {
                  setUseExistingTeam(false);
                  setNewPlayerRowsVisible(true);
                }}>
                  Mon équipe n’existe pas
                </Button>
              </div>

              {useExistingTeam ? (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={teamSearch}
                      onChange={(event) => setTeamSearch(event.target.value)}
                      placeholder="Rechercher une équipe"
                      className="pl-9"
                    />
                  </div>
                  {teamSearchError && <p role="alert" className="text-sm text-destructive">{teamSearchError}</p>}
                  <div className="space-y-2">
                    {teamSearch.trim() && teamSearchLoading && teams.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Recherche des équipes…</p>
                    ) : teamSearch.trim() && teams.length === 0 && !teamSearchError ? (
                      <p className="text-sm text-muted-foreground">Aucune équipe correspondante.</p>
                    ) : teamSearch.trim() ? (
                      teams.map((team) => (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => {
                            setSelectedTeamId(team.id);
                            setSelectedTeamName(team.name);
                            setErrorMessage('');
                            void loadTeamPlayers(team.id);
                          }}
                          className={`w-full rounded-lg border p-3 text-left ${selectedTeamId === team.id ? 'border-primary bg-primary/5' : 'bg-background'}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="font-medium">{team.name}</p>
                              <p className="text-xs text-muted-foreground">{team.city ?? 'Ville non renseignée'} · {team.playersCount ?? 0} joueurs</p>
                            </div>
                            {team.logo && <img src={team.logo} alt={team.name} className="h-10 w-10 rounded-md object-cover" />}
                          </div>
                        </button>
                      ))
                    ) : <p className="text-sm text-muted-foreground">Saisissez le nom de votre équipe pour la rechercher.</p>}
                  </div>
                  {teamSearchHasMore && (
                    <Button type="button" variant="outline" onClick={() => void loadMoreTeams()} disabled={teamSearchLoading}>
                      {teamSearchLoading ? 'Chargement…' : 'Afficher plus d’équipes'}
                    </Button>
                  )}

                  {loadingPlayers && <p className="text-sm text-muted-foreground">Chargement des joueurs…</p>}
                  {selectedTeamId && !loadingPlayers && (
                    <div className="space-y-2 rounded-lg border p-3">
                      <p className="font-medium">Joueurs de l’équipe</p>
                      {existingPlayers.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Aucun joueur disponible dans cette équipe.</p>
                      ) : existingPlayers.map((player) => (
                        <div key={player.id} className="space-y-2 rounded-md border p-3">
                          <label className="flex items-center gap-3 text-sm">
                            <input
                              type="checkbox"
                              checked={selectedPlayerIds.includes(player.id)}
                              onChange={() => toggleSelectedPlayer(player.id)}
                            />
                            <span className="font-medium">{player.firstName} {player.lastName}</span>
                            {player.licenceNo && <span className="text-xs text-muted-foreground">{player.licenceNo}</span>}
                          </label>
                          {selectedPlayerIds.includes(player.id) && (
                            <div className="grid gap-2 sm:grid-cols-2">
                              <div>
                                <Label htmlFor={`jersey-${player.id}`}>Numéro de maillot</Label>
                                <Input
                                  id={`jersey-${player.id}`}
                                  type="number"
                                  min="0"
                                  value={playerDetails[player.id]?.numeroMaillot ?? ''}
                                  onChange={(event) => updatePlayerDetail(player.id, 'numeroMaillot', event.target.value)}
                                />
                              </div>
                              <div>
                                <Label htmlFor={`position-${player.id}`}>Poste</Label>
                                <Input
                                  id={`position-${player.id}`}
                                  value={playerDetails[player.id]?.poste ?? ''}
                                  onChange={(event) => updatePlayerDetail(player.id, 'poste', event.target.value)}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                      <Button type="button" variant="outline" onClick={() => setNewPlayerRowsVisible(true)}>
                        Ajouter de nouveaux joueurs
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <Label htmlFor="team-name">Nom de l’équipe</Label>
                      <Input id="team-name" value={teamName} onChange={(event) => setTeamName(event.target.value)} required />
                    </div>
                    <div>
                      <Label htmlFor="team-coach">Coach</Label>
                      <Input id="team-coach" value={teamCoach} onChange={(event) => setTeamCoach(event.target.value)} />
                    </div>
                    <div>
                      <Label htmlFor="team-city">Commune</Label>
                      <Input id="team-city" value={teamCity} onChange={(event) => setTeamCity(event.target.value)} required />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="team-logo">Logo de l’équipe (JPG, PNG ou WebP, 2 Mo maximum)</Label>
                      <Input id="team-logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={selectTeamLogo} />
                      {teamLogoPreview && <img src={teamLogoPreview} alt="Aperçu du logo" className="mt-2 h-20 w-20 rounded-lg object-cover" />}
                    </div>
                  </div>
                </div>
              )}
              <div>
                <Label htmlFor="contact-phone">Téléphone de contact</Label>
                <Input id="contact-phone" type="tel" value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} required />
              </div>
            </CardContent>
          </Card>

          {(!useExistingTeam || newPlayerRowsVisible) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Joueurs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {newPlayers.map((player, index) => (
                  <div key={`${index}-${player.firstName || 'new-player'}`} className="space-y-3 rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">Joueur {index + 1}</p>
                      {newPlayers.length > 1 && (
                        <Button type="button" variant="outline" size="sm" onClick={() => removePlayerLine(index)}>
                          Supprimer
                        </Button>
                      )}
                    </div>
                    <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 rounded-md border p-2">
                      <span className="text-sm">A-t-il déjà une licence Petitpoto.pro ?</span>
                      <input
                        type="checkbox"
                        checked={player.hasLicence}
                        onChange={(event) => {
                          updateNewPlayer(index, 'hasLicence', event.target.checked);
                          updateNewPlayer(index, 'verifiedLicence', undefined);
                          updateNewPlayer(index, 'licenceError', '');
                        }}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Poste</Label>
                        <Input value={player.poste} onChange={(event) => updateNewPlayer(index, 'poste', event.target.value)} />
                      </div>
                      <div>
                        <Label>Numéro de maillot</Label>
                        <Input type="number" min="0" value={player.numeroMaillot} onChange={(event) => updateNewPlayer(index, 'numeroMaillot', event.target.value)} />
                      </div>
                    </div>
                    {player.hasLicence ? (
                      <div className="space-y-2">
                        <Label>Numéro de licence</Label>
                        <div className="flex flex-wrap gap-2">
                          <Input value={player.licenceNo} onChange={(event) => {
                            updateNewPlayer(index, 'licenceNo', event.target.value);
                            updateNewPlayer(index, 'verifiedLicence', undefined);
                          }} required />
                          <Button type="button" variant="outline" disabled={player.verifyingLicence} onClick={() => void verifyPlayerLicence(index)}>
                            {player.verifyingLicence ? 'Vérification…' : 'Vérifier'}
                          </Button>
                        </div>
                        {player.verifiedLicence && (
                          <p className="text-sm text-emerald-700">Licence valide : {player.verifiedLicence.name}</p>
                        )}
                        {player.licenceError && <p role="alert" className="text-sm text-destructive">{player.licenceError}</p>}
                      </div>
                    ) : (
                      <>
                        <div className="grid gap-3 md:grid-cols-2">
                          <div>
                            <Label>Prénom</Label>
                            <Input value={player.firstName} onChange={(event) => updateNewPlayer(index, 'firstName', event.target.value)} required />
                          </div>
                          <div>
                            <Label>Nom</Label>
                            <Input value={player.lastName} onChange={(event) => updateNewPlayer(index, 'lastName', event.target.value)} required />
                          </div>
                          <div>
                            <Label>Date de naissance</Label>
                            <Input type="date" value={player.dateNaissance} onChange={(event) => updateNewPlayer(index, 'dateNaissance', event.target.value)} />
                          </div>
                          <div>
                            <Label>Ou âge</Label>
                            <Input type="number" min="0" max="120" value={player.age} onChange={(event) => updateNewPlayer(index, 'age', event.target.value)} />
                          </div>
                          <div>
                            <Label>Téléphone (facultatif)</Label>
                            <Input type="tel" value={player.phone} onChange={(event) => updateNewPlayer(index, 'phone', event.target.value)} />
                          </div>
                          <div>
                            <Label>Photo (URL facultative)</Label>
                            <Input type="url" value={player.photo} onChange={(event) => updateNewPlayer(index, 'photo', event.target.value)} placeholder="https://..." />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addPlayerLine}>Ajouter un joueur</Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">Récapitulatif</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><span className="font-medium">Équipe :</span> {useExistingTeam ? selectedTeamName || 'Aucune équipe sélectionnée' : teamName.trim() || 'Nom à renseigner'}</p>
              <p><span className="font-medium">Téléphone de contact :</span> {contactPhone.trim() || 'À renseigner'}</p>
              <p><span className="font-medium">Joueurs :</span> {playerSummary.length}</p>
              {playerSummary.length > 0 && <ul className="list-inside list-disc text-muted-foreground">{playerSummary.map((name, index) => <li key={`${name}-${index}`}>{name || 'Joueur'}</li>)}</ul>}
            </CardContent>
          </Card>

          {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Envoi...' : 'Envoyer la demande'}
            </Button>
            {inviteUrl && (
              <>
                <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(inviteUrl)}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copier le lien
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Je souhaite m’inscrire au tournoi ${invite.name} : ${inviteUrl}`)}`, '_blank', 'noopener,noreferrer')}
                >
                  <Share2 className="mr-2 h-4 w-4" />
                  Partager
                </Button>
              </>
            )}
          </div>
        </form>
      )}
    </main>
  );
};

export default PublicTournamentInvite;
