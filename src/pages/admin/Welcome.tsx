import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Loader2, Trophy } from 'lucide-react';
import { useTournament } from '@/contexts/TournamentContext';
import { getOrganizationPath } from '@/lib/organizationRoutes';
import { getTournamentPath } from '@/lib/tournamentRoutes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const Welcome = () => {
  const navigate = useNavigate();
  const {
    activeOrganization,
    activeTournoi,
    loadingOrganizations,
    loadingTournois,
    organizations,
    selectOrganization,
    hasNoTournois,
    error,
  } = useTournament();

  useEffect(() => {
    if (!activeTournoi || loadingTournois) return undefined;
    const timer = window.setTimeout(() => {
      navigate(getTournamentPath(activeTournoi, organizations, 'dashboard', activeOrganization), { replace: true });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [activeOrganization, activeTournoi, loadingTournois, navigate, organizations]);

  if (error && !loadingOrganizations && !loadingTournois) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Impossible de charger votre espace</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  if (loadingOrganizations || loadingTournois || activeTournoi) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
        <Loader2 className="h-9 w-9 animate-spin text-primary" />
        <div>
          <h1 className="text-xl font-semibold">
            Bonjour{activeOrganization ? ` ${activeOrganization.name}` : ''}, bienvenue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Préparation de votre espace tournoi…</p>
        </div>
      </main>
    );
  }

  if (!activeOrganization) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <Building2 className="h-8 w-8 text-primary mb-2" />
            <CardTitle>{organizations.length ? 'Choisir une organisation' : 'Organisation introuvable'}</CardTitle>
            <CardDescription>
              {organizations.length
                ? 'Choisissez l’organisation à administrer avec votre compte.'
                : 'Votre compte n’est associé à aucune organisation accessible.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {organizations.length ? (
              <select
                aria-label="Choisir une organisation"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                value=""
                onChange={(event) => {
                  const organization = organizations.find((item) => item.id === event.target.value);
                  if (organization) selectOrganization(organization);
                }}
              >
                <option value="" disabled>Sélectionner une organisation</option>
                {organizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>{organization.name}</option>
                ))}
              </select>
            ) : (
              <Button variant="outline" onClick={() => navigate('/login')}>Retour à la connexion</Button>
            )}
          </CardContent>
        </Card>
      </main>
    );
  }

  if (hasNoTournois) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <Trophy className="h-8 w-8 text-primary mb-2" />
            <CardTitle>Bonjour {activeOrganization.name}, bienvenue</CardTitle>
            <CardDescription>Votre organisation n’a pas encore de tournoi.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate(getOrganizationPath(activeOrganization))}>
              Créer un tournoi
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return null;
};

export default Welcome;
