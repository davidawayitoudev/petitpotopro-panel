// context/WebSocketContext.tsx
import { Match, MatchState, EventType, HalfPauseState } from '@/data/models/Match';
import { useMatchWebSocket } from '@/hooks/useMatchWebsocket';
import React, { createContext, useContext, ReactNode } from 'react';
import { 
  UpdateMatchScoreEventDto, 
  UpdateStateDto,
  UpdateMatchPenaltyScoreDto 
} from '@/data/models/Match';
import { Socket } from 'socket.io-client';

// Définir l'interface complète avec toutes les propriétés retournées par le hook
interface WebSocketContextType {
  // États
  isConnected: boolean;
  lastMatchUpdate: Match | null;
  error: string | null;
  
  // Fonctions principales
  updateScore: (dto: UpdateMatchScoreEventDto) => void;
  updateState: (dto: UpdateStateDto) => void;
  updateHalfTimeState: (id: string, halfPauseState: HalfPauseState) => void;
  updatePenaltyScore: (dto: UpdateMatchPenaltyScoreDto) => void;
  
  // Fonctions utilitaires - AJOUTÉES
  addGoal: (matchId: string, teamId: string, playerId: string, minute: number, homeScore: number, awayScore: number) => void;
  startMatch: (matchId: string) => void;
  finishMatch: (matchId: string) => void;
  pauseMatch: (matchId: string, halfPauseState: HalfPauseState) => void;
  
  // Enums pour utilisation dans les composants
  MatchState: typeof MatchState;
  EventType: typeof EventType;
  HalfPauseState?: typeof HalfPauseState;
  
  // Référence directe au socket si nécessaire
  socket: Socket | null;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const WebSocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const websocketUrl = import.meta.env.VITE_WEBSOCKET_URL || 'wss://zemoz-api-oxtf.onrender.com';
  // const websocketUrl = import.meta.env.VITE_WEBSOCKET_URL || 'ws://localhost:81';
  const webSocket = useMatchWebSocket(websocketUrl);

  return (
    <WebSocketContext.Provider value={webSocket}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};