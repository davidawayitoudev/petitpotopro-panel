// pages/admin/TournamentDashboard.tsx
// Tableau de bord d'un tournoi. Toutes les stats sont isolées au tournoi actif.
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Trophy, Users, Swords, Grid3x3, ArrowLeft,
  TrendingUp, CircleDot, CalendarDays, ShieldCheck,
} from 'lucide-react';
import { useTournament } from '@/contexts/TournamentContext';
import { useTeams, usePlayers, useMatches, useReferees } from '@/hooks/useAdminQueries';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { TournoiDisplay } from '@/data/models/Tournoi';
import { MatchState } from '@/data/models/Match';

// ─── Stat card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  description?: string;
  loading?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, description, loading }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <div className="text-primary">{icon}</div>
    </CardHeader>
    <CardContent>
      {loading ? (
        <>
          <Skeleton className="h-8 w-16 mb-1" />
          <Skeleton className="h-3 w-24" />
        </>
      ) : (
        <>
          <p className="text-2xl font-bold">{value}</p>
          {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
        </>
      )}
    </CardContent>
  </Card>
);

// ─── Chip statut tournoi ─────────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  active:    { label: 'En cours',  variant: 'default' },
  upcoming:  { label: 'À venir',   variant: 'secondary' },
  finished:  { label: 'Terminé',   variant: 'outline' },
  draft:     { label: 'Brouillon', variant: 'outline' },
  cancelled: { label: 'Annulé',    variant: 'destructive' },
};

// ─── Component ───────────────────────────────────────────────────────────────

const TournamentDashboard: React.FC = () => {
  const { tournoiId } = useParams<{ tournoiId: string }>();
  const navigate = useNavigate();
  const { activeTournoi, tournois, selectTournoi } = useTournament();

  // Synchroniser le contexte avec le paramètre URL
  useEffect(() => {
    if (tournoiId && activeTournoi?.id !== tournoiId) {
      const found = tournois.find((t) => t.id === tournoiId);
      if (found) {
        selectTournoi(found);
      } else if (tournois.length > 0) {
        // Tournoi inaccessible → rediriger vers la sélection
        navigate('/admin/tournois', { replace: true });
      }
    }
  }, [tournoiId, activeTournoi, tournois, selectTournoi, navigate]);

  const currentTournoi: TournoiDisplay | null = activeTournoi?.id === tournoiId
    ? activeTournoi
    : (tournois.find((t) => t.id === tournoiId) ?? null);

  const { data: teams, isLoading: loadingTeams } = useTeams(tournoiId);
  const { data: players, isLoading: loadingPlayers } = usePlayers(tournoiId);
  const { data: matches, isLoading: loadingMatches } = useMatches(tournoiId);
  const { data: referees, isLoading: loadingReferees } = useReferees(tournoiId);

  const liveMatches = matches?.filter((match) => match.etat === MatchState.EN_COURS || match.isLive) ?? [];
  const upcomingMatches = matches?.filter((match) => match.etat === MatchState.A_VENIR) ?? [];
  const finishedMatches = matches?.filter((match) => match.etat === MatchState.TERMINER || match.isFinished) ?? [];
  const statusCfg = currentTournoi?.status ? statusConfig[currentTournoi.status] : null;

  return (
    <div className="space-y-6">
      {/* En-tête tournoi */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <Trophy className="h-7 w-7 text-primary" />
            <h1 className="text-2xl font-bold">
              {currentTournoi?.editionDisplay ?? currentTournoi?.name ?? 'Tableau de bord'}
            </h1>
            {statusCfg && (
              <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
            )}
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Statistiques et gestion du tournoi en cours
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/admin/tournois')}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Changer de tournoi
        </Button>
      </div>

      {/* Statistiques principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Équipes"
          value={teams?.length ?? 0}
          icon={<ShieldCheck className="h-5 w-5" />}
          description="inscrites au tournoi"
          loading={loadingTeams}
        />
        <StatCard
          title="Joueurs"
          value={players?.length ?? 0}
          icon={<Users className="h-5 w-5" />}
          description="inscrits"
          loading={loadingPlayers}
        />
        <StatCard
          title="Matchs"
          value={matches?.length ?? 0}
          icon={<Swords className="h-5 w-5" />}
          description={`${finishedMatches.length} terminé(s) · ${upcomingMatches.length} à venir`}
          loading={loadingMatches}
        />
        <StatCard
          title="Arbitres"
          value={referees?.length ?? 0}
          icon={<TrendingUp className="h-5 w-5" />}
          description="disponibles"
          loading={loadingReferees}
        />
      </div>

      {/* Activité récente */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Matchs en cours */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-2 pb-3">
            <CircleDot className="h-4 w-4 text-green-500" />
            <CardTitle className="text-sm font-medium">Matchs en cours</CardTitle>
            {liveMatches.length > 0 && (
              <Badge variant="default" className="ml-auto text-xs bg-green-500 hover:bg-green-600">
                {liveMatches.length} live
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            {loadingMatches ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <Skeleton key={i} className="h-12 w-full rounded" />)}
              </div>
            ) : liveMatches.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun match en cours
              </p>
            ) : (
              <div className="space-y-2">
                {liveMatches.slice(0, 5).map((match) => (
                  <div
                    key={match.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm"
                  >
                    <span className="font-medium truncate">
                      {match.homeName ?? '–'} vs {match.awayName ?? '–'}
                    </span>
                    <Badge variant="default" className="bg-green-500 hover:bg-green-600 shrink-0">
                      {match.scoreText}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Prochains matchs */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2 pb-3">
            <CalendarDays className="h-4 w-4 text-blue-500" />
            <CardTitle className="text-sm font-medium">Prochains matchs</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingMatches ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full rounded" />)}
              </div>
            ) : upcomingMatches.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun match planifié
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingMatches.slice(0, 5).map((match) => (
                  <div
                    key={match.id}
                    className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 text-sm"
                  >
                    <Grid3x3 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate">
                      {match.homeName ?? '–'} vs {match.awayName ?? '–'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Raccourcis rapides */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          Accès rapide
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Équipes', icon: ShieldCheck, path: 'equipes' },
            { label: 'Joueurs', icon: Users, path: 'joueurs' },
            { label: 'Matchs', icon: Swords, path: 'matchs' },
            { label: 'Poules', icon: Grid3x3, path: 'poules' },
            { label: 'Arbitres', icon: TrendingUp, path: 'arbitres' },
            { label: 'Infos', icon: CalendarDays, path: 'informations' },
          ].map(({ label, icon: Icon, path }) => (
            <Card
              key={path}
              className="cursor-pointer hover:border-primary/50 hover:bg-accent/50 transition-colors"
              onClick={() => navigate(`/admin/tournois/${tournoiId}/${path}`)}
            >
              <CardContent className="flex flex-col items-center justify-center p-4 gap-2">
                <Icon className="h-6 w-6 text-primary" />
                <span className="text-xs font-medium text-center">{label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TournamentDashboard;
