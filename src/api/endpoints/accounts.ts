// api/endpoints/accounts.ts
import api from '../config/axios';

const AUTH_ENDPOINT = '/account/auth';
const ACCOUNTS_ENDPOINT = '/accounts';

export const accountEndpoints = {
  // ── Auth ──
  login: (data: { email?: string; phone?: string; identifier?: string; password: string }) =>
    api.post(`${AUTH_ENDPOINT}/login`, data),

  register: (data: any) =>
    api.post(`${AUTH_ENDPOINT}/register`, data),

  refreshToken: (data: { refresh_token: string }) =>
    api.post(`${AUTH_ENDPOINT}/refresh_token`, data),

  sendOtp: (data: { email?: string; phone?: string }) =>
    api.post(`${AUTH_ENDPOINT}/sendOtp`, data),

  verifyOtp: (data: any) =>
    api.post(`${AUTH_ENDPOINT}/verifyOtp`, data),

  // ── Accounts ──
  getMe: () =>
    api.get(`${ACCOUNTS_ENDPOINT}/me`),

  getAll: () =>
    api.get(ACCOUNTS_ENDPOINT),

  getById: (id: string) =>
    api.get(`${ACCOUNTS_ENDPOINT}/${id}`),

  updateRole: (id: string, role: 'SUPER_ADMIN' | 'ORGANISATION') =>
    api.patch(`${ACCOUNTS_ENDPOINT}/${id}/role`, { role }),

  updateStatus: (id: string, status: 'ACTIVE' | 'BLOCKED') =>
    api.patch(`${ACCOUNTS_ENDPOINT}/${id}/status`, { status }),
};
