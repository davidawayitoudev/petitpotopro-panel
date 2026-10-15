import { useQuery } from '@tanstack/react-query';
import dashboardService from '@/api/services/dashboardService';
import {
  OrganizationDashboardRange,
  PlatformDashboardRange,
} from '@/data/models/Dashboard';

export const useSuperAdminDashboardStats = (range: PlatformDashboardRange, enabled = true) =>
  useQuery({
    queryKey: ['dashboard', 'superadmin', range],
    queryFn: () => dashboardService.getSuperAdminStats(range),
    enabled,
  });

export const useOrganizationDashboardStats = (
  range: OrganizationDashboardRange,
  tournoiId?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: ['dashboard', 'organisation', range, tournoiId ?? null],
    queryFn: () => dashboardService.getOrganizationStats(range, tournoiId),
    enabled,
  });
