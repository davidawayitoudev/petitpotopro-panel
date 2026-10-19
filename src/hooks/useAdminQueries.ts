import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query';
import adminService from '@/api/services/adminService';
import userService from '@/api/services/userServices';
import teamService from '@/api/services/teamService';
import playerService from '@/api/services/playerService';
import refereeService from '@/api/services/refereeService';
import transactionService from '@/api/services/transactionService';
import couponService from '@/api/services/couponService';
import tournoiCouponService from '@/api/services/tournoiCouponService';
import matchService from '@/api/services/matchService';
import infoService from '@/api/services/infoService';
import ticketService from '@/api/services/ticketService';
import tournoiService from '@/api/services/tournoiService';
import tournoiBetService from '@/api/services/tournoiBetService';
import mvpService from '@/api/services/mvpService';
import reportService from '@/api/services/reportService';
import organizationService from '@/api/services/organizationService';
import { AdminDisplay } from '@/data/models/Admin';
import { UserDisplay } from '@/data/models/User';
import { TeamDisplay } from '@/data/models/Team';
import { PlayerDisplay } from '@/data/models/Player';
import { RefereeDisplay } from '@/data/models/referee';
import { TransactionDisplay } from '@/data/models/Transaction';
import { CouponDisplay } from '@/data/models/Coupon';
import { TournoiCouponDisplay } from '@/data/models/TournoiCoupon';
import { MatchDisplay } from '@/data/models/Match';
import { InfoDisplay } from '@/data/models/Info';
import { TicketDisplay } from '@/data/models/Ticket';
import { CreateTournoiDTO, TournoiDisplay, UpdateTournoiDTO } from '@/data/models/Tournoi';
import { ReportDisplay } from '@/data/models/Report';
import { AddOrganizationMemberInput, CreateOrganizationDTO, Organization } from '@/data/models/Organization';
import { PaginationQuery } from '@/data/models/Pagination';
import { OrganizationRanking, PaginatedResponse } from '@/data/models/Pagination';

// ─── Utilitaire interne ───────────────────────────────────────────────────────

const useAdminQuery = <T>(queryKey: readonly unknown[], queryFn: () => Promise<T>) =>
  useQuery<T, Error>({ queryKey, queryFn });

// ─── Hooks sans contexte de tournoi (globaux) ─────────────────────────────────

export const useAdmins = (): UseQueryResult<AdminDisplay[], Error> =>
  useAdminQuery(['admins'], () => adminService.getAllAdmins());

export const useUsers = (): UseQueryResult<UserDisplay[], Error> =>
  useAdminQuery(['users'], () => userService.getAllUsers());

export const useTransactions = (): UseQueryResult<TransactionDisplay[], Error> =>
  useAdminQuery(['transactions'], () => transactionService.getAllTransactions());

export const useCoupons = (
  organizationId?: string,
  enabled = true,
  tournoiId?: string,
): UseQueryResult<CouponDisplay[], Error> =>
  useQuery({
    queryKey: ['coupons', organizationId ?? 'platform', tournoiId ?? 'all-tournaments'],
    queryFn: () => organizationId
      ? couponService.getCouponsByOrganization(organizationId, tournoiId)
      : couponService.getAllCoupons(tournoiId),
    enabled: enabled && (Boolean(organizationId) || organizationId === undefined),
  });

export const useTournoiCoupons = (
  organizationId?: string,
  enabled = true,
  tournoiId?: string,
): UseQueryResult<TournoiCouponDisplay[], Error> =>
  useQuery({
    queryKey: ['tournoiCoupons', organizationId ?? 'platform', tournoiId ?? 'all-tournaments'],
    queryFn: () => organizationId
      ? tournoiCouponService.getTournoiCouponsByOrganization(organizationId, tournoiId)
      : tournoiCouponService.getAllTournoiCoupons(tournoiId),
    enabled: enabled && (Boolean(organizationId) || organizationId === undefined),
  });

export const useTickets = (): UseQueryResult<TicketDisplay[], Error> =>
  useAdminQuery(['tickets'], () => ticketService.getAllTickets());

export const useAllTeams = (): UseQueryResult<TeamDisplay[], Error> =>
  useAdminQuery(['teams', 'all-platform'], () => teamService.getAllTeams());

export const usePaginatedTransactions = (query: PaginationQuery) =>
  useQuery({
    queryKey: ['transactions', 'page', query],
    queryFn: () => transactionService.getTransactionsPage(query),
  });

export const usePaginatedTickets = (query: PaginationQuery) =>
  useQuery({
    queryKey: ['tickets', 'page', query],
    queryFn: () => ticketService.getTicketsPage(query),
  });

export const usePaginatedTeams = (query: PaginationQuery) =>
  useQuery({
    queryKey: ['platform-teams', query],
    queryFn: () => teamService.getAllTeamsPage(query),
  });

export const usePaginatedCoupons = (
  query: PaginationQuery,
  organizationId?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: ['coupons', 'page', organizationId ?? 'platform', query],
    queryFn: () => organizationId
      ? couponService.getOrganizationCouponsPage(organizationId, query)
      : couponService.getCouponsPage(query),
    enabled: enabled && (Boolean(organizationId) || organizationId === undefined),
  });

export const usePaginatedTournoiCoupons = (
  query: PaginationQuery,
  organizationId?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: ['tournoiCoupons', 'page', organizationId ?? 'platform', query],
    queryFn: () => organizationId
      ? tournoiCouponService.getOrganizationTournoiCouponsPage(organizationId, query)
      : tournoiCouponService.getTournoiCouponsPage(query),
    enabled: enabled && (Boolean(organizationId) || organizationId === undefined),
  });

export const useOrganizationRanking = (
  query: PaginationQuery,
): UseQueryResult<PaginatedResponse<OrganizationRanking>, Error> =>
  useQuery({
    queryKey: ['organization-ranking', query],
    queryFn: () => organizationService.getOrganizationRanking(query),
  });

export const useReport = (): UseQueryResult<ReportDisplay, Error> =>
  useAdminQuery(['report'], () => reportService.getReport());

// ─── Tournois ─────────────────────────────────────────────────────────────────

export const useTournois = (enabled = true): UseQueryResult<TournoiDisplay[], Error> =>
  useQuery({
    queryKey: ['tournois'],
    queryFn: () => tournoiService.getAllTournois(),
    enabled,
  });

export const useMyTournois = (): UseQueryResult<TournoiDisplay[], Error> =>
  useAdminQuery(['my-tournois'], () => tournoiService.getMyTournois());

export const useTournoiById = (tournoiId: string | undefined): UseQueryResult<TournoiDisplay | null, Error> =>
  useQuery({
    queryKey: ['tournoi', tournoiId],
    queryFn: () => (tournoiId ? tournoiService.getTournoiById(tournoiId) : Promise.resolve(null)),
    enabled: Boolean(tournoiId),
  });

export const useTournoiBets = () =>
  useAdminQuery(['tournoiBets'], () => tournoiBetService.getAllTournoiBets());

export const useMVPs = () =>
  useAdminQuery(['mvps'], () => mvpService.getAllMVPs());

// ─── Hooks filtrés par tournoi ────────────────────────────────────────────────

/**
 * Récupère les équipes du tournoi actif.
 * N'effectue aucun appel tant qu'aucun tournoi n'est sélectionné.
 */
export const useTeams = (tournoiId?: string): UseQueryResult<TeamDisplay[], Error> =>
  useQuery({
    queryKey: ['teams', tournoiId ?? 'unselected'],
    queryFn: () => teamService.getTeamsByTournoi(tournoiId!),
    enabled: Boolean(tournoiId),
  });

/**
 * Récupère les joueurs du tournoi actif.
 */
export const usePlayers = (tournoiId?: string, platformWide = false): UseQueryResult<PlayerDisplay[], Error> =>
  useQuery({
    queryKey: ['players', platformWide ? 'all-platform' : tournoiId ?? 'unselected'],
    queryFn: () => platformWide ? playerService.getAllPlayers() : playerService.getPlayersByTournoi(tournoiId!),
    enabled: platformWide || Boolean(tournoiId),
  });

/**
 * Récupère les matchs du tournoi actif.
 */
export const useMatches = (tournoiId?: string): UseQueryResult<MatchDisplay[], Error> =>
  useQuery({
    queryKey: ['matches', tournoiId ?? 'unselected'],
    queryFn: () => matchService.getAllMatches(tournoiId),
    enabled: Boolean(tournoiId),
  });

/**
 * Récupère les arbitres (optionnellement filtrés par tournoi).
 */
export const useReferees = (tournoiId?: string): UseQueryResult<RefereeDisplay[], Error> =>
  useQuery({
    queryKey: ['referees', tournoiId ?? 'unselected'],
    queryFn: () => refereeService.getAllReferees(tournoiId),
    enabled: Boolean(tournoiId),
  });

/**
 * Récupère les informations du tournoi actif.
 */
export const useInformations = (tournoiId?: string): UseQueryResult<InfoDisplay[], Error> =>
  useQuery({
    queryKey: ['informations', tournoiId ?? 'unselected'],
    queryFn: () => infoService.getAllInfos(tournoiId),
    enabled: Boolean(tournoiId),
  });

// ─── Membres du tournoi ───────────────────────────────────────────────────────

export const useTournamentMembers = (tournoiId: string | undefined) =>
  useQuery({
    queryKey: ['tournamentMembers', tournoiId],
    queryFn: () => (tournoiId ? tournoiService.getTournamentMembers(tournoiId) : Promise.resolve([])),
    enabled: Boolean(tournoiId),
  });

// ─── Organisations ────────────────────────────────────────────────────────────

export const useOrganizations = (enabled = true): UseQueryResult<Organization[], Error> =>
  useQuery({
    queryKey: ['organizations'],
    queryFn: () => organizationService.getAllOrganizations(),
    enabled,
  });

export const useMyOrganizations = (enabled = true): UseQueryResult<Organization[], Error> =>
  useQuery({
    queryKey: ['my-organizations'],
    queryFn: () => organizationService.getMyOrganizations(),
    enabled,
  });

export const useOrganizationById = (orgId: string | undefined) =>
  useQuery({
    queryKey: ['organization', orgId],
    queryFn: () => (orgId ? organizationService.getOrganizationById(orgId) : Promise.resolve(null)),
    enabled: Boolean(orgId),
  });

export const useOrganizationMembers = (orgId: string | undefined) =>
  useQuery({
    queryKey: ['organizationMembers', orgId],
    queryFn: () => (orgId ? organizationService.getOrganizationMembers(orgId) : Promise.resolve([])),
    enabled: Boolean(orgId),
  });

export const useOrganizationTournois = (orgId: string | undefined) =>
  useQuery({
    queryKey: ['organizationTournois', orgId],
    queryFn: () => (orgId ? organizationService.getOrganizationTournois(orgId) : Promise.resolve([])),
    enabled: Boolean(orgId),
  });

export const useOrganizationBalance = (orgId: string | undefined) =>
  useQuery({
    queryKey: ['organizationBalance', orgId],
    queryFn: () => (orgId ? organizationService.getOrganizationBalance(orgId) : Promise.resolve(null)),
    enabled: Boolean(orgId),
  });

// ─── Mutations tournoi ────────────────────────────────────────────────────────

export const useCreateTournoi = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTournoiDTO) => tournoiService.createTournoi(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournois'] });
      queryClient.invalidateQueries({ queryKey: ['my-tournois'] });
    },
  });
};

export const useUpdateTournoi = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateTournoiDTO) => tournoiService.updateTournoi(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tournois'] });
      queryClient.invalidateQueries({ queryKey: ['my-tournois'] });
      if (variables.id) {
        queryClient.invalidateQueries({ queryKey: ['tournoi', variables.id] });
      }
    },
  });
};

// ─── Mutations organisation ───────────────────────────────────────────────────

export const useCreateOrganization = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateOrganizationDTO) => organizationService.createOrganization(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      queryClient.invalidateQueries({ queryKey: ['my-organizations'] });
    },
  });
};

export const useAddOrganizationMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orgId, data }: { orgId: string; data: AddOrganizationMemberInput }) =>
      organizationService.addMember(orgId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['organizationMembers', variables.orgId] });
    },
  });
};
