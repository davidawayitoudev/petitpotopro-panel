import { useCallback, useRef, useState } from 'react';

interface UseLongPressOptions {
  onLongPress: () => void;
  onClick?: () => void;
  delay?: number;
}

export function useLongPress({ onLongPress, onClick, delay = 500 }: UseLongPressOptions) {
  const [isLongPressing, setIsLongPressing] = useState(false);
  const timeout = useRef<NodeJS.Timeout>();
  const target = useRef<EventTarget>();

  const start = useCallback((event: React.TouchEvent | React.MouseEvent) => {
    if (event.type === 'mousedown' && 'button' in event && event.button !== 0) return;
    
    target.current = event.target;
    setIsLongPressing(true);
    
    timeout.current = setTimeout(() => {
      setIsLongPressing(false);
      onLongPress();
      // Vibration tactile si supporté
      if ('vibrate' in navigator) {
        navigator.vibrate(50);
      }
    }, delay);
  }, [onLongPress, delay]);

  const clear = useCallback((event?: React.TouchEvent | React.MouseEvent, shouldTriggerClick = true) => {
    timeout.current && clearTimeout(timeout.current);
    
    if (isLongPressing && shouldTriggerClick && onClick && target.current === event?.target) {
      onClick();
    }
    
    setIsLongPressing(false);
  }, [onClick, isLongPressing]);

  return {
    onMouseDown: start,
    onTouchStart: start,
    onMouseUp: clear,
    onMouseLeave: (event: React.MouseEvent) => clear(event, false),
    onTouchEnd: clear,
    onTouchCancel: (event: React.TouchEvent) => clear(event, false),
    isLongPressing,
  };
}