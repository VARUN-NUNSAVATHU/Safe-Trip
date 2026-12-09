import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';

export interface TripLocationBroadcast {
  tripId: string;
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
  timestamp: string;
}

export interface TripStatusBroadcast {
  tripId: string;
  status: string;
  message?: string;
  timestamp: string;
}

class SocketService {
  private io: SocketIOServer | null = null;

  public init(httpServer: HttpServer): SocketIOServer {
    if (this.io) return this.io;

    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: ENV.CLIENT_ORIGIN === '*' ? '*' : ENV.CLIENT_ORIGIN.split(','),
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
    });

    // Optional JWT verification middleware on WebSocket handshake
    this.io.use((socket, next) => {
      const token = socket.handshake.auth?.token as string | undefined;
      if (token) {
        try {
          const decoded = jwt.verify(token, ENV.JWT_SECRET) as { userId?: string; email?: string; role?: string };
          (socket.data as any).user = decoded;
        } catch {
          // Allow public read-only family tracking rooms even without user JWT
        }
      }
      next();
    });

    this.io.on('connection', (socket: Socket) => {
      const userId = (socket.data as any).user?.userId;
      if (userId) {
        socket.join(`user:${userId}`);
      }

      // Join a trip live-tracking room (for traveler & shared family link viewers)
      socket.on('trip:join', (tripId: string) => {
        if (typeof tripId === 'string' && tripId.trim().length > 0 && tripId.length <= 128) {
          socket.join(`trip:${tripId.trim()}`);
          socket.emit('trip:joined', { tripId: tripId.trim(), connectedAt: new Date().toISOString() });
        }
      });

      socket.on('trip:leave', (tripId: string) => {
        if (typeof tripId === 'string') {
          socket.leave(`trip:${tripId.trim()}`);
        }
      });

      // Allow authenticated client to stream live GPS pings over WebSocket
      socket.on('trip:location:ping', (payload: TripLocationBroadcast) => {
        if (!payload?.tripId || typeof payload.latitude !== 'number' || typeof payload.longitude !== 'number') {
          return;
        }
        this.emitTripLocation(payload);
      });
    });

    console.log('[SafeTrip WebSocket] Socket.IO gateway initialized');
    return this.io;
  }

  public emitTripLocation(payload: TripLocationBroadcast): void {
    if (!this.io) return;
    this.io.to(`trip:${payload.tripId}`).emit('trip:location', payload);
  }

  public emitTripStatus(payload: TripStatusBroadcast): void {
    if (!this.io) return;
    this.io.to(`trip:${payload.tripId}`).emit('trip:status', payload);
  }

  public emitTripSOS(tripId: string, userId: string, data: { latitude: number; longitude: number; note?: string; userName?: string }): void {
    if (!this.io) return;
    const event = {
      tripId,
      ...data,
      triggeredAt: new Date().toISOString(),
    };
    this.io.to(`trip:${tripId}`).emit('trip:sos', event);
    this.io.to(`user:${userId}`).emit('trip:sos', event);
  }

  public emitUserAlert(userId: string, eventName: string, payload: Record<string, any>): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(eventName, payload);
  }

  public getStats() {
    return {
      initialized: Boolean(this.io),
      connectedClients: this.io ? this.io.engine.clientsCount : 0,
    };
  }

  public async close(): Promise<void> {
    if (this.io) {
      await new Promise<void>((resolve) => {
        this.io!.close(() => resolve());
      });
      this.io = null;
    }
  }
}

export const socketService = new SocketService();
