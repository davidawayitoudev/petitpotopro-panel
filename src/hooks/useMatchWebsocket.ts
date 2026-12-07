import {
  EventType,
  HalfPauseState,
  Match,
  MatchState,
  UpdateHalfTimeDTO,
  UpdateMatchPenaltyScoreDto,
  UpdateMatchScoreEventDto,
  UpdateStateDto,
} from '@/data/models/Match';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  getSessionGeneration,
  isCurrentSession,
  SESSION_CLEARED_EVENT,
  SESSION_STARTED_EVENT,
} from '@/session/session';

export type RealtimeMatchUpdate = Omit<Partial<Match>, 'scores'> & {
  id: string;
  minute?: number;
  scores?: NonNullable<Match['scores']> & {
    penalties?: { home: number; away: number };
    penaltiesHome?: number;
    penaltiesAway?: number;
  };
};

export type RealtimeEventName =
  | 'halfTime'
  | 'couponBetWon'
  | 'couponBetLost'
  | 'couponStatusUpdated';

type SubscriptionState = {
  matches: unknown;
  tournaments: unknown;
  error: string | null;
};

type RealtimeSocket = Socket;
type SocketPayload = Record<string, unknown>;

const isRecord = (value: unknown): value is SocketPayload =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toIds = (ids: string[]): string[] =>
  [...new Set(ids.map((id) => id.trim()).filter(Boolean))];

const getApiOrigin = (): string => {
  const apiUrl =
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? '/api/v1'
      : 'https://petitpoto-pro.onrender.com/api/v1');
  return new URL(apiUrl, window.location.origin).origin;
};

let sharedSocket: RealtimeSocket | null = null;

export const useMatchWebSocket = () => {
  const [socket, setSocket] = useState<RealtimeSocket | null>(sharedSocket);
  const [isConnected, setIsConnected] = useState(sharedSocket?.connected ?? false);
  const [matchesById, setMatchesById] = useState<Record<string, RealtimeMatchUpdate>>({});
  const [lastMatchUpdate, setLastMatchUpdate] = useState<RealtimeMatchUpdate | null>(null);
  const [realtimeEvents, setRealtimeEvents] = useState<Partial<Record<RealtimeEventName, unknown>>>({});
  const [subscriptionState, setSubscriptionState] = useState<SubscriptionState>({
    matches: null,
    tournaments: null,
    error: null,
  });
  const [error, setError] = useState<string | null>(null);
  const activeMatches = useRef(new Map<string, number>());
  const activeTournaments = useRef(new Map<string, number>());

  const subscribeMatch = useCallback((matchIds: string[]): (() => void) => {
    const ids = toIds(matchIds);
    const newlyActive: string[] = [];
    ids.forEach((id) => {
      const count = activeMatches.current.get(id) ?? 0;
      activeMatches.current.set(id, count + 1);
      if (count === 0) newlyActive.push(id);
    });
    if (newlyActive.length && sharedSocket?.connected) {
      sharedSocket.emit('subscribeMatch', { matchIds: newlyActive });
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const noLongerActive: string[] = [];
      ids.forEach((id) => {
        const count = activeMatches.current.get(id) ?? 0;
        if (count <= 1) {
          activeMatches.current.delete(id);
          if (count === 1) noLongerActive.push(id);
        } else {
          activeMatches.current.set(id, count - 1);
        }
      });
      if (noLongerActive.length && sharedSocket?.connected) {
        sharedSocket.emit('unsubscribeMatch', { matchIds: noLongerActive });
      }
    };
  }, []);

  const subscribeTournament = useCallback((tournoiIds: string[]): (() => void) => {
    const ids = toIds(tournoiIds);
    const newlyActive: string[] = [];
    ids.forEach((id) => {
      const count = activeTournaments.current.get(id) ?? 0;
      activeTournaments.current.set(id, count + 1);
      if (count === 0) newlyActive.push(id);
    });
    if (newlyActive.length && sharedSocket?.connected) {
      sharedSocket.emit('subscribeTournament', { tournoiIds: newlyActive });
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const noLongerActive: string[] = [];
      ids.forEach((id) => {
        const count = activeTournaments.current.get(id) ?? 0;
        if (count <= 1) {
          activeTournaments.current.delete(id);
          if (count === 1) noLongerActive.push(id);
        } else {
          activeTournaments.current.set(id, count - 1);
        }
      });
      if (noLongerActive.length && sharedSocket?.connected) {
        sharedSocket.emit('unsubscribeTournament', { tournoiIds: noLongerActive });
      }
    };
  }, []);

  useEffect(() => {
    let socketInstance: RealtimeSocket | null = null;

    const disconnectSocket = (clearData: boolean) => {
      if (socketInstance) {
        socketInstance.removeAllListeners();
        socketInstance.disconnect();
        if (sharedSocket === socketInstance) sharedSocket = null;
        socketInstance = null;
      }
      setSocket(null);
      setIsConnected(false);
      if (clearData) {
        activeMatches.current.clear();
        activeTournaments.current.clear();
        setMatchesById({});
        setLastMatchUpdate(null);
        setRealtimeEvents({});
        setSubscriptionState({ matches: null, tournaments: null, error: null });
        setError(null);
      }
    };

    const connectSocket = () => {
      const generation = getSessionGeneration();
      const token = localStorage.getItem('accessToken') ?? localStorage.getItem('auth_token');
      const nextSocket = io(getApiOrigin(), {
        transports: ['websocket'],
        withCredentials: true,
        autoConnect: false,
        auth: token ? { token } : {},
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10_000,
      });
      socketInstance = nextSocket;
      sharedSocket = nextSocket;
      setSocket(nextSocket);

      const isCurrentConnection = () => isCurrentSession(generation);
      const sendActiveSubscriptions = () => {
        if (!isCurrentConnection()) return;
        setIsConnected(true);
        setError(null);
        const matchIds = [...activeMatches.current.keys()];
        const tournoiIds = [...activeTournaments.current.keys()];
        if (matchIds.length) nextSocket.emit('subscribeMatch', { matchIds });
        if (tournoiIds.length) nextSocket.emit('subscribeTournament', { tournoiIds });
      };
      const handleDisconnect = () => {
        if (isCurrentConnection()) setIsConnected(false);
      };
      const handleConnectError = (connectError: Error) => {
        if (!isCurrentConnection()) return;
        setIsConnected(false);
        setError(connectError.message || 'Impossible de se connecter au serveur temps réel.');
      };
      const handleMatchUpdate = (payload: unknown) => {
        if (!isCurrentConnection()) return;
        const candidate = isRecord(payload) && isRecord(payload.match) ? payload.match : payload;
        if (!isRecord(candidate)) return;
        const idValue = candidate.id ?? candidate.matchId;
        if (typeof idValue !== 'string' && typeof idValue !== 'number') return;
        const id = String(idValue);
        const update: RealtimeMatchUpdate = { ...candidate, id };
        setMatchesById((current) => ({
          ...current,
          [id]: { ...current[id], ...update },
        }));
        setLastMatchUpdate(update);
      };
      const handleMatchSubscribed = (payload: unknown) => {
        if (isCurrentConnection()) setSubscriptionState((current) => ({ ...current, matches: payload, error: null }));
      };
      const handleTournamentSubscribed = (payload: unknown) => {
        if (isCurrentConnection()) setSubscriptionState((current) => ({ ...current, tournaments: payload, error: null }));
      };
      const handleSubscriptionError = (payload: unknown) => {
        if (!isCurrentConnection()) return;
        const message = isRecord(payload) && typeof payload.message === 'string'
          ? payload.message
          : 'Le serveur a refusé un abonnement temps réel.';
        setSubscriptionState((current) => ({ ...current, error: message }));
        setError(message);
      };
      const rememberEvent = (eventName: RealtimeEventName) => (payload: unknown) => {
        if (!isCurrentConnection()) return;
        setRealtimeEvents((current) => ({ ...current, [eventName]: payload }));
        if (eventName === 'halfTime') handleMatchUpdate(payload);
      };

      nextSocket.on('connect', sendActiveSubscriptions);
      nextSocket.on('disconnect', handleDisconnect);
      nextSocket.on('connect_error', handleConnectError);
      nextSocket.on('matchSubscribed', handleMatchSubscribed);
      nextSocket.on('tournamentSubscribed', handleTournamentSubscribed);
      nextSocket.on('subscriptionError', handleSubscriptionError);
      nextSocket.on('scoreUpdated', handleMatchUpdate);
      nextSocket.on('stateUpdated', handleMatchUpdate);
      nextSocket.on('halfTime', rememberEvent('halfTime'));
      nextSocket.on('halfTimeStateUpdated', handleMatchUpdate);
      nextSocket.on('couponBetWon', rememberEvent('couponBetWon'));
      nextSocket.on('couponBetLost', rememberEvent('couponBetLost'));
      nextSocket.on('couponStatusUpdated', rememberEvent('couponStatusUpdated'));
      nextSocket.connect();
    };

    const handleSessionCleared = () => {
      disconnectSocket(true);
    };
    const handleSessionStarted = () => {
      disconnectSocket(false);
      connectSocket();
    };

    window.addEventListener(SESSION_CLEARED_EVENT, handleSessionCleared);
    window.addEventListener(SESSION_STARTED_EVENT, handleSessionStarted);
    connectSocket();

    return () => {
      window.removeEventListener(SESSION_CLEARED_EVENT, handleSessionCleared);
      window.removeEventListener(SESSION_STARTED_EVENT, handleSessionStarted);
      disconnectSocket(false);
    };
  }, []);

  const requireConnectedSocket = (): RealtimeSocket | null => {
    if (!socket?.connected) {
      setError('WebSocket non connecté.');
      return null;
    }
    return socket;
  };

  const updateScore = (dto: UpdateMatchScoreEventDto) => {
    requireConnectedSocket()?.emit('updateScore', dto);
  };
  const updateState = (dto: UpdateStateDto) => {
    requireConnectedSocket()?.emit('updateState', dto);
  };
  const updateHalfTimeState = (id: string, halfPauseState: HalfPauseState) => {
    requireConnectedSocket()?.emit('updateHalfTimeState', { id, halfPauseState });
  };
  const updatePenaltyScore = (dto: UpdateMatchPenaltyScoreDto) => {
    requireConnectedSocket()?.emit('updatePenaltyScore', dto);
  };
  const addGoal = (
    matchId: string,
    teamId: string,
    playerId: string,
    minute: number,
    homeScore: number,
    awayScore: number,
  ) => updateScore({
    id: matchId,
    teamId,
    playerId,
    minuite: minute,
    eventType: EventType.BUT,
    homeScore,
    awayScore,
  });
  const startMatch = (matchId: string) => updateState({ id: matchId, etat: MatchState.EN_COURS });
  const finishMatch = (matchId: string) => updateState({ id: matchId, etat: MatchState.TERMINER });
  const pauseMatch = (matchId: string, halfPauseState: HalfPauseState) => {
    const dto: UpdateHalfTimeDTO = { id: matchId, halfPauseState };
    updateHalfTimeState(dto.id, dto.halfPauseState);
  };

  return {
    isConnected,
    matchesById,
    lastMatchUpdate,
    realtimeEvents,
    subscriptionState,
    error,
    subscribeMatch,
    subscribeTournament,
    updateScore,
    updateState,
    updateHalfTimeState,
    updatePenaltyScore,
    addGoal,
    startMatch,
    finishMatch,
    pauseMatch,
    MatchState,
    EventType,
    HalfPauseState,
    socket,
  };
};
