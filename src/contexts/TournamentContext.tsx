import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TournoiDisplay } from '@/data/models/Tournoi';
import { Organization } from '@/data/models/Organization';
import tournoiService from '@/api/services/tournoiService';
import organizationService from '@/api/services/organizationService';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useTournamentStore } from '@/stores/tournamentStore';
import { getSessionGeneration, isCurrentSession, SESSION_CLEARED_EVENT } from '@/session/session';

interface TournamentContextType {
  activeOrganization: Organization | null;
  organizations: Organization[];
  loadingOrganizations: boolean;
  selectOrganization: (organization: Organization | null) => void;
  activeTournoi: TournoiDisplay | null;
  tournois: TournoiDisplay[];
  loadingTournois: boolean;
  selectTournoi: (tournoi: TournoiDisplay | null) => void;
  refreshTournois: () => Promise<void>;
  refreshOrganizations: () => Promise<void>;
  hasNoTournois: boolean;
  hasMultipleTournois: boolean;
  error: string | null;
}

const TournamentContext = createContext<TournamentContextType | undefined>(undefined);
const DATA_QUERY_KEYS = ['teams', 'players', 'matches', 'referees', 'informations'];

const isActiveTournament = (status?: string): boolean =>
  ['active', 'en_cours', 'ongoing'].includes((status ?? '').toLowerCase());

const tournamentDate = (tournament: TournoiDisplay): number => {
  const rawDate = tournament.startDate ?? tournament.createdAt ?? tournament.annee;
  const timestamp = rawDate ? new Date(rawDate).getTime() : 0;
  return Number.isNaN(timestamp) ? 0 : timestamp;
};

const chooseDefaultTournament = (tournaments: TournoiDisplay[]): TournoiDisplay | null => {
  const active = tournaments.filter((tournament) => isActiveTournament(tournament.status));
  const candidates = active.length > 0 ? active : tournaments;
  return [...candidates].sort((a, b) => tournamentDate(b) - tournamentDate(a))[0] ?? null;
};

export const TournamentProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { admin, role } = useAdminAuth();
  const queryClient = useQueryClient();
  const storedOrganizationId = useTournamentStore((state) => state.activeOrganizationId);
  const storedTournamentId = useTournamentStore((state) => state.activeTournamentId);
  const storeSelectOrganization = useTournamentStore((state) => state.selectOrganization);
  const storeSelectTournament = useTournamentStore((state) => state.selectTournament);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [tournois, setTournois] = useState<TournoiDisplay[]>([]);
  const [loadingOrganizations, setLoadingOrganizations] = useState(true);
  const [loadingTournois, setLoadingTournois] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const tournamentLoadGeneration = useRef(0);
  const storedTournamentIdRef = useRef(storedTournamentId);
  storedTournamentIdRef.current = storedTournamentId;

  const clearTournamentQueries = useCallback(() => {
    DATA_QUERY_KEYS.forEach((queryKey) => {
      void queryClient.cancelQueries({ queryKey: [queryKey] });
      queryClient.removeQueries({ queryKey: [queryKey] });
    });
  }, [queryClient]);

  const activeOrganization = useMemo(
    () => organizations.find((organization) => organization.id === storedOrganizationId) ?? null,
    [organizations, storedOrganizationId],
  );
  const activeTournoi = useMemo(
    () => tournois.find((tournament) => tournament.id === storedTournamentId) ?? null,
    [tournois, storedTournamentId],
  );

  const refreshOrganizations = useCallback(async () => {
    const requestGeneration = getSessionGeneration();
    if (!admin || !role) {
      setOrganizations([]);
      setTournois([]);
      setLoadingOrganizations(false);
      setLoadingTournois(false);
      setError(null);
      return;
    }
    setLoadingOrganizations(true);
    setError(null);
    try {
      const results = role === 'SUPER_ADMIN'
        ? await organizationService.getAllOrganizations()
        : await organizationService.getMyOrganizations();
      if (!isCurrentSession(requestGeneration)) return;
      setOrganizations(results);

      const restored = results.find((organization) => organization.id === storedOrganizationId);
      const profileOrganization = admin.organizationId
        ? results.find((organization) => organization.id === admin.organizationId)
        : undefined;
      if (role === 'ORGANISATION') {
        const nextOrganization = restored ?? profileOrganization ?? (results.length === 1 ? results[0] : null);
        if (nextOrganization) setLoadingTournois(true);
        if (nextOrganization?.id !== storedOrganizationId) {
          clearTournamentQueries();
          storeSelectOrganization(nextOrganization?.id ?? null);
        }
      } else if (storedOrganizationId && !restored) {
        clearTournamentQueries();
        storeSelectOrganization(null);
      } else if (restored) {
        setLoadingTournois(true);
      }
    } catch (cause) {
      if (!isCurrentSession(requestGeneration)) return;
      setError(cause instanceof Error ? cause.message : 'Erreur lors du chargement des organisations.');
      setOrganizations([]);
      throw cause;
    } finally {
      if (isCurrentSession(requestGeneration)) setLoadingOrganizations(false);
    }
  }, [admin, clearTournamentQueries, role, storedOrganizationId, storeSelectOrganization]);

  const refreshTournois = useCallback(async () => {
    const requestGeneration = getSessionGeneration();
    const generation = ++tournamentLoadGeneration.current;
    if (!activeOrganization) {
      setTournois([]);
      if (useTournamentStore.getState().activeTournamentId !== null) storeSelectTournament(null);
      setLoadingTournois(false);
      return;
    }
    setLoadingTournois(true);
    setError(null);
    try {
      const results = await organizationService.getOrganizationTournois(activeOrganization.id);
      if (generation !== tournamentLoadGeneration.current || !isCurrentSession(requestGeneration)) return;
      const formatted = results.map((tournament) => tournoiService.formatForDisplay(tournament));
      setTournois(formatted);

      const restored = formatted.find((tournament) => tournament.id === storedTournamentIdRef.current);
      const nextTournament = restored ?? (role === 'ORGANISATION' ? chooseDefaultTournament(formatted) : null);
      storeSelectTournament(nextTournament?.id ?? null);
    } catch (cause) {
      if (generation !== tournamentLoadGeneration.current || !isCurrentSession(requestGeneration)) return;
      setError(cause instanceof Error ? cause.message : 'Erreur lors du chargement des tournois.');
      throw cause;
    } finally {
      if (generation === tournamentLoadGeneration.current && isCurrentSession(requestGeneration)) setLoadingTournois(false);
    }
  }, [activeOrganization, role, storeSelectTournament]);

  const selectOrganization = useCallback((organization: Organization | null) => {
    if (organization && !organizations.some((item) => item.id === organization.id)) return;
    if (organization?.id !== storedOrganizationId) {
      tournamentLoadGeneration.current += 1;
      setTournois([]);
      setLoadingTournois(Boolean(organization));
      clearTournamentQueries();
    }
    storeSelectOrganization(organization?.id ?? null);
  }, [clearTournamentQueries, organizations, storedOrganizationId, storeSelectOrganization]);

  const selectTournoi = useCallback((tournament: TournoiDisplay | null) => {
    if (tournament && !tournois.some((item) => item.id === tournament.id)) return;
    storeSelectTournament(tournament?.id ?? null);
    clearTournamentQueries();
  }, [clearTournamentQueries, tournois, storeSelectTournament]);

  useEffect(() => {
    const clearSessionData = () => {
      tournamentLoadGeneration.current += 1;
      setOrganizations([]);
      setTournois([]);
      setLoadingOrganizations(false);
      setLoadingTournois(false);
      setError(null);
    };
    window.addEventListener(SESSION_CLEARED_EVENT, clearSessionData);
    return () => window.removeEventListener(SESSION_CLEARED_EVENT, clearSessionData);
  }, []);

  useEffect(() => {
    void refreshOrganizations().catch((cause: unknown) => {
      console.error('Impossible de charger les organisations autorisées:', cause);
    });
  }, [refreshOrganizations]);

  useEffect(() => {
    if (!activeOrganization) {
      setTournois([]);
      if (useTournamentStore.getState().activeTournamentId !== null) storeSelectTournament(null);
      return;
    }
    void refreshTournois().catch((cause: unknown) => {
      console.error('Impossible de charger les tournois de cette organisation:', cause);
    });
  }, [activeOrganization, refreshTournois, storeSelectTournament]);

  const value = useMemo<TournamentContextType>(() => ({
    activeOrganization,
    organizations,
    loadingOrganizations,
    selectOrganization,
    activeTournoi,
    tournois,
    loadingTournois,
    selectTournoi,
    refreshTournois,
    refreshOrganizations,
    hasNoTournois: !loadingTournois && tournois.length === 0,
    hasMultipleTournois: tournois.length > 1,
    error,
  }), [
    activeOrganization, organizations, loadingOrganizations, selectOrganization,
    activeTournoi, tournois, loadingTournois, selectTournoi,
    refreshTournois, refreshOrganizations, error,
  ]);

  return <TournamentContext.Provider value={value}>{children}</TournamentContext.Provider>;
};

export const useTournament = (): TournamentContextType => {
  const context = useContext(TournamentContext);
  if (!context) throw new Error('useTournament doit être utilisé dans un TournamentProvider');
  return context;
};
