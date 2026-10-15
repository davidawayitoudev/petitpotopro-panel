import { useQueries } from '@tanstack/react-query';
import { Building2, Shield, Trophy, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import organizationService from '@/api/services/organizationService';
import tournoiService from '@/api/services/tournoiService';
import teamService from '@/api/services/teamService';
import userService from '@/api/services/userServices';

const PlatformDashboard = () => {
  const [organizations, tournaments, teams, users] = useQueries({
    queries: [
      { queryKey: ['platform-stats', 'organizations'], queryFn: () => organizationService.getAllOrganizations() },
      { queryKey: ['platform-stats', 'tournaments'], queryFn: () => tournoiService.getAllTournois() },
      { queryKey: ['platform-stats', 'teams'], queryFn: () => teamService.getAllTeams() },
      { queryKey: ['platform-stats', 'users'], queryFn: () => userService.getAllUsers() },
    ],
  });
  const queries = [organizations, tournaments, teams, users];
  const failedQuery = queries.find((query) => query.isError);
  const cards = [
    { title: 'Organisations', value: organizations.data?.length, icon: Building2 },
    { title: 'Tournois', value: tournaments.data?.length, icon: Trophy },
    { title: 'Équipes', value: teams.data?.length, icon: Shield },
    { title: 'Utilisateurs', value: users.data?.length, icon: Users },
  ];

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Tableau de bord global</h1>
          <p className="text-sm text-muted-foreground mt-1">Vue d’ensemble de la plateforme Petitpoto.</p>
        </div>
      </header>
      {failedQuery && (
        <p role="alert" className="text-sm text-destructive">
          Impossible de charger les statistiques : {failedQuery.error.message}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ title, value, icon: Icon }, index) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{title}</CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {queries[index].isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <p className="text-2xl font-bold">{value ?? '—'}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
};

export default PlatformDashboard;
