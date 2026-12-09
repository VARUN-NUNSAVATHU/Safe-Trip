import { Router } from 'express';
import { getTripAnalytics, getRelationalSafetyReport } from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * @route   GET /api/analytics/trip-stats
 * @desc    Aggregated travel analytics via MongoDB Aggregation Pipeline ($match, $group, $facet, $sort) + Redis cache
 * @access  Private
 */
router.get('/trip-stats', requireAuth, getTripAnalytics);

/**
 * @route   GET /api/analytics/relational-report
 * @desc    Relational SQL JOIN + GROUP BY + HAVING + ORDER BY report via Postgres/Prisma
 * @access  Private
 */
router.get('/relational-report', requireAuth, getRelationalSafetyReport);

export default router;
