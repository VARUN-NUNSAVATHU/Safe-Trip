import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import {
  createTrip,
  completeTrip,
  cancelTrip,
  triggerTripSOS,
  checkInTrip,
  updateTripLocation,
  getActiveTripService,
  getTripHistoryService,
} from '../services/tripService.js';
import { dataStore } from '../services/dataStore.js';
import { cacheService } from '../services/cacheService.js';

export const startTrip = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const {
      destination,
      startLocation,
      startTime,
      estimatedMinutes,
      distanceKm,
      transportMode,
      notes,
      waypoints,
      accessibilityNeeds,
    } = req.body;

    const trip = await createTrip(userId, {
      destination,
      startLocation: startLocation || { name: 'Home Zone', latitude: 16.4614, longitude: 80.5069 },
      startTime: startTime || new Date(),
      status: 'ACTIVE',
      distanceKm,
      estimatedDurationMinutes: estimatedMinutes || 25,
      transportMode: transportMode || 'Transit',
      notes,
      waypoints: waypoints || [],
      accessibilityNeeds: Array.isArray(accessibilityNeeds) ? accessibilityNeeds : [],
      activeLegIndex: 0,
    });

    res.status(201).json({
      success: true,
      message: 'Trip started & family contacts alerted',
      data: trip,
    });
  } catch (error) {
    next(error);
  }
};

export const advanceTripLeg = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const { legIndex, location } = req.body;

    const currentTrip = dataStore.getUserTrips(userId).find((t: any) => t.id === id || t._id === id);
    if (!currentTrip) {
      res.status(404).json({ success: false, message: 'Trip not found' });
      return;
    }

    const nextIndex = typeof legIndex === 'number' ? legIndex : (currentTrip.activeLegIndex || 0) + 1;
    const updatedWaypoints = currentTrip.waypoints ? [...currentTrip.waypoints] : [];
    if (updatedWaypoints[nextIndex - 1]) {
      updatedWaypoints[nextIndex - 1].reached = true;
      updatedWaypoints[nextIndex - 1].reachedAt = new Date();
    }

    const updated = dataStore.updateUserTrip(id, userId, {
      activeLegIndex: nextIndex,
      waypoints: updatedWaypoints,
      currentLocation:
        location ||
        (updatedWaypoints[nextIndex - 1]
          ? {
              latitude: updatedWaypoints[nextIndex - 1].latitude,
              longitude: updatedWaypoints[nextIndex - 1].longitude,
              address: updatedWaypoints[nextIndex - 1].name,
            }
          : currentTrip.currentLocation),
    });

    res.status(200).json({
      success: true,
      message: `Leg advanced to stop ${nextIndex + 1}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateLocation = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const { location } = req.body;

    const updated = await updateTripLocation(id, userId, location);

    res.status(200).json({
      success: true,
      message: 'Trip live location updated',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const triggerSosHandler = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const result = await triggerTripSOS(id, userId, req.body);

    res.status(200).json({
      success: true,
      message: 'Emergency SOS broadcast sent to family contacts & live tracker',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const checkInTripHandler = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const { extraMinutes, note } = req.body;
    const result = await checkInTrip(id, userId, extraMinutes, note);

    res.status(200).json({
      success: true,
      message: 'Safety check-in confirmed and shared with family.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const finishTrip = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const { endLocation } = req.body || {};
    const trip = await completeTrip(id, userId, endLocation);

    res.status(200).json({
      success: true,
      message: 'Trip completed safely! Family contacts notified.',
      data: trip,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelTripHandler = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const trip = await cancelTrip(id, userId);

    res.status(200).json({
      success: true,
      message: 'Trip cancelled and tracking stopped.',
      data: trip,
    });
  } catch (error) {
    next(error);
  }
};

export const getActiveTrip = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const trip = await getActiveTripService(userId);

    res.status(200).json({
      success: true,
      data: trip,
    });
  } catch (error) {
    next(error);
  }
};

export const getTripHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const trips = await getTripHistoryService(userId);

    res.status(200).json({
      success: true,
      data: trips,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTripHandler = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);
    const deleted = dataStore.deleteUserTrip(id, userId);
    await cacheService.del(`analytics:trip-stats:${userId}`);

    res.status(200).json({
      success: true,
      message: deleted ? 'Trip record deleted' : 'Trip not found',
      deleted,
    });
  } catch (error) {
    next(error);
  }
};

export const clearTripHistoryHandler = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const count = dataStore.clearUserTrips(userId);
    await cacheService.del(`analytics:trip-stats:${userId}`);

    res.status(200).json({
      success: true,
      message: `Cleared ${count} trip records`,
      count,
    });
  } catch (error) {
    next(error);
  }
};
