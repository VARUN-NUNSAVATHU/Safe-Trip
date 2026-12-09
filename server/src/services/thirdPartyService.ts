import { cacheService } from './cacheService.js';
import { computeRouteEta, haversineDistanceKm, TransportMode } from '../domain/tripStateMachine.js';

export interface WeatherAdvisory {
  status: string;
  temperatureC: number;
  precipitationChancePercent: number;
  windSpeedKmH: number;
  safeToTravel: boolean;
  source: 'open-meteo-live' | 'heuristic-fallback';
  cautionNote?: string;
}

export interface EmergencyFacility {
  name: string;
  type: 'Police' | 'Hospital' | 'Transit Hub';
  contact: string;
  distanceKm: number;
  latitude?: number;
  longitude?: number;
  source: 'osm-overpass-live' | 'regional-directory-fallback';
}

const WMO_WEATHER_CODES: Record<number, { label: string; hazardous: boolean }> = {
  0: { label: 'Clear Sky', hazardous: false },
  1: { label: 'Mainly Clear', hazardous: false },
  2: { label: 'Partly Cloudy', hazardous: false },
  3: { label: 'Overcast', hazardous: false },
  45: { label: 'Foggy Visibility', hazardous: true },
  48: { label: 'Dense Freezing Fog', hazardous: true },
  51: { label: 'Light Drizzle', hazardous: false },
  61: { label: 'Light Rain', hazardous: false },
  63: { label: 'Moderate Rain', hazardous: true },
  65: { label: 'Heavy Rain', hazardous: true },
  80: { label: 'Rain Showers', hazardous: true },
  95: { label: 'Thunderstorm Alert', hazardous: true },
};

async function fetchJsonWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 3500): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 3rd-Party API #1: Open-Meteo Live Weather Forecast (cached 5 mins in Redis)
 */
export async function fetchLiveWeather(lat: number, lon: number): Promise<WeatherAdvisory> {
  const cacheKey = `weather:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  return cacheService.remember(cacheKey, 300, async () => {
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&timezone=auto`;
      const data = await fetchJsonWithTimeout(url, { headers: { 'User-Agent': 'SafeTrip-API/1.0' } }, 3000);
      const current = data?.current;

      if (current) {
        const wmo = WMO_WEATHER_CODES[Number(current.weather_code)] || { label: 'Variable Sky', hazardous: false };
        const precip = Number(current.precipitation_probability ?? 10);
        const wind = Number(current.wind_speed_10m ?? 12);
        const safe = !wmo.hazardous && wind < 55;

        return {
          status: wmo.label,
          temperatureC: Number(current.temperature_2m ?? 28),
          precipitationChancePercent: precip,
          windSpeedKmH: wind,
          safeToTravel: safe,
          source: 'open-meteo-live',
          cautionNote: !safe
            ? `Weather caution: ${wmo.label} with ${wind} km/h wind — allow extra braking distance.`
            : undefined,
        };
      }
    } catch {
      // Offline / network timeout fallback
    }

    const hour = new Date().getHours();
    const isNight = hour >= 19 || hour < 6;
    return {
      status: isNight ? 'Clear Night Sky' : 'Partly Cloudy',
      temperatureC: isNight ? 24 : 30,
      precipitationChancePercent: 10,
      windSpeedKmH: 12,
      safeToTravel: true,
      source: 'heuristic-fallback',
      cautionNote: isNight ? 'Low ambient light; prefer well-lit main corridors.' : undefined,
    };
  });
}

/**
 * 3rd-Party API #2: OpenStreetMap Overpass Emergency Services Lookup (cached 10 mins in Redis)
 */
export async function fetchNearbyEmergencyServices(lat: number, lon: number): Promise<EmergencyFacility[]> {
  const cacheKey = `emergency:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  return cacheService.remember(cacheKey, 600, async () => {
    try {
      const query = `[out:json][timeout:4];(node["amenity"~"police|hospital"](around:5000,${lat},${lon});way["amenity"~"police|hospital"](around:5000,${lat},${lon}););out center 6;`;
      const data = await fetchJsonWithTimeout(
        'https://overpass-api.de/api/interpreter',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'SafeTrip-API/1.0',
          },
          body: `data=${encodeURIComponent(query)}`,
        },
        3500
      );

      if (Array.isArray(data?.elements) && data.elements.length > 0) {
        const facilities: EmergencyFacility[] = data.elements
          .map((el: any) => {
            const elLat = el.lat ?? el.center?.lat;
            const elLon = el.lon ?? el.center?.lon;
            if (typeof elLat !== 'number' || typeof elLon !== 'number') return null;

            const isPolice = el.tags?.amenity === 'police';
            return {
              name: el.tags?.name || (isPolice ? 'Local Police Station' : 'Nearby Trauma Hospital'),
              type: isPolice ? ('Police' as const) : ('Hospital' as const),
              contact: el.tags?.phone || (isPolice ? '112 / 100' : '108'),
              distanceKm: haversineDistanceKm({ latitude: lat, longitude: lon }, { latitude: elLat, longitude: elLon }),
              latitude: elLat,
              longitude: elLon,
              source: 'osm-overpass-live' as const,
            };
          })
          .filter(Boolean)
          .sort((a: EmergencyFacility, b: EmergencyFacility) => a.distanceKm - b.distanceKm)
          .slice(0, 4);

        if (facilities.length > 0) {
          return facilities;
        }
      }
    } catch {
      // Offline / Overpass rate-limit fallback
    }

    return [
      {
        name: 'Emergency Dispatch (Police)',
        type: 'Police',
        contact: '112 / 100',
        distanceKm: 1.4,
        source: 'regional-directory-fallback',
      },
      {
        name: 'District Emergency Medical & Trauma Care',
        type: 'Hospital',
        contact: '108',
        distanceKm: 2.1,
        source: 'regional-directory-fallback',
      },
      {
        name: 'Highway Patrol Safety Helpline',
        type: 'Police',
        contact: '1033',
        distanceKm: 3.4,
        source: 'regional-directory-fallback',
      },
    ];
  });
}

/**
 * 3rd-Party API #3: OSRM Road Routing Distance & ETA (cached 5 mins in Redis)
 */
export async function fetchRoadRouteEstimate(
  originLat: number,
  originLon: number,
  destLat: number,
  destLon: number,
  mode: TransportMode = 'Car'
): Promise<{
  distanceKm: number;
  estimatedMinutes: number;
  geometry: [number, number][];
  source: 'osrm-live' | 'haversine-fallback';
}> {
  const cacheKey = `osrm:${originLat.toFixed(3)},${originLon.toFixed(3)}:${destLat.toFixed(3)},${destLon.toFixed(3)}:${mode}`;
  return cacheService.remember(cacheKey, 300, async () => {
    const profile = mode === 'Walking' ? 'foot' : mode === 'Bicycle' ? 'bike' : 'driving';
    try {
      const url = `https://router.project-osrm.org/route/v1/${profile}/${originLon},${originLat};${destLon},${destLat}?overview=simplified&geometries=geojson`;
      const data = await fetchJsonWithTimeout(url, { headers: { 'User-Agent': 'SafeTrip-API/1.0' } }, 3000);
      const route = data?.routes?.[0];
      if (route) {
        const distanceKm = Number((route.distance / 1000).toFixed(2));
        const { estimatedMinutes } = computeRouteEta(distanceKm, mode);
        const geometry: [number, number][] = Array.isArray(route.geometry?.coordinates)
          ? route.geometry.coordinates.map(([lon, lat]: [number, number]) => [lat, lon])
          : [[originLat, originLon], [destLat, destLon]];

        return {
          distanceKm,
          estimatedMinutes,
          geometry,
          source: 'osrm-live',
        };
      }
    } catch {
      // Fallback
    }

    const straightKm = haversineDistanceKm(
      { latitude: originLat, longitude: originLon },
      { latitude: destLat, longitude: destLon }
    );
    const roadKm = Number((straightKm * 1.26).toFixed(2));
    const { estimatedMinutes } = computeRouteEta(roadKm, mode);
    return {
      distanceKm: roadKm,
      estimatedMinutes,
      geometry: [
        [originLat, originLon],
        [(originLat + destLat) / 2 + 0.002, (originLon + destLon) / 2 - 0.002],
        [destLat, destLon],
      ],
      source: 'haversine-fallback',
    };
  });
}
