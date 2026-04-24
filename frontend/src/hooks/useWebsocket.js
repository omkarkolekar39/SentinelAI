import { useEffect, useEffectEvent } from 'react';

import { getAlertsWebSocketUrl } from '../api/axiosConfig';

export function useWebsocket(onMessage, enabled = true) {
  const handleMessage = useEffectEvent(onMessage);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const socket = new WebSocket(getAlertsWebSocketUrl());
    const interval = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send('ping');
      }
    }, 15000);

    socket.onmessage = (event) => {
      try {
        handleMessage(JSON.parse(event.data));
      } catch {
        handleMessage({ type: 'message', payload: event.data });
      }
    };

    return () => {
      clearInterval(interval);
      socket.close();
    };
  }, [enabled]);
}
