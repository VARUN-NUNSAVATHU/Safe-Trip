import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import { createDestinationSchema, idParamSchema } from '../schemas/apiSchemas.js';
import {
  getDestinations,
  addDestination,
  deleteDestination,
  geocodeDestination,
  searchPlaces,
} from '../controllers/destinationController.js';

const router = Router();

router.get('/search', searchPlaces);
router.get('/geocode', geocodeDestination);
router.get('/', requireAuth, getDestinations);
router.post('/', requireAuth, validateBody(createDestinationSchema), addDestination);
router.delete('/:id', requireAuth, validateParams(idParamSchema), deleteDestination);

export default router;
