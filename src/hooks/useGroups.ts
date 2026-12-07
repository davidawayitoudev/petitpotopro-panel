import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query';
import pouleService from '@/api/services/pouleService';
import tournamentPlanningService from '@/api/services/tournamentPlanningService';
import { CreatePouleDTO, UpdatePouleDTO, PouleDisplay } from '@/data/models/Poule';

export const groupKeys = {
  all: ['groups'] as const,
  list: (organizationId?: string, tournoiId?: string) =>
    [...groupKeys.all, 'list', organizationId ?? 'unselected-organization', tournoiId ?? 'all'] as const,
  detail: (id: string) => [...groupKeys.all, 'detail', id] as const,
};

export const usePoules = (
  tournoiId?: string,
  organizationId?: string,
): UseQueryResult<PouleDisplay[], Error> => {
  return useQuery<PouleDisplay[], Error, PouleDisplay[]>({
    queryKey: groupKeys.list(organizationId, tournoiId),
    queryFn: () => pouleService.getAllPoules(tournoiId!),
    staleTime: 1000 * 60 * 5,
    enabled: Boolean(tournoiId),
  });
};

export const useCreatePoule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ organizationId, tournoiId, data }: {
      organizationId: string;
      tournoiId: string;
      data: CreatePouleDTO;
    }) => pouleService.createOrganizationTournamentPoule(organizationId, tournoiId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...groupKeys.all, 'list'] });
    },
  });
};

export const useUpdatePoule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ organizationId, tournoiId, data }: {
      organizationId: string;
      tournoiId: string;
      data: UpdatePouleDTO;
    }) => pouleService.updateOrganizationTournamentPoule(organizationId, tournoiId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...groupKeys.all, 'list'] });
    },
  });
};

export const useDeletePoule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ organizationId, tournoiId, pouleId }: {
      organizationId: string;
      tournoiId: string;
      pouleId: string;
    }) => pouleService.deleteOrganizationTournamentPoule(organizationId, tournoiId, pouleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...groupKeys.all, 'list'] });
    },
  });
};

export const useGenerateTournamentGroups = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tournamentId: string) => tournamentPlanningService.generateGroups(tournamentId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [...groupKeys.all, 'list'] }),
  });
};

export const useGenerateTournamentMatches = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tournamentId: string) => tournamentPlanningService.generateMatches(tournamentId),
    onSuccess: async (_data, tournamentId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...groupKeys.all, 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['matches'] }),
      ]);
    },
  });
};
