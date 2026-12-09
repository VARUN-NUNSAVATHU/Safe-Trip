import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import {
  startTripSchema,
  updateTripLocationSchema,
  completeTripSchema,
  sosTriggerSchema,
  tripCheckInSchema,
  idParamSchema,
} from '../schemas/apiSchemas.js';
import {
  startTrip,
  advanceTripLeg,
  finishTrip,
  cancelTripHandler,
  triggerSosHandler,
  checkInTripHandler,
  updateLocation,
  getActiveTrip,
  getTripHistory,
  deleteTripHandler,
  clearTripHistoryHandler,
} from '../controllers/tripController.js';

const router = Router();

router.post('/start', requireAuth, validateBody(startTripSchema), startTrip);
router.post('/:id/advance-leg', requireAuth, validateParams(idParamSchema), advanceTripLeg);
router.post('/:id/location', requireAuth, validateParams(idParamSchema), validateBody(updateTripLocationSchema), updateLocation);
router.post('/:id/sos', requireAuth, validateParams(idParamSchema), validateBody(sosTriggerSchema), triggerSosHandler);
router.post('/:id/checkin', requireAuth, validateParams(idParamSchema), validateBody(tripCheckInSchema), checkInTripHandler);
router.post('/:id/complete', requireAuth, validateParams(idParamSchema), validateBody(completeTripSchema), finishTrip);
router.post('/:id/cancel', requireAuth, validateParams(idParamSchema), cancelTripHandler);
router.get('/active', requireAuth, getActiveTrip);
router.get('/history', requireAuth, getTripHistory);
router.delete('/history/clear', requireAuth, clearTripHistoryHandler);
router.delete('/:id', requireAuth, validateParams(idParamSchema), deleteTripHandler);

export default router;
