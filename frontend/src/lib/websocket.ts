import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { WS_BASE_URL } from './api';
import { WebSocketEvent } from '../types';

export function subscribeTopic(
  topic: string,
  onEvent: (event: WebSocketEvent) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  let hasConnectedOnce = false;
  const client = new Client({
    webSocketFactory: () => new SockJS(WS_BASE_URL),
    reconnectDelay: 3000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    onConnect: () => {
      onStatusChange?.(true);
      client.subscribe(topic, (msg: IMessage) => {
        try {
          const parsed = JSON.parse(msg.body) as WebSocketEvent;
          onEvent(parsed);
        } catch {
          // ignore malformed payload
        }
      });
      if (hasConnectedOnce) {
        // Trigger a silent resync event on reconnect so no orders are missed during brief drops
        onEvent({
          eventType: 'WS_RECONNECTED',
          order: null,
          tableId: null,
          tableNumber: null,
          announcementText: null,
          timestamp: new Date().toISOString(),
        });
      }
      hasConnectedOnce = true;
    },
    onDisconnect: () => {
      onStatusChange?.(false);
    },
    onWebSocketClose: () => {
      onStatusChange?.(false);
    },
  });

  client.activate();

  return () => {
    onStatusChange?.(false);
    void client.deactivate();
  };
}
