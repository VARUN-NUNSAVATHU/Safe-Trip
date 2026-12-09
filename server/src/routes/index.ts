import { Router } from 'express';
import authRoutes from './authRoutes.js';
import tripRoutes from './tripRoutes.js';
import contactRoutes from './contactRoutes.js';
import userRoutes from './userRoutes.js';
import destinationRoutes from './destinationRoutes.js';
import aiRoutes from './aiRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import uploadRoutes from './uploadRoutes.js';
import oauthRoutes from './oauthRoutes.js';
import adminRoutes from './adminRoutes.js';
import { getDBStatus } from '../config/db.js';
import { cacheService } from '../services/cacheService.js';
import { postgresService } from '../services/sqlService.js';
import { socketService } from '../services/socketService.js';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'safetrip-backend',
    app: 'SafeTrip API',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    database: getDBStatus(),
    postgres: postgresService.getStatus(),
    cache: cacheService.getStats(),
    websocket: socketService.getStats(),
  });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/trips', tripRoutes);
apiRouter.use('/contacts', contactRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/destinations', destinationRoutes);
apiRouter.use('/ai', aiRoutes);
apiRouter.use('/analytics', analyticsRoutes);
apiRouter.use('/payments', paymentRoutes);
apiRouter.use('/upload', uploadRoutes);
apiRouter.use('/oauth', oauthRoutes);
apiRouter.use('/admin', adminRoutes);

export default apiRouter;
