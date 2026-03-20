import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import betService from '@/api/services/betService';
import { CreateBetDTO, UpdateBetDTO } from '@/data/models/Bet';

export const betKeys = {
    all: ['bets'] as const,
    lists: () => [...betKeys.all, 'list'] as const,
    list: (filters: any) => [...betKeys.lists(), filters] as const,
    details: () => [...betKeys.all, 'detail'] as const,
    detail: (id: string) => [...betKeys.details(), id] as const,
    byMatch: (matchId: string) => [...betKeys.all, 'match', matchId] as const,
    byCompetition: (compId: string) => [...betKeys.all, 'competition', compId] as const,
};

export const useAllBets = () => {
    return useQuery({
        queryKey: betKeys.lists(),
        queryFn: () => betService.getAllBets(),
    });
};

export const useBet = (id: string) => {
    return useQuery({
        queryKey: betKeys.detail(id),
        queryFn: () => betService.getBetById(id),
        enabled: !!id,
    });
};

export const useBetsByMatch = (matchId: string) => {
    return useQuery({
        queryKey: betKeys.byMatch(matchId),
        queryFn: () => betService.getBetsByMatch(matchId),
        enabled: !!matchId,
    });
};

export const useCreateBet = () => {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: (data: CreateBetDTO) => betService.createBet(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: betKeys.lists() });
        },
    });
};

export const useUpdateBet = () => {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: (data: UpdateBetDTO) => betService.updateBet(data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: betKeys.detail(variables.id) });
            queryClient.invalidateQueries({ queryKey: betKeys.lists() });
        },
    });
};

export const useSetBetState = () => {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: (id: string) => betService.setBetState(id),
        onSuccess: (_, id) => {
            queryClient.invalidateQueries({ queryKey: betKeys.detail(id) });
            queryClient.invalidateQueries({ queryKey: betKeys.lists() });
        },
    });
};

export const useDeleteBet = () => {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: (id: string) => betService.deleteBet(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: betKeys.lists() });
        },
    });
};