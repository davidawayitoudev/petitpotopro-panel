import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface TournamentState {
  activeOrganizationId: string | null;
  activeTournamentId: string | null;
  selectOrganization: (id: string | null) => void;
  selectTournament: (id: string | null) => void;
  clearContext: () => void;
}

export const useTournamentStore = create<TournamentState>()(
  persist(
    (set) => ({
      activeOrganizationId: null,
      activeTournamentId: null,
      selectOrganization: (id) => set((state) => ({
        activeOrganizationId: id,
        activeTournamentId: state.activeOrganizationId === id ? state.activeTournamentId : null,
      })),
      selectTournament: (id) => set({ activeTournamentId: id }),
      clearContext: () => set({ activeOrganizationId: null, activeTournamentId: null }),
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
