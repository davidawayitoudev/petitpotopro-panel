import React, { createContext, useContext, ReactNode } from 'react';
import { useMatchWebSocket } from '@/hooks/useMatchWebsocket';

type WebSocketContextType = ReturnType<typeof useMatchWebSocket>;

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const WebSocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const webSocket = useMatchWebSocket();
  return (
    <WebSocketContext.Provider value={webSocket}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = (): WebSocketContextType => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};
