import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { AdminRole } from '@/stores/authStore';
import { hasPermission, Permission } from '@/auth/permissions';

interface RoleGuardProps {
  children: ReactNode;
  roles?: AdminRole[];
  permission?: Permission;
}

export const RoleGuard = ({ children, roles, permission }: RoleGuardProps) => {
  const { role } = useAdminAuth();
  if (!role) return <Navigate to="/403" replace />;
  if (roles && !roles.includes(role)) return <Navigate to="/403" replace />;
  if (permission && !hasPermission(role, permission)) return <Navigate to="/403" replace />;
  return <>{children}</>;
};
