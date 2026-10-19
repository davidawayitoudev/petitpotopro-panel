import api from '@/api/config/axios';
import {
  OrganizationDashboardRange,
  OrganizationDashboardStats,
  PlatformDashboardRange,
  SuperAdminDashboardStats,
} from '@/data/models/Dashboard';

const getPayload = <T,>(response: { data: { data?: T } | T }): T => {
  const body = response.data;
  if (body && typeof body === 'object' && 'data' in body && body.data !== undefined) {
    return body.data as T;
  }
  return body as T;
};

const dashboardService = {
  async getSuperAdminStats(range: PlatformDashboardRange): Promise<SuperAdminDashboardStats> {
    const response = await api.get('/account/superadmin/stats', { params: { range } });
    return getPayload<SuperAdminDashboardStats>(response);
  },

  async getOrganizationStats(
    range: OrganizationDashboardRange,
    organisationId: string,
    tournoiId?: string,
  ): Promise<OrganizationDashboardStats> {
    const response = await api.get('/account/organisation/stats', {
      params: { range, organisationId, ...(tournoiId ? { tournoiId } : {}) },
    });
    return getPayload<OrganizationDashboardStats>(response);
  },
};

export default dashboardService;
