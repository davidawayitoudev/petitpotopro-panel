// components/admin/TournamentSelector.tsx
// Sélecteur de tournoi actif dans la navigation admin
import React, { useState } from 'react';
import { ChevronsUpDown, Trophy, PlusCircle, CheckCheck, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTournament } from '@/contexts/TournamentContext';
import { getOrganizationPath } from '@/lib/organizationRoutes';
import { getTournamentPath } from '@/lib/tournamentRoutes';
import { TournoiDisplay } from '@/data/models/Tournoi';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface TournamentSelectorProps {
  collapsed?: boolean;
}

const statusColors: Record<string, string> = {
  active: 'bg-green-500',
  upcoming: 'bg-blue-500',
  finished: 'bg-gray-500',
  draft: 'bg-yellow-500',
  cancelled: 'bg-red-500',
};

const statusLabels: Record<string, string> = {
  active: 'En cours',
  upcoming: 'À venir',
  finished: 'Terminé',
  draft: 'Brouillon',
  cancelled: 'Annulé',
};

export const TournamentSelector: React.FC<TournamentSelectorProps> = ({ collapsed = false }) => {
  const {
    activeOrganization,
    activeTournoi,
    organizations,
    tournois,
    loadingTournois,
    selectTournoi,
    refreshTournois,
    error,
  } = useTournament();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleSelect = (tournoi: TournoiDisplay) => {
    selectTournoi(tournoi);
    setOpen(false);
    navigate(getTournamentPath(tournoi, organizations, 'dashboard', activeOrganization));
  };

  const handleCreate = () => {
    setOpen(false);
    navigate(activeOrganization ? getOrganizationPath(activeOrganization) : '/admin/organisations');
  };

  if (loadingTournois) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 animate-pulse">
        <Trophy className="h-4 w-4 text-muted-foreground shrink-0" />
        {!collapsed && (
          <div className="h-3 w-24 bg-muted-foreground/30 rounded" />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1">
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={collapsed ? 'icon' : 'sm'}
          className={cn(
            'w-full justify-between border border-border/50 bg-background/60 hover:bg-accent',
            collapsed ? 'h-9 w-9 p-0' : 'h-9 px-3',
          )}
          title={collapsed ? (activeTournoi?.name ?? 'Sélectionner un tournoi') : undefined}
        >
          {collapsed ? (
            <Trophy className="h-4 w-4 text-primary" />
          ) : (
            <>
              <div className="flex items-center gap-2 truncate">
                <Trophy className="h-4 w-4 text-primary shrink-0" />
                <span className="truncate text-sm font-medium">
                  {activeTournoi ? activeTournoi.editionDisplay ?? activeTournoi.name : 'Choisir un tournoi'}
                </span>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 opacity-50 shrink-0" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-[260px]" sideOffset={6}>
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Tournois accessibles
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {tournois.length === 0 ? (
          <div className="px-3 py-4 text-center text-sm text-muted-foreground">
            Aucun tournoi disponible
          </div>
        ) : (
          tournois.map((tournoi) => {
            const isActive = activeTournoi?.id === tournoi.id;
            const statusColor = tournoi.status ? (statusColors[tournoi.status] ?? 'bg-gray-400') : null;
            const statusLabel = tournoi.status ? (statusLabels[tournoi.status] ?? tournoi.status) : null;

            return (
              <DropdownMenuItem
                key={tournoi.id}
                className={cn('flex items-start gap-2 cursor-pointer py-2', isActive && 'bg-accent')}
                onSelect={() => handleSelect(tournoi)}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {isActive ? (
                    <CheckCheck className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <Trophy className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {tournoi.editionDisplay ?? tournoi.name}
                    </p>
                    {statusLabel && statusColor && (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', statusColor)} />
                        <span className="text-xs text-muted-foreground">{statusLabel}</span>
                      </div>
                    )}
                  </div>
                </div>
                {isActive && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
                    Actif
                  </Badge>
                )}
              </DropdownMenuItem>
            );
          })
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="flex items-center gap-2 text-primary cursor-pointer"
          onSelect={handleCreate}
        >
          <PlusCircle className="h-4 w-4" />
          <span className="text-sm">Créer un tournoi</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    {error && (
      <div className="flex items-center justify-between gap-2 px-2 text-[11px] text-destructive" role="alert">
        <span className="truncate">{error}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          title="Réessayer le chargement des tournois"
          onClick={() => void refreshTournois()}
        >
          <RefreshCw className="h-3 w-3" />
        </Button>
      </div>
    )}
    </div>
  );
};
