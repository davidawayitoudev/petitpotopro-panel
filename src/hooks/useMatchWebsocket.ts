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

export const useMatchWebSocket = (url: string = 'wss://zemoz-api-oxtf.onrender.com') => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMatchUpdate, setLastMatchUpdate] = useState<Match | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Initialisation de la connexion avec options de reconnexion
    const socketInstance = io(url, {
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    // Gestionnaires d'événements de connexion
    socketInstance.on('connect', () => {
      console.log('✅ WebSocket connected');
      setIsConnected(true);
      setError(null);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('🔴 WebSocket disconnected:', reason);
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (err) => {
      console.error('❌ Connection error:', err);
      setError('Failed to connect to WebSocket server');
    });

    socketInstance.on('reconnect', (attemptNumber) => {
      console.log(`🔄 Reconnected after ${attemptNumber} attempts`);
      setIsConnected(true);
      setError(null);
    });

    socketInstance.on('reconnect_error', (err) => {
      console.error('❌ Reconnection error:', err);
      setError('Failed to reconnect to WebSocket server');
    });

    // Écoute des événements du serveur - CORRESPONDANCE AVEC VOTRE GATEWAY
    socketInstance.on('scoreUpdated', (match: Match) => {
      console.log('📊 Score updated:', match);
      setLastMatchUpdate(match);
    });

    socketInstance.on('stateUpdated', (match: Match) => {
      console.log('🔄 State updated:', match);
      setLastMatchUpdate(match);
    });

    socketInstance.on('halfTimeStateUpdated', (match: Match) => {
      console.log('⏸️ Half-time state updated:', match);
      setLastMatchUpdate(match);
    });

    // Nouveaux événements correspondant à vos DTOs
    socketInstance.on('penaltyScoreUpdated', (match: Match) => {
      console.log('⚽ Penalty score updated:', match);
      setLastMatchUpdate(match);
    });

    socketInstance.on('oddsUpdated', (match: Match) => {
      console.log('📈 Odds updated:', match);
      setLastMatchUpdate(match);
    });

    socketInstance.on('error', (error: { message: string }) => {
      console.error('❌ Server error:', error.message);
      setError(error.message);
    });

    setSocket(socketInstance);

    // Nettoyage à la désinscription
    return () => {
      console.log('🧹 Cleaning up WebSocket connection');
      socketInstance.disconnect();
      socketInstance.close();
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