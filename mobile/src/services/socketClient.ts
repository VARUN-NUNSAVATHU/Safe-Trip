import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from './apiConfig';
import { authService } from './authService';

let socketInstance: Socket | null = null;

function getSocketServerUrl(): string {
  return API_BASE_URL.replace(/\/api\/?$/, '');
}

export const socketClient = {
  async connect(): Promise<Socket> {
    if (socketInstance && socketInstance.connected) {
      return socketInstance;
    }

    const token = await authService.getStoredToken();
    const serverUrl = getSocketServerUrl();

    socketInstance = io(serverUrl, {
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      timeout: 5000,
    });

    return socketInstance;
  },

  async joinTripRoom(tripId: string): Promise<Socket> {
    const socket = await this.connect();
    socket.emit('trip:join', tripId);
    return socket;
  },

  leaveTripRoom(tripId: string): void {
    socketInstance?.emit('trip:leave', tripId);
  },

  emitLocationPing(payload: {
    tripId: string;
    latitude: number;
    longitude: number;
    address?: string;
    accuracy?: number;
  }): void {
    if (!socketInstance?.connected) return;
    socketInstance.emit('trip:location:ping', {
      ...payload,
      timestamp: new Date().toISOString(),
    });
  },

  disconnect(): void {
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }
  },

  getLiveTrackerUrl(tripId: string): string {
    return `${getSocketServerUrl()}/live/${encodeURIComponent(tripId)}`;
  },
};
