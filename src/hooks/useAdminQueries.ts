import { useQuery, UseQueryResult } from '@tanstack/react-query';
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
import { Tournoi, TournoiDisplay } from '@/data/models/Tournoi';
import { TournoiBetDisplay } from '@/data/models/TournoiBet';
import { MVPDisplay } from '@/data/models/MVP';
import { ReportDisplay } from '@/data/models/Report';

const makeQuery = <T>(queryKey: readonly unknown[], queryFn: () => Promise<T>) => {
  return useQuery<T, Error>({
    queryKey,
    queryFn,
  });
};

export const useAdmins = (): UseQueryResult<AdminDisplay[], Error> =>
  makeQuery(['admins'], () => adminService.getAllAdmins());

export const useUsers = (): UseQueryResult<UserDisplay[], Error> =>
  makeQuery(['users'], () => userService.getAllUsers());

export const useTeams = (): UseQueryResult<TeamDisplay[], Error> =>
  makeQuery(['teams'], () => teamService.getAllTeams());

export const usePlayers = (): UseQueryResult<PlayerDisplay[], Error> =>
  makeQuery(['players'], () => playerService.getAllPlayers());

export const useReferees = (): UseQueryResult<RefereeDisplay[], Error> =>
  makeQuery(['referees'], () => refereeService.getAllReferees());

export const useTransactions = (): UseQueryResult<TransactionDisplay[], Error> =>
  makeQuery(['transactions'], () => transactionService.getAllTransactions());

export const useCoupons = (): UseQueryResult<CouponDisplay[], Error> =>
  makeQuery(['coupons'], () => couponService.getAllCoupons());

export const useTournoiCoupons = (): UseQueryResult<TournoiCouponDisplay[], Error> =>
  makeQuery(['tournoiCoupons'], () => tournoiCouponService.getAllTournoiCoupons());

export const useMatches = (): UseQueryResult<MatchDisplay[], Error> =>
  makeQuery(['matches'], () => matchService.getAllMatches());

export const useInformations = (): UseQueryResult<InfoDisplay[], Error> =>
  makeQuery(['informations'], () => infoService.getAllInfos());

export const useTickets = (): UseQueryResult<TicketDisplay[], Error> =>
  makeQuery(['tickets'], () => ticketService.getAllTickets());

export const useTournois = (): UseQueryResult<TournoiDisplay[], Error> =>
  makeQuery(['tournois'], () => tournoiService.getAllTournois());

export const useTournoiBets = (): UseQueryResult<TournoiBetDisplay[], Error> =>
  makeQuery(['tournoiBets'], () => tournoiBetService.getAllTournoiBets());

export const useMVPs = (): UseQueryResult<MVPDisplay[], Error> =>
  makeQuery(['mvps'], () => mvpService.getAllMVPs());

export const useReport = (): UseQueryResult<ReportDisplay, Error> =>
  makeQuery(['report'], () => reportService.getReport());
