import { FormEvent, useState } from 'react';
import axios from 'axios';
import { BadgeCheck, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import competitionAdminService from '@/api/services/competitionAdminService';
import { PlayerLookupResult, PublicLicenceResult } from '@/data/models/CompetitionAdmin';

const LicenceLookup = () => {
  const [licence, setLicence] = useState('');
  const [player, setPlayer] = useState<PlayerLookupResult | null>(null);
  const [verified, setVerified] = useState<PublicLicenceResult | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const search = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPlayer(null);
    setVerified(null);
    setErrorMessage('');
    setLoading(true);
    try {
      const publicResult = await competitionAdminService.verifyPublicLicence(licence.trim());
      const playerResult = publicResult.type === 'joueur'
        ? await competitionAdminService.lookupPlayerLicence(licence.trim())
        : null;
      setPlayer(playerResult);
      setVerified(publicResult);
    } catch (error) {
      setErrorMessage(
        axios.isAxiosError(error) && [400, 404].includes(error.response?.status ?? 0)
          ? 'Aucun joueur avec ce numéro de licence disponible.'
          : error instanceof Error ? error.message : 'La recherche de licence a échoué.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Vérifier une licence</h1>
        <p className="mt-1 text-sm text-muted-foreground">Recherche publique d’une licence joueur ou équipe.</p>
      </header>
      <Card>
        <CardHeader><CardTitle>Recherche par numéro de licence</CardTitle></CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(event) => void search(event)}>
            <Input value={licence} onChange={(event) => setLicence(event.target.value)} placeholder="Ex. PP-100000X" required />
            <Button disabled={loading}><Search className="mr-2 h-4 w-4" /> {loading ? 'Recherche…' : 'Rechercher'}</Button>
          </form>
        </CardContent>
      </Card>
      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
      {verified && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> Résultat officiel</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="font-semibold">
              {player
                ? [player.firstName, player.lastName ?? player.lastNameInitial].filter(Boolean).join(' ')
                : verified.name}
            </p>
            <p>Type : {verified.type}</p>
            <p className="flex items-center gap-2">
              Statut : <span className="font-medium">{verified.status === 'active' ? 'Active' : 'Suspendue'}</span>
              {verified.status === 'active' && <BadgeCheck className="h-4 w-4 text-emerald-600" />}
            </p>
            {verified.photo && <img src={verified.photo} alt="" className="mt-2 h-16 w-16 rounded-full object-cover" />}
          </CardContent>
        </Card>
      )}
    </section>
  );
};

export default LicenceLookup;
