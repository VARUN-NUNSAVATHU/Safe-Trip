import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { requireRole } from '../middleware/roleAuth.js';
import { cronService } from '../services/cronService.js';
import { cacheService } from '../services/cacheService.js';
import { socketService } from '../services/socketService.js';
import { postgresService } from '../services/sqlService.js';

const router = Router();

// All admin endpoints require valid JWT + 'admin' role (RBAC)
router.use(requireAuth, requireRole('admin'));

router.get('/jobs', (_req: AuthRequest, res: Response) => {
  res.status(200).json({
    success: true,
    jobs: cronService.getTasksStatus(),
  });
});

router.post('/jobs/:name/run', async (req: AuthRequest, res: Response) => {
  const name = String(req.params.name);
  const result = await cronService.runTaskNow(name);
  if (!result) {
    res.status(404).json({ success: false, message: `Scheduled job '${name}' not found.` });
    return;
  }
  res.status(200).json({ success: true, job: result });
});

router.get('/system-stats', (_req: AuthRequest, res: Response) => {
  res.status(200).json({
    success: true,
    cache: cacheService.getStats(),
    websocket: socketService.getStats(),
    postgres: postgresService.getStatus(),
    cronJobs: cronService.getTasksStatus(),
  });
});

export default router;
