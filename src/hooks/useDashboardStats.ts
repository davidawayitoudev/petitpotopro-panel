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
  organisationId: string | undefined,
  tournoiId?: string,
  enabled = true,
) =>
  useQuery({
    queryKey: ['dashboard', 'organisation', range, organisationId ?? null, tournoiId ?? null],
    queryFn: () => {
      if (!organisationId) throw new Error('Un identifiant d’organisation est requis.');
      return dashboardService.getOrganizationStats(range, organisationId, tournoiId);
    },
    enabled: enabled && Boolean(organisationId),
  });
