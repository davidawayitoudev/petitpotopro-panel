import { useState } from 'react';
import { Ban, CheckCircle2, Loader2, Pencil, Search, Trash2 } from 'lucide-react';
import { useAllTeams } from '@/hooks/useAdminQueries';
import { Player } from '@/data/models/Player';
import { TeamDisplay } from '@/data/models/Team';
import teamService from '@/api/services/teamService';
import { Button } from '@/components/ui/button';
import { TeamAvatar } from '@/components/TeamAvatar';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useClientPagination } from '@/hooks/useClientPagination';
import ClientPagination from '@/components/ui/ClientPagination';
import EditTeamModal from '@/pages/admin/components/teams/EditTeamModal';
import DeleteTeamModal from '@/pages/admin/components/teams/DeleteTeamModal';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

type TeamRelations = TeamDisplay & {
  logo_url?: string | null;
  logoUrl?: string | null;
  joueurs?: Player[];
};

const PlatformTeams = () => {
  const [editingTeam, setEditingTeam] = useState<TeamDisplay | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<TeamDisplay | null>(null);
  const [stateTeam, setStateTeam] = useState<TeamDisplay | null>(null);
  const [updatingState, setUpdatingState] = useState(false);
  const [search, setSearch] = useState('');
  const teamsQuery = useAllTeams();
  const teams = teamsQuery.data ?? [];
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredTeams = teams.filter((team) =>
    [team.name, team.coach, team.commune].some((value) =>
      value?.toLocaleLowerCase().includes(normalizedSearch),
    ),
  );
  const pagination = useClientPagination(filteredTeams, search);
  const paginatedTeams = pagination.paginatedItems;

  const handleUpdateTeam = async (team: TeamDisplay, formData: FormData) => {
    try {
      await teamService.updateTeam(team.id, formData);
      toast.success('Équipe modifiée avec succès');
      setEditingTeam(null);
      await teamsQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la modification de l'équipe");
      throw error;
    }
  };

  const handleDeleteTeam = async () => {
    if (!deletingTeam) return;
    try {
      await teamService.deleteTeam(deletingTeam.id);
      toast.success('Équipe supprimée avec succès');
      setDeletingTeam(null);
      await teamsQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la suppression de l'équipe");
      throw error;
    }
  };

  const handleToggleTeamState = async () => {
    if (!stateTeam) return;
    setUpdatingState(true);
    try {
      await teamService.toggleTeamState(stateTeam.id);
      toast.success(stateTeam.deletedAt ? 'Équipe réactivée' : 'Équipe suspendue');
      setStateTeam(null);
      await teamsQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors du changement d'état de l'équipe");
    } finally {
      setUpdatingState(false);
    }
  };

  const isLoading = teamsQuery.isLoading;
  if (isLoading) return <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-16 w-full" />)}</div>;

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold">Toutes les équipes</h1>
        <p className="mt-1 text-sm text-muted-foreground">{teams.length} équipe{teams.length === 1 ? '' : 's'} sur la plateforme.</p>
      </header>
      {teamsQuery.error && (
        <p role="alert" className="text-sm text-destructive">
          {teamsQuery.error.message}
        </p>
      )}
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Rechercher une équipe"
          className="pl-9"
          placeholder="Rechercher une équipe…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {teamsQuery.isError ? (
        <div role="alert" className="rounded-xl border border-red-100 bg-white p-8 text-center text-sm text-red-600 shadow-sm">
          {teamsQuery.error.message}
        </div>
      ) : (
        teams.length === 0 ? (
          <div className="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <h3 className="mb-2 text-lg font-semibold text-gray-900">Aucune équipe</h3>
            <p className="text-sm text-gray-500">Aucune équipe n'est enregistrée.</p>
          </div>
        ) : (
          filteredTeams.length === 0 ? (
            <div className="rounded-xl border border-gray-100 bg-white p-12 text-center shadow-sm">
              <h3 className="mb-2 text-lg font-semibold text-gray-900">Aucune équipe trouvée</h3>
              <p className="text-sm text-gray-500">Aucune équipe ne correspond à « {search} ».</p>
            </div>
          ) : (
          <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Équipe</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Entraîneur</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">Commune</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">Joueurs</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedTeams.map((team) => {
                      const related = team as TeamRelations;
                      const suspended = Boolean(team.deletedAt);
                      const playerCount = related.joueurs?.length ?? team.players?.length ?? 0;

                      return (
                        <tr key={team.id} className="transition-colors hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <TeamAvatar
                                logoUrl={related.logo || related.logo_url || related.logoUrl}
                                name={team.name}
                                size="h-10 w-10 shrink-0"
                                textSize="text-sm"
                                gradient="from-[hsl(var(--primary))]/10 to-[hsl(var(--primary-hover))]/10"
                                className="border-gray-200 text-[hsl(var(--primary))]"
                              />
                              <p className="font-semibold text-gray-900">{team.name}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-700">{team.coach || '—'}</td>
                          <td className="px-4 py-3 text-gray-700">{team.commune || '—'}</td>
                          <td className="px-4 py-3 text-center tabular-nums text-gray-700">{playerCount}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setStateTeam(team)}
                              >
                                {suspended ? <CheckCircle2 className="mr-1.5 h-4 w-4" /> : <Ban className="mr-1.5 h-4 w-4" />}
                                {suspended ? 'Réactiver' : 'Suspendre'}
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingTeam(team)}>
                                <Pencil className="mr-1.5 h-4 w-4" />
                                Modifier
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => setDeletingTeam(team)}>
                                <Trash2 className="mr-1.5 h-4 w-4" />
                                Supprimer
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
            </div>
          </div>
          )
        )
      )}
      <AlertDialog open={Boolean(stateTeam)} onOpenChange={(open) => { if (!open && !updatingState) setStateTeam(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{stateTeam?.deletedAt ? "Réactiver l'équipe ?" : "Suspendre l'équipe ?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {stateTeam?.deletedAt
                ? `L'équipe « ${stateTeam.name} » pourra de nouveau participer.`
                : `L'équipe « ${stateTeam?.name} » sera bloquée jusqu'à sa réactivation.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingState}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => { event.preventDefault(); void handleToggleTeamState(); }}
              disabled={updatingState}
              className={stateTeam?.deletedAt ? '' : 'bg-destructive text-destructive-foreground hover:bg-destructive/90'}
            >
              {updatingState && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {stateTeam?.deletedAt ? 'Réactiver' : 'Suspendre'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {editingTeam && (
        <EditTeamModal
          isOpen
          onClose={() => setEditingTeam(null)}
          onSubmit={(formData) => handleUpdateTeam(editingTeam, formData)}
          team={editingTeam}
        />
      )}
      {deletingTeam && (
        <DeleteTeamModal
          isOpen
          onClose={() => setDeletingTeam(null)}
          onConfirm={handleDeleteTeam}
          team={deletingTeam}
        />
      )}
      {pagination.totalPages > 1 && (
        <ClientPagination
          page={pagination.page}
          total={pagination.total}
          totalPages={pagination.totalPages}
          firstItem={pagination.firstItem}
          lastItem={pagination.lastItem}
          itemLabel="équipes"
          onPageChange={pagination.setPage}
        />
      )}
    </section>
  );
};

export default PlatformTeams;
