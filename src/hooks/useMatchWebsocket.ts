// hooks/useMatchWebSocket.ts
import { 
  UpdateMatchScoreEventDto, 
  UpdateStateDto,
  UpdateMatchPenaltyScoreDto,
  Match,
  MatchState,
  EventType,
  UpdateHalfTimeDTO,
  HalfPauseState,
} from '@/data/models/Match';
import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

// INSTANCE GLOBALE (Singleton) POUR ÉVITER LES DÉCONNEXIONS LORS DE LA NAVIGATION
let globalSocket: Socket | null = null;

export const useMatchWebSocket = (url: string = 'wss://zemoz-api-oxtf.onrender.com') => {
  const [socket, setSocket] = useState<Socket | null>(globalSocket);
  const [isConnected, setIsConnected] = useState(globalSocket?.connected || false);
  const [lastMatchUpdate, setLastMatchUpdate] = useState<Match | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initialisation de la connexion une seule fois pour toute l'application
    if (!globalSocket) {
      globalSocket = io(url, {
        transports: ['websocket'],
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });
      setSocket(globalSocket);
    }

    const socketInstance = globalSocket;

    // Gestionnaires d'événements de connexion
    const handleConnect = () => {
      setIsConnected(true);
      setError(null);
    };
    const handleDisconnect = () => setIsConnected(false);
    const handleConnectError = () => setError('Failed to connect to WebSocket server');
    const handleReconnect = () => {
      setIsConnected(true);
      setError(null);
    };

    // Écoute des événements du serveur - CORRESPONDANCE AVEC VOTRE GATEWAY
    const handleScoreUpdated = (match: Match) => setLastMatchUpdate(match);
    const handleStateUpdated = (match: Match) => setLastMatchUpdate(match);
    const handleHalfTimeStateUpdated = (match: Match) => setLastMatchUpdate(match);
    const handlePenaltyScoreUpdated = (match: Match) => setLastMatchUpdate(match);
    const handleOddsUpdated = (match: Match) => setLastMatchUpdate(match);
    const handleServerError = (err: { message: string }) => setError(err.message);

    // Attachement des écouteurs
    socketInstance.on('connect', handleConnect);
    socketInstance.on('disconnect', handleDisconnect);
    socketInstance.on('connect_error', handleConnectError);
    socketInstance.on('reconnect', handleReconnect);
    socketInstance.on('scoreUpdated', handleScoreUpdated);
    socketInstance.on('stateUpdated', handleStateUpdated);
    socketInstance.on('halfTimeStateUpdated', handleHalfTimeStateUpdated);
    socketInstance.on('penaltyScoreUpdated', handlePenaltyScoreUpdated);
    socketInstance.on('oddsUpdated', handleOddsUpdated);
    socketInstance.on('error', handleServerError);

    // Synchro immédiate si le socket est déjà connecté avant ce render
    if (socketInstance.connected) {
      setIsConnected(true);
    }

    // Nettoyage au démontage
    return () => {
      // ON NE DÉCONNECTE PLUS LE SOCKET ICI, on retire juste les écouteurs !
      socketInstance.off('connect', handleConnect);
      socketInstance.off('disconnect', handleDisconnect);
      socketInstance.off('connect_error', handleConnectError);
      socketInstance.off('reconnect', handleReconnect);
      socketInstance.off('scoreUpdated', handleScoreUpdated);
      socketInstance.off('stateUpdated', handleStateUpdated);
      socketInstance.off('halfTimeStateUpdated', handleHalfTimeStateUpdated);
      socketInstance.off('penaltyScoreUpdated', handlePenaltyScoreUpdated);
      socketInstance.off('oddsUpdated', handleOddsUpdated);
      socketInstance.off('error', handleServerError);
    };
  }, [url]);

  // FONCTIONS POUR ENVOYER DES MESSAGES AU SERVEUR

  const getMatchDetails = async (matchId: string) => {
    try {
      // Appel API pour récupérer le match avec les détails des équipes et joueurs
      const response = await fetch(`/api/matches/${matchId}?include=teams,players`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Erreur lors du chargement des détails du match:', error);
      return null;
    }
  };

  /**
   * Met à jour le score du match avec un événement (but, carton, etc.)
   * Correspond à @SubscribeMessage('updateScore') dans votre gateway
   */
  const updateScore = (dto: UpdateMatchScoreEventDto) => {
    if (!socket || !isConnected) {
      setError('WebSocket not connected');
      return;
    }
    console.log('📤 Emitting updateScore:', dto);
    socket.emit('updateScore', dto);
  };

  /**
   * Met à jour l'état du match (LIVE, PAUSED, FINISHED, etc.)
   * Correspond à @SubscribeMessage('updateState') dans votre gateway
   */
  const updateState = (dto: UpdateStateDto) => {
    if (!socket || !isConnected) {
      setError('WebSocket not connected');
      return;
    }
    console.log('📤 Emitting updateState:', dto);
    socket.emit('updateState', dto);
  };

  /**
   * Met à jour l'état de la mi-temps
   * Correspond à @SubscribeMessage('updateHalfTimeState') dans votre gateway
   */
  const updateHalfTimeState = (id: string, halfPauseState: HalfPauseState) => {
    if (!socket || !isConnected) {
      setError('WebSocket not connected');
      return;
    }
    console.log('📤 Emitting updateHalfTimeState:', { id, halfPauseState });
    socket.emit('updateHalfTimeState', { id, halfPauseState });
  };

  /**
   * Met à jour le score des penalties
   * Correspond à @SubscribeMessage('updatePenaltyScore') - À AJOUTER DANS VOTRE GATEWAY ?
   */
  const updatePenaltyScore = (dto: UpdateMatchPenaltyScoreDto) => {
    if (!socket || !isConnected) {
      setError('WebSocket not connected');
      return;
    }
    console.log('📤 Emitting updatePenaltyScore:', dto);
    socket.emit('updatePenaltyScore', dto);
  };

  const addGoal = (matchId: string, teamId: string, playerId: string, minute: number, homeScore: number, awayScore: number) => {
    const dto: UpdateMatchScoreEventDto = {
      id: matchId,
      teamId,
      playerId,
      minuite: minute,
      eventType: EventType.BUT,
      homeScore,
      awayScore,
    };
    updateScore(dto);
  };

  /**
   * Fonction utilitaire pour démarrer un match
   */
  const startMatch = (matchId: string) => {
    const dto: UpdateStateDto = {
      id: matchId,
      etat: MatchState.EN_COURS,
    };
    updateState(dto);
  };

  /**
   * Fonction utilitaire pour terminer un match
   */
  const finishMatch = (matchId: string) => {
    const dto: UpdateStateDto = {
      id: matchId,
      etat: MatchState.TERMINER,
    };
    updateState(dto);
  };

  /**
   * Fonction utilitaire pour mettre en pause
   */
  const pauseMatch = (matchId: string, halfPauseState: HalfPauseState) => {
    const dto: UpdateHalfTimeDTO = {
      id: matchId,
      halfPauseState: halfPauseState,
    };
    updateHalfTimeState(dto.id, halfPauseState);
  };

  return {
    // États
    isConnected,
    lastMatchUpdate,
    error,
    
    // Fonctions principales
    updateScore,
    updateState,
    updateHalfTimeState,
    updatePenaltyScore,
    
    // Fonctions utilitaires
    addGoal,
    startMatch,
    finishMatch,
    pauseMatch,
    
    // Enums pour utilisation dans les composants
    MatchState,
    EventType,
    HalfPauseState,
    
    // Référence directe au socket si nécessaire (rare)
    socket,
  };
};