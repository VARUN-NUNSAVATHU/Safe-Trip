import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Trip } from '../models/Trip.js';
import { dataStore } from '../services/dataStore.js';
import { postgresService } from '../services/sqlService.js';

const router = Router();

async function resolveTripForSSR(tripId: string) {
  let trip: any = null;
  if (mongoose.connection.readyState === 1 && mongoose.isValidObjectId(tripId)) {
    try {
      trip = await Trip.findById(tripId).populate('userRef', 'name email').lean();
    } catch {}
  }
  if (!trip) {
    trip = dataStore.findTripById(tripId);
  }
  if (!trip) return null;

  const owner = (trip.userRef && typeof trip.userRef === 'object' ? trip.userRef : null) ||
    dataStore.findUserById(trip.userId);

  return {
    trip,
    travelerName: owner?.name || 'SafeTrip Traveler',
  };
}

/**
 * Server-Side Rendered (SSR) Live Family Journey Tracker Page
 * GET /live/:tripId
 * Renders full HTML on the server with OpenGraph link preview metadata + hydrates live Socket.IO GPS updates.
 */
router.get('/live/:tripId', async (req: Request, res: Response) => {
  const tripId = String(req.params.tripId);
  const resolved = await resolveTripForSSR(tripId);

  if (!resolved) {
    res.status(404).render('live-trip', {
      found: false,
      tripId,
      travelerName: 'Unknown',
      trip: null,
      statusBadgeClass: 'cancelled',
    });
    return;
  }

  const { trip, travelerName } = resolved;
  const statusBadgeClass =
    trip.status === 'SOS_ALERT'
      ? 'sos'
      : trip.status === 'COMPLETED'
      ? 'completed'
      : trip.status === 'CANCELLED'
      ? 'cancelled'
      : 'active';

  res.status(200).render('live-trip', {
    found: true,
    tripId: trip.id || trip._id || tripId,
    travelerName,
    trip,
    statusBadgeClass,
  });
});

/**
 * Server-Side Rendered (SSR) Safety Report & Audit Page
 * GET /safety-report/:tripId
 */
router.get('/safety-report/:tripId', async (req: Request, res: Response) => {
  const tripId = String(req.params.tripId);
  const resolved = await resolveTripForSSR(tripId);
  const relationalData = await postgresService.getAnalyticalReport(1);

  res.status(resolved ? 200 : 404).render('safety-report', {
    found: Boolean(resolved),
    tripId,
    travelerName: resolved?.travelerName || 'SafeTrip Traveler',
    trip: resolved?.trip || null,
    relationalSummary: relationalData,
  });
});

export default router;
