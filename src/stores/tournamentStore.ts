import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { registerStoreReset } from '@/session/storeResetRegistry';

interface TournamentState {
  activeOrganizationId: string | null;
  activeTournamentId: string | null;
  selectOrganization: (id: string | null) => void;
  selectTournament: (id: string | null) => void;
  clearContext: () => void;
  reset: () => void;
}

const initialState = { activeOrganizationId: null, activeTournamentId: null };

export const useTournamentStore = create<TournamentState>()(
  persist(
    (set) => ({
      ...initialState,
      selectOrganization: (id) => set((state) => ({
        activeOrganizationId: id,
        activeTournamentId: state.activeOrganizationId === id ? state.activeTournamentId : null,
      })),
      selectTournament: (id) => set({ activeTournamentId: id }),
      clearContext: () => set({ activeOrganizationId: null, activeTournamentId: null }),
      reset: () => set(initialState),
    }),
    {
      name: 'petitpoto-admin-context',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ activeOrganizationId, activeTournamentId }) => ({
        activeOrganizationId,
        activeTournamentId,
      }),
    },
  ),
);

registerStoreReset(() => {
  useTournamentStore.getState().reset();
  useTournamentStore.persist.clearStorage();
});
