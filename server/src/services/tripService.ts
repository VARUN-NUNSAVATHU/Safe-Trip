import mongoose from 'mongoose';
import { Trip, TripStatus } from '../models/Trip.js';
import { Contact } from '../models/Contact.js';
import { User } from '../models/User.js';
import { sendFamilyAlert } from './alertService.js';
import { dataStore } from './dataStore.js';
import { socketService } from './socketService.js';
import { cacheService } from './cacheService.js';
import { postgresService } from './sqlService.js';
import { assertValidTripTransition, haversineDistanceKm } from '../domain/tripStateMachine.js';

const isDbConnected = () => mongoose.connection.readyState === 1;

export const createTrip = async (userId: string, tripData: any) => {
  const startTime = tripData.startTime ? new Date(tripData.startTime) : new Date();
  const status: TripStatus = tripData.status || 'ACTIVE';
  const distanceKm =
    typeof tripData.distanceKm === 'number'
      ? tripData.distanceKm
      : haversineDistanceKm(tripData.startLocation, tripData.destination);

  await cacheService.del(`analytics:trip-stats:${userId}`);

  if (isDbConnected()) {
    try {
      const user = mongoose.isValidObjectId(userId) ? await User.findById(userId).catch(() => null) : null;
      const contacts = await Contact.find({ userId, notifyOnDeparture: true }).catch(() => []);

      const notifiedList: any[] = [];
      await Promise.allSettled(
        contacts.map(async (c) => {
          await sendFamilyAlert({
            userName: user?.name || 'Traveler',
            contactName: c.name,
            contactPhone: c.phone,
            type: 'DEPARTURE',
            destination: tripData.destination?.name,
            timestamp: startTime,
          });
          notifiedList.push({
            name: c.name,
            phone: c.phone,
            notifiedAt: new Date(),
            type: 'DEPARTURE' as const,
          });
        })
      );

      const trip = new Trip({
        userId,
        ...(mongoose.isValidObjectId(userId) ? { userRef: new mongoose.Types.ObjectId(userId) } : {}),
        startLocation: tripData.startLocation,
        destination: tripData.destination,
        startTime,
        status,
        currentLocation: tripData.currentLocation || tripData.startLocation,
        locationHistory: [
          {
            latitude: (tripData.currentLocation || tripData.startLocation).latitude,
            longitude: (tripData.currentLocation || tripData.startLocation).longitude,
            timestamp: startTime,
          },
        ],
        contactsNotified: notifiedList,
        distanceKm,
        estimatedDurationMinutes: tripData.estimatedDurationMinutes || 25,
        elapsedMinutes: 0,
        transportMode: tripData.transportMode || 'Transit',
        notes: tripData.notes || '',
        accessibilityNeeds: Array.isArray(tripData.accessibilityNeeds) ? tripData.accessibilityNeeds : [],
      });

      await trip.save();
      socketService.emitTripStatus({
        tripId: trip.id,
        status,
        message: `Trip started toward ${tripData.destination?.name}`,
        timestamp: new Date().toISOString(),
      });
      return trip;
    } catch (err) {
      console.warn('[TripService] DB create failed, falling back to dataStore:', err);
    }
  }

  const user = dataStore.findUserById(userId);
  const contacts = dataStore.getUserContacts(userId).filter((c) => c.notifyOnDeparture);
  const notifiedList = contacts.map((c) => ({
    name: c.name,
    phone: c.phone,
    notifiedAt: new Date(),
    type: 'DEPARTURE' as const,
  }));

  await Promise.allSettled(
    contacts.map((c) =>
      sendFamilyAlert({
        userName: user?.name || 'Traveler',
        contactName: c.name,
        contactPhone: c.phone,
        type: 'DEPARTURE',
        destination: tripData.destination?.name,
        timestamp: startTime,
      })
    )
  );

  const trip = dataStore.addUserTrip(userId, {
    startLocation: tripData.startLocation,
    destination: tripData.destination,
    startTime,
    status,
    currentLocation: tripData.currentLocation || tripData.startLocation,
    locationHistory: [
      {
        latitude: (tripData.currentLocation || tripData.startLocation).latitude,
        longitude: (tripData.currentLocation || tripData.startLocation).longitude,
        timestamp: startTime,
      },
    ],
    contactsNotified:
      notifiedList.length > 0
        ? notifiedList
        : [{ name: 'Family Contact', phone: '+1-555-0199', notifiedAt: new Date(), type: 'DEPARTURE' }],
    distanceKm,
    estimatedDurationMinutes: tripData.estimatedDurationMinutes || 25,
    elapsedMinutes: 0,
    transportMode: tripData.transportMode || 'Transit',
    notes: tripData.notes || '',
    accessibilityNeeds: Array.isArray(tripData.accessibilityNeeds) ? tripData.accessibilityNeeds : [],
    waypoints: tripData.waypoints || [],
    activeLegIndex: tripData.activeLegIndex || 0,
  });

  socketService.emitTripStatus({
    tripId: trip.id,
    status,
    message: `Trip started toward ${tripData.destination?.name}`,
    timestamp: new Date().toISOString(),
  });

  return trip;
};

export const updateTripLocation = async (
  tripId: string,
  userId: string,
  location: { latitude: number; longitude: number; address?: string; accuracy?: number }
) => {
  const locUpdate = {
    ...location,
    timestamp: new Date(),
  };

  socketService.emitTripLocation({
    tripId,
    latitude: location.latitude,
    longitude: location.longitude,
    address: location.address,
    accuracy: location.accuracy,
    timestamp: locUpdate.timestamp.toISOString(),
  });

  if (isDbConnected()) {
    try {
      const trip = await Trip.findOne({
        $or: [{ _id: mongoose.isValidObjectId(tripId) ? tripId : undefined }, { id: tripId }],
        userId,
      });

      if (trip) {
        trip.currentLocation = locUpdate as any;
        const history = trip.locationHistory || [];
        history.push({
          latitude: location.latitude,
          longitude: location.longitude,
          timestamp: locUpdate.timestamp,
        });
        trip.locationHistory = history.slice(-50);
        trip.elapsedMinutes = Math.max(
          0,
          Math.round((Date.now() - new Date(trip.startTime).getTime()) / 60000)
        );
        await trip.save();
        return trip;
      }
    } catch {}
  }

  const existingMem = dataStore.getUserTrips(userId).find((t) => t.id === tripId || t._id === tripId);
  const nextHistory = [
    ...(existingMem?.locationHistory || []),
    {
      latitude: location.latitude,
      longitude: location.longitude,
      timestamp: locUpdate.timestamp,
    },
  ].slice(-50);

  const memTrip = dataStore.updateUserTrip(tripId, userId, {
    currentLocation: locUpdate,
    locationHistory: nextHistory,
  });
  if (memTrip) return memTrip;

  return { id: tripId, currentLocation: locUpdate };
};

export const checkInTrip = async (
  tripId: string,
  userId: string,
  extraMinutes = 15,
  note?: string
) => {
  const existingMem = dataStore.getUserTrips(userId).find((t) => t.id === tripId || t._id === tripId);
  let updatedEta = (existingMem?.estimatedDurationMinutes || 25) + extraMinutes;

  if (isDbConnected() && mongoose.isValidObjectId(tripId)) {
    try {
      const trip = await Trip.findOne({ _id: tripId, userId });
      if (trip) {
        trip.estimatedDurationMinutes = (trip.estimatedDurationMinutes || 25) + extraMinutes;
        if (trip.status === 'SOS_ALERT') {
          assertValidTripTransition(trip.status, 'ACTIVE');
          trip.status = 'ACTIVE';
        }
        await trip.save();
        updatedEta = trip.estimatedDurationMinutes;
      }
    } catch {}
  }

  if (existingMem) {
    const nextStatus = existingMem.status === 'SOS_ALERT' ? 'ACTIVE' : existingMem.status;
    dataStore.updateUserTrip(tripId, userId, {
      estimatedDurationMinutes: updatedEta,
      status: nextStatus,
    });
  }

  socketService.emitTripStatus({
    tripId,
    status: 'ACTIVE',
    message: note || `Traveler checked in safe (+${extraMinutes} min added to ETA).`,
    timestamp: new Date().toISOString(),
  });

  return {
    tripId,
    status: 'ACTIVE',
    estimatedDurationMinutes: updatedEta,
    checkedInAt: new Date().toISOString(),
  };
};

export const triggerTripSOS = async (
  tripId: string,
  userId: string,
  payload: { latitude?: number; longitude?: number; note?: string }
) => {
  const user = dataStore.findUserById(userId);
  const memTrip = dataStore.findTripById(tripId);
  const lat = payload.latitude ?? memTrip?.currentLocation?.latitude ?? memTrip?.startLocation?.latitude ?? 16.4614;
  const lon = payload.longitude ?? memTrip?.currentLocation?.longitude ?? memTrip?.startLocation?.longitude ?? 80.5069;

  if (memTrip && memTrip.userId === userId) {
    assertValidTripTransition(memTrip.status, 'SOS_ALERT');
    const events = [...(memTrip.sosEvents || []), { triggeredAt: new Date(), latitude: lat, longitude: lon, note: payload.note }];
    dataStore.updateUserTrip(tripId, userId, { status: 'SOS_ALERT', sosEvents: events });
  }

  if (isDbConnected() && mongoose.isValidObjectId(tripId)) {
    try {
      const trip = await Trip.findOne({ _id: tripId, userId });
      if (trip) {
        assertValidTripTransition(trip.status, 'SOS_ALERT');
        trip.status = 'SOS_ALERT';
        trip.sosEvents = [
          ...(trip.sosEvents || []),
          { triggeredAt: new Date(), latitude: lat, longitude: lon, note: payload.note },
        ];
        await trip.save();
      }
    } catch {}
  }

  const contacts = dataStore.getUserContacts(userId);
  await Promise.allSettled(
    contacts.map((c) =>
      sendFamilyAlert({
        userName: user?.name || 'Traveler',
        contactName: c.name,
        contactPhone: c.phone,
        type: 'EMERGENCY',
        destination: memTrip?.destination?.name || 'Active Route',
        timestamp: new Date(),
      })
    )
  );

  socketService.emitTripSOS(tripId, userId, {
    latitude: lat,
    longitude: lon,
    note: payload.note || 'Emergency SOS triggered by traveler',
    userName: user?.name || 'Traveler',
  });

  await cacheService.del(`analytics:trip-stats:${userId}`);
  return { tripId, status: 'SOS_ALERT', latitude: lat, longitude: lon, contactsAlerted: contacts.length };
};

export const completeTrip = async (tripId: string, userId: string, endLocation?: any) => {
  const endTime = new Date();
  await cacheService.del(`analytics:trip-stats:${userId}`);

  if (isDbConnected()) {
    try {
      const trip = await Trip.findOne({
        $or: [{ _id: mongoose.isValidObjectId(tripId) ? tripId : undefined }, { id: tripId }],
        userId,
      });

      if (trip) {
        assertValidTripTransition(trip.status, 'COMPLETED');
        trip.status = 'COMPLETED';
        trip.endTime = endTime;
        trip.elapsedMinutes = Math.max(
          1,
          Math.round((endTime.getTime() - new Date(trip.startTime).getTime()) / 60000)
        );
        if (endLocation) {
          trip.endLocation = endLocation;
        }

        const user = mongoose.isValidObjectId(userId) ? await User.findById(userId).catch(() => null) : null;
        const contacts = await Contact.find({ userId, notifyOnArrival: true }).catch(() => []);
        await Promise.allSettled(
          contacts.map(async (c) => {
            await sendFamilyAlert({
              userName: user?.name || 'Traveler',
              contactName: c.name,
              contactPhone: c.phone,
              type: 'ARRIVAL',
              destination: trip.destination?.name,
              timestamp: endTime,
            });
            trip.contactsNotified = trip.contactsNotified || [];
            trip.contactsNotified.push({
              name: c.name,
              phone: c.phone,
              notifiedAt: new Date(),
              type: 'ARRIVAL' as const,
            });
          })
        );

        await trip.save();
        await postgresService.executeTripCompletionTransaction(trip.id, {
          recipient: contacts[0]?.phone || 'family-shield',
          channel: 'SMS',
          payload: `Arrived safely at ${trip.destination?.name}`,
        });
        socketService.emitTripStatus({
          tripId: trip.id,
          status: 'COMPLETED',
          message: 'Traveler arrived safely!',
          timestamp: endTime.toISOString(),
        });
        return trip;
      }
    } catch (err) {
      if ((err as any)?.name === 'DomainError') throw err;
    }
  }

  const existingMem = dataStore.getUserTrips(userId).find((t) => t.id === tripId || t._id === tripId);
  if (existingMem) {
    assertValidTripTransition(existingMem.status, 'COMPLETED');
  }

  const elapsedMinutes = existingMem
    ? Math.max(1, Math.round((endTime.getTime() - new Date(existingMem.startTime).getTime()) / 60000))
    : 1;

  const memTrip = dataStore.updateUserTrip(tripId, userId, {
    status: 'COMPLETED',
    endTime,
    endLocation,
    elapsedMinutes,
  });

  if (memTrip) {
    const user = dataStore.findUserById(userId);
    const contacts = dataStore.getUserContacts(userId).filter((c) => c.notifyOnArrival);
    await Promise.allSettled(
      contacts.map((c) =>
        sendFamilyAlert({
          userName: user?.name || 'Traveler',
          contactName: c.name,
          contactPhone: c.phone,
          type: 'ARRIVAL',
          destination: memTrip.destination?.name || 'Destination',
          timestamp: endTime,
        })
      )
    );

    await postgresService.executeTripCompletionTransaction(tripId, {
      recipient: contacts[0]?.phone || 'family-shield',
      channel: 'SMS',
      payload: `Arrived safely at ${memTrip.destination?.name || 'Destination'}`,
    });
    socketService.emitTripStatus({
      tripId,
      status: 'COMPLETED',
      message: 'Traveler arrived safely!',
      timestamp: endTime.toISOString(),
    });
    return memTrip;
  }

  return { id: tripId, status: 'COMPLETED', endTime };
};

export const cancelTrip = async (tripId: string, userId: string) => {
  const endTime = new Date();
  await cacheService.del(`analytics:trip-stats:${userId}`);

  if (isDbConnected()) {
    try {
      const trip = await Trip.findOne({
        $or: [{ _id: mongoose.isValidObjectId(tripId) ? tripId : undefined }, { id: tripId }],
        userId,
      });

      if (trip) {
        assertValidTripTransition(trip.status, 'CANCELLED');
        trip.status = 'CANCELLED';
        trip.endTime = endTime;
        await trip.save();
        socketService.emitTripStatus({
          tripId: trip.id,
          status: 'CANCELLED',
          message: 'Trip cancelled by traveler.',
          timestamp: endTime.toISOString(),
        });
        return trip;
      }
    } catch (err) {
      if ((err as any)?.name === 'DomainError') throw err;
    }
  }

  const existingMem = dataStore.getUserTrips(userId).find((t) => t.id === tripId || t._id === tripId);
  if (existingMem) {
    assertValidTripTransition(existingMem.status, 'CANCELLED');
  }

  const memTrip = dataStore.updateUserTrip(tripId, userId, {
    status: 'CANCELLED',
    endTime,
  });

  socketService.emitTripStatus({
    tripId,
    status: 'CANCELLED',
    message: 'Trip cancelled by traveler.',
    timestamp: endTime.toISOString(),
  });

  if (memTrip) return memTrip;

  return { id: tripId, status: 'CANCELLED', endTime };
};

export const getActiveTripService = async (userId: string) => {
  if (isDbConnected()) {
    try {
      const trip = await Trip.findOne({ userId, status: { $in: ['ACTIVE', 'SOS_ALERT'] } })
        .populate('userRef', 'name email')
        .sort({ createdAt: -1 });
      if (trip) return trip;
    } catch {}
  }

  return dataStore.getActiveTrip(userId);
};

export const getTripHistoryService = async (userId: string) => {
  if (isDbConnected()) {
    try {
      const trips = await Trip.find({ userId })
        .populate('userRef', 'name email')
        .sort({ createdAt: -1 })
        .limit(25);
      if (trips.length > 0) return trips;
    } catch {}
  }

  return dataStore.getUserTrips(userId);
};
