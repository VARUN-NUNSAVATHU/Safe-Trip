import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { ENV } from './config/env.js';
import { connectDB } from './config/db.js';
import apiRouter from './routes/index.js';
import ssrRoutes from './routes/ssrRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sanitizeInput } from './middleware/sanitizer.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { socketService } from './services/socketService.js';
import { cronService } from './services/cronService.js';

const candidateA = path.resolve(process.cwd(), 'mobile/dist');
const candidateB = path.resolve(process.cwd(), '../mobile/dist');
const distPath = fs.existsSync(candidateA) ? candidateA : candidateB;

const viewsCandidateA = path.resolve(process.cwd(), 'server/views');
const viewsCandidateB = path.resolve(process.cwd(), 'views');
const viewsPath = fs.existsSync(viewsCandidateA) ? viewsCandidateA : viewsCandidateB;

const uploadPath = path.resolve(process.cwd(), ENV.UPLOAD_DIR);

const app = express();
const httpServer = http.createServer(app);

// Security Headers & CORS
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());

// Preserve rawBody for Stripe Webhook Signature Verification
app.use(
  express.json({
    limit: '10mb',
    verify: (req: any, _res, buf) => {
      if (req.originalUrl?.includes('/api/payments/webhook')) {
        req.rawBody = buf;
      }
    },
  })
);
app.use(sanitizeInput);
app.use('/api', apiRateLimiter);

// Server-Side Rendering (EJS) setup
app.set('view engine', 'ejs');
app.set('views', viewsPath);

// Serve uploaded avatars & trip evidence safely
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}
app.use(
  '/uploads',
  express.static(uploadPath, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// SSR Routes (Public Live Family Tracker & Safety Reports)
app.use('/', ssrRoutes);

// REST API Routes
app.use('/api', apiRouter);

// Serve static Expo Web frontend bundle if built
if (fs.existsSync(distPath) && fs.existsSync(path.join(distPath, 'index.html'))) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/live') || req.path.startsWith('/safety-report')) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      message: 'Welcome to SafeTrip Backend API',
      documentation: '/api/health',
      ssrLiveTrackerExample: '/live/<tripId>',
    });
  });
}

// Central Error Handler
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  socketService.init(httpServer);
  cronService.start();

  httpServer.listen(ENV.PORT, () => {
    console.log(`[SafeTrip API] Server running on http://localhost:${ENV.PORT}`);
    console.log(`[SafeTrip API] Health Check at http://localhost:${ENV.PORT}/api/health`);
  });

  httpServer.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`[SafeTrip API] Port ${ENV.PORT} is already active.`);
      process.exit(0);
    } else {
      console.error('[SafeTrip API] Server startup error:', err);
    }
  });
};

export { app, httpServer, startServer };

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
