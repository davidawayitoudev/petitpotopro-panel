// api/endpoints/accounts.ts
import api from '../config/axios';
import { RegisterData } from '@/data/models/admin.auth.type';

const AUTH_ENDPOINT = '/account/auth';
const ACCOUNTS_ENDPOINT = '/accounts';

export const accountEndpoints = {
  // ── Auth ──
  login: (data: { email?: string; phone?: string; identifier?: string; password: string }) =>
    api.post(`${AUTH_ENDPOINT}/login`, data),

  register: (data: RegisterData) =>
    api.post(`${AUTH_ENDPOINT}/register`, data),

  refreshToken: (data: { refresh_token: string }) =>
    api.post(`${AUTH_ENDPOINT}/refresh_token`, data),

  sendOtp: (data: { email?: string; phone?: string }) =>
    api.post(`${AUTH_ENDPOINT}/sendOtp`, data),

  verifyOtp: (data: unknown) =>
    api.post(`${AUTH_ENDPOINT}/verifyOtp`, data),

  // ── Accounts ──
  getMe: () =>
    api.get(`${ACCOUNTS_ENDPOINT}/me`),

  getAll: () =>
    api.get(ACCOUNTS_ENDPOINT),

  getById: (id: string) =>
    api.get(`${ACCOUNTS_ENDPOINT}/${id}`),

  requestPasswordReset: (data: unknown) =>
    api.post('/forgotpass', data),

  verifyPasswordResetCode: (data: unknown) =>
    api.post('/forgotpass/verify-code', data),

};
