import { AdminRole } from '@/stores/authStore';

export type Permission =
  | 'dashboard:global'
  | 'dashboard:organization'
  | 'organizations:read'
  | 'organizations:manage'
  | 'tournaments:read'
  | 'tournaments:manage'
  | 'teams:read'
  | 'teams:manage'
  | 'matches:read'
  | 'matches:manage'
  | 'groups:read'
  | 'groups:manage'
  | 'players:read'
  | 'players:manage'
  | 'referees:read'
  | 'referees:manage'
  | 'users:read'
  | 'users:manage'
  | 'coupons:read'
  | 'tournoi-coupons:read'
  | 'treasury:read'
  | 'platform:manage';

const permissionsByRole: Record<AdminRole, readonly Permission[]> = {
  SUPER_ADMIN: [
    'dashboard:global',
    'organizations:read',
    'organizations:manage',
    'tournaments:read',
    'tournaments:manage',
    'teams:read',
    'teams:manage',
    'matches:read',
    'matches:manage',
    'groups:read',
    'groups:manage',
    'players:read',
    'players:manage',
    'referees:read',
    'referees:manage',
    'users:read',
    'users:manage',
    'coupons:read',
    'tournoi-coupons:read',
    'treasury:read',
    'platform:manage',
  ],
  ORGANISATION: [
    'dashboard:organization',
    'organizations:read',
    'tournaments:read',
    'tournaments:manage',
    'teams:read',
    'teams:manage',
    'matches:read',
    'matches:manage',
    'groups:read',
    'groups:manage',
    'players:read',
    'players:manage',
    'referees:read',
    'referees:manage',
    'coupons:read',
    'tournoi-coupons:read',
    'treasury:read',
  ],
};

export const hasPermission = (role: AdminRole | null | undefined, permission: Permission): boolean =>
  role !== null && role !== undefined && permissionsByRole[role].includes(permission);

export const can = hasPermission;
