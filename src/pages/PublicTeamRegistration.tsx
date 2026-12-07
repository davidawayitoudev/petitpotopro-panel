import { FormEvent, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import competitionAdminService from '@/api/services/competitionAdminService';
import tournoiService from '@/api/services/tournoiService';
import { RegistrationRequestInput } from '@/data/models/CompetitionAdmin';
import { TournoiDisplay } from '@/data/models/Tournoi';
import { getPublicTournamentRegistrationPath, getTournamentSlug } from '@/lib/tournamentRoutes';
import { slugifyRouteSegment } from '@/lib/organizationRoutes';

const PublicTeamRegistration = () => {
  const { organizationSlug, tournoiSlug, tournoiId } = useParams<{
    organizationSlug?: string;
    tournoiSlug?: string;
    tournoiId?: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [tournament, setTournament] = useState<TournoiDisplay | null>(null);
  const [loadingTournament, setLoadingTournament] = useState(true);
  const [tournamentError, setTournamentError] = useState('');
  const [teamName, setTeamName] = useState('');
  const [city, setCity] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [licencedPlayer, setLicencedPlayer] = useState(true);
  const [licenceNo, setLicenceNo] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const resolveTournament = async () => {
      setLoadingTournament(true);
      setTournamentError('');
      try {
        const tournaments = tournoiId
          ? [await tournoiService.getTournoiById(tournoiId)]
          : await tournoiService.getAllTournois();
        const found = tournoiId
          ? tournaments[0]
          : tournaments.find((candidate) => {
              const candidateOrganizationSlug = slugifyRouteSegment(
                candidate.organization?.slug ?? candidate.organization?.name ?? '',
              );
              return candidateOrganizationSlug === organizationSlug
                && getTournamentSlug(candidate) === tournoiSlug;
            });
        if (!found) throw new Error('Tournoi introuvable.');
        if (!active) return;
        setTournament(found);
        const canonicalPath = getPublicTournamentRegistrationPath(found, []);
        if (location.pathname !== canonicalPath) {
          navigate(canonicalPath, { replace: true });
        }
      } catch (error) {
        if (active) {
          setTournamentError(error instanceof Error ? error.message : 'Impossible de charger le tournoi.');
        }
      } finally {
        if (active) setLoadingTournament(false);
      }
    };

    void resolveTournament();
    return () => {
      active = false;
    };
  }, [location.pathname, navigate, organizationSlug, tournoiId, tournoiSlug]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    if (!tournament) return;
    setLoading(true);
    const player: RegistrationRequestInput['players'][number] = licencedPlayer
      ? { hasLicence: true, licenceNo: licenceNo.trim() }
      : {
          hasLicence: false,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          birthDate,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        };
    try {
      await competitionAdminService.createPublicRegistration(tournament.id, {
        teamName: teamName.trim(),
        city: city.trim(),
        contactPhone: contactPhone.trim(),
        players: [player],
      });
      setSubmitted(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'La demande n’a pas pu être envoyée.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-6">
      <header>
        <h1 className="text-2xl font-bold">Inscrire une équipe</h1>
        <p className="mt-1 text-sm text-muted-foreground">La demande sera vérifiée par l’organisation du tournoi.</p>
      </header>
      {loadingTournament ? (
        <div className="flex min-h-48 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : tournamentError ? (
        <Card role="alert"><CardContent className="p-6 text-sm text-destructive">{tournamentError}</CardContent></Card>
      ) : null}
      {!loadingTournament && !tournamentError && tournament && (
        submitted ? (
        <Card>
          <CardContent className="flex items-start gap-3 p-6">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div><h2 className="font-semibold">Demande envoyée</h2><p className="text-sm text-muted-foreground">L’organisation examinera les informations transmises.</p></div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader><CardTitle>Informations de l’équipe</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={(event) => void submit(event)}>
              <Input value={teamName} onChange={(event) => setTeamName(event.target.value)} placeholder="Nom de l’équipe" required />
              <Input value={city} onChange={(event) => setCity(event.target.value)} placeholder="Ville" required />
              <Input value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} placeholder="Téléphone de contact" required />
              <div className="space-y-3 rounded-lg border p-4">
                <h2 className="font-medium">Joueur capitaine</h2>
                <select
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={licencedPlayer ? 'licensed' : 'new'}
                  onChange={(event) => setLicencedPlayer(event.target.value === 'licensed')}
                >
                  <option value="licensed">Joueur déjà licencié</option>
                  <option value="new">Nouvelle identité à vérifier</option>
                </select>
                {licencedPlayer ? (
                  <Input value={licenceNo} onChange={(event) => setLicenceNo(event.target.value)} placeholder="Numéro de licence" required />
                ) : (
                  <>
                    <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} placeholder="Prénom" required />
                    <Input value={lastName} onChange={(event) => setLastName(event.target.value)} placeholder="Nom" required />
                    <Input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} required />
                    <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Téléphone (facultatif)" />
                  </>
                )}
              </div>
              {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
              <Button disabled={loading}><Send className="mr-2 h-4 w-4" /> {loading ? 'Envoi…' : 'Envoyer la demande'}</Button>
            </form>
          </CardContent>
        </Card>
        )
      )}
    </main>
  );
};

export default PublicTeamRegistration;
