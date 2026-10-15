import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Admin } from '@/data/models/admin.auth.type';

export type AdminRole = 'SUPER_ADMIN' | 'ORGANISATION';

interface AuthState {
  account: Admin | null;
  role: AdminRole | null;
  setAccount: (account: Admin) => void;
  clearAccount: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      account: null,
      role: null,
      setAccount: (account) => set({
        account,
        role: account.role === 'SUPER_ADMIN' || account.role === 'ORGANISATION' ? account.role : null,
      }),
      clearAccount: () => set({ account: null, role: null }),
    }),
    {
      name: 'petitpoto-admin-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ account, role }) => ({ account, role }),
    },
  ),
);
