import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query';
import pouleService from '@/api/services/pouleService';
import { CreatePouleDTO, UpdatePouleDTO, PouleDisplay } from '@/data/models/Poule';

export const groupKeys = {
  all: ['groups'] as const,
  list: (tournoiId?: string) => [...groupKeys.all, 'list', tournoiId ?? 'all'] as const,
  detail: (id: string) => [...groupKeys.all, 'detail', id] as const,
};

export const usePoules = (tournoiId?: string): UseQueryResult<PouleDisplay[], Error> => {
  return useQuery<PouleDisplay[], Error, PouleDisplay[]>({
    queryKey: groupKeys.list(tournoiId),
    queryFn: () => pouleService.getAllPoules(tournoiId),
    staleTime: 1000 * 60 * 5,
    enabled: Boolean(tournoiId),
  });
};

export const useCreatePoule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePouleDTO) => pouleService.createPoule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
    },
  });
};

export const useUpdatePoule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdatePouleDTO) => pouleService.updatePoule(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
    },
  });
};

export const useDeletePoule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => pouleService.deletePoule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: groupKeys.list() });
    },
  });
};
