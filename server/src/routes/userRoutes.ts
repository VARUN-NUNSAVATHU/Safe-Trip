import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { updateHomeZoneSchema, pushTokenSchema } from '../schemas/apiSchemas.js';
import { getProfile, updateHomeZone, updatePushToken } from '../controllers/userController.js';

const router = Router();

router.get('/profile', requireAuth, getProfile);
router.put('/home-zone', requireAuth, validateBody(updateHomeZoneSchema), updateHomeZone);
router.post('/home-zone', requireAuth, validateBody(updateHomeZoneSchema), updateHomeZone);
router.post('/push-token', requireAuth, validateBody(pushTokenSchema), updatePushToken);

export default router;
