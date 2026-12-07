// pages/admin/TournamentGate.tsx
// Écran intermédiaire affiché si aucun tournoi n'est sélectionné.
// Redirige automatiquement si un tournoi actif existe déjà.
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, PlusCircle, RefreshCw, Building2 } from 'lucide-react';
import { useTournament } from '@/contexts/TournamentContext';
import { getOrganizationPath } from '@/lib/organizationRoutes';
import { getTournamentPath } from '@/lib/tournamentRoutes';
import { TournoiDisplay } from '@/data/models/Tournoi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const statusLabels: Record<string, string> = {
  active: 'En cours',
  upcoming: 'À venir',
  finished: 'Terminé',
  draft: 'Brouillon',
  cancelled: 'Annulé',
};

const statusVariants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  active: 'default',
  upcoming: 'secondary',
  finished: 'outline',
  draft: 'outline',
  cancelled: 'destructive',
};

const TournamentGate: React.FC = () => {
  const {
    activeOrganization,
    activeTournoi,
    tournois,
    organizations,
    loadingTournois,
    selectTournoi,
    refreshTournois,
    error,
  } = useTournament();
  const navigate = useNavigate();

  // Redirection automatique si un tournoi actif est déjà défini
  useEffect(() => {
    if (activeTournoi && !loadingTournois) {
      navigate(getTournamentPath(activeTournoi, organizations, 'dashboard', activeOrganization), { replace: true });
    }
  }, [activeOrganization, activeTournoi, loadingTournois, navigate, organizations]);

  const handleSelect = (tournoi: TournoiDisplay) => {
    selectTournoi(tournoi);
    navigate(getTournamentPath(tournoi, organizations, 'dashboard', activeOrganization));
  };

  const handleCreateOrg = () => {
    navigate(activeOrganization ? getOrganizationPath(activeOrganization) : '/admin/organisations');
  };

  if (loadingTournois) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-4 max-w-sm w-full">
          <Skeleton className="h-12 w-12 rounded-full mx-auto" />
          <Skeleton className="h-5 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
          <div className="space-y-2 mt-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full mx-4">
          <CardHeader className="text-center">
            <CardTitle>Impossible de charger les tournois</CardTitle>
            <CardDescription role="alert">{error}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full" onClick={() => void refreshTournois()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Réessayer
            </Button>
            <Button variant="outline" className="w-full" onClick={handleCreateOrg}>
              <Building2 className="h-4 w-4 mr-2" />
              Gérer l’organisation
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (tournois.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full mx-4">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-4 rounded-full bg-muted">
                <Trophy className="h-10 w-10 text-muted-foreground" />
              </div>
            </div>
            <CardTitle>Aucun tournoi disponible</CardTitle>
            <CardDescription>
              {activeOrganization
                ? `L’organisation ${activeOrganization.name} n’a pas encore de tournoi.`
                : "Vous n’avez pas encore sélectionné d’organisation."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full" onClick={handleCreateOrg}>
              <Building2 className="h-4 w-4 mr-2" />
              {activeOrganization ? 'Créer un tournoi' : 'Gérer les organisations'}
            </Button>
            <Button variant="outline" className="w-full" onClick={() => refreshTournois()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualiser
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="max-w-lg w-full mx-4 space-y-6">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-full bg-primary/10">
              <Trophy className="h-10 w-10 text-primary" />
            </div>
          </div>
          <h1 className="text-2xl font-bold">Sélectionner un tournoi</h1>
          <p className="text-muted-foreground mt-1">
            Choisissez le tournoi que vous souhaitez administrer.
          </p>
        </div>

        <div className="space-y-2">
          {tournois.map((tournoi) => (
            <Card
              key={tournoi.id}
              className="cursor-pointer hover:border-primary/50 hover:bg-accent/50 transition-colors"
              onClick={() => handleSelect(tournoi)}
            >
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Trophy className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{tournoi.name}</p>
                    {tournoi.editionName && (
                      <p className="text-xs text-muted-foreground">{tournoi.editionName}</p>
                    )}
                  </div>
                </div>
                {tournoi.status && (
                  <Badge variant={statusVariants[tournoi.status] ?? 'outline'}>
                    {statusLabels[tournoi.status] ?? tournoi.status}
                  </Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <Button variant="ghost" className="w-full text-primary" onClick={handleCreateOrg}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Créer un nouveau tournoi
        </Button>
      </div>
    </div>
  );
};

export default TournamentGate;
