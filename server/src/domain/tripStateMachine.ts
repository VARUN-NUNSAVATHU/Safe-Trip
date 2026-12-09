/**
 * SafeTrip Domain Modeling: Trip Lifecycle State Machine & Geospatial Value Objects
 * Enforces valid state transitions and shared domain invariants across REST, WebSockets, Mongo & Postgres.
 */

export type TripLifecycleStatus = 'PLANNED' | 'ACTIVE' | 'SOS_ALERT' | 'COMPLETED' | 'CANCELLED';
export type TransportMode = 'Car' | 'Transit' | 'Walking' | 'Bicycle';

export interface GeoPoint {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

export interface SafeZoneBoundary {
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export class DomainError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'DOMAIN_ERROR') {
    super(message);
    this.name = 'DomainError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const VALID_TRANSITIONS: Record<TripLifecycleStatus, TripLifecycleStatus[]> = {
  PLANNED: ['ACTIVE', 'CANCELLED'],
  ACTIVE: ['ACTIVE', 'SOS_ALERT', 'COMPLETED', 'CANCELLED'],
  SOS_ALERT: ['ACTIVE', 'COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

/**
 * Validates that a trip state transition obeys domain invariants.
 */
export function assertValidTripTransition(
  currentStatus: TripLifecycleStatus,
  nextStatus: TripLifecycleStatus
): void {
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new DomainError(
      `Invalid trip lifecycle transition from '${currentStatus}' to '${nextStatus}'. Allowed: [${allowed.join(', ') || 'none'}]`,
      409,
      'INVALID_STATE_TRANSITION'
    );
  }
}

/**
 * Computes great-circle distance in kilometers using the Haversine formula.
 */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLon * sinLon;

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

/**
 * Determines whether a GPS coordinate lies within a circular geofence perimeter.
 */
export function isPointInsideGeofence(point: GeoPoint, zone: SafeZoneBoundary): {
  inside: boolean;
  distanceMeters: number;
} {
  const distanceMeters = Math.round(haversineDistanceKm(point, zone) * 1000);
  return {
    inside: distanceMeters <= zone.radiusMeters,
    distanceMeters,
  };
}

const MODE_SPEEDS_KMH: Record<TransportMode, number> = {
  Car: 38,
  Transit: 26,
  Bicycle: 24,
  Walking: 4.8,
};

/**
 * Estimates travel duration (minutes) and formatted arrival clock time for a transport mode.
 */
export function computeRouteEta(distanceKm: number, mode: TransportMode = 'Car'): {
  estimatedMinutes: number;
  arrivalTimeFormatted: string;
} {
  const speed = MODE_SPEEDS_KMH[mode] ?? MODE_SPEEDS_KMH.Car;
  const estimatedMinutes = Math.max(Math.round((Math.max(distanceKm, 0.1) / speed) * 60), 1);
  const arrival = new Date(Date.now() + estimatedMinutes * 60 * 1000);
  const arrivalTimeFormatted = arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return { estimatedMinutes, arrivalTimeFormatted };
}
