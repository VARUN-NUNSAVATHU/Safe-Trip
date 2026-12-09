import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth.js';
import { Destination } from '../models/Destination.js';
import { dataStore } from '../services/dataStore.js';
import { cacheService } from '../services/cacheService.js';
import { computeRouteEta, haversineDistanceKm, TransportMode } from '../domain/tripStateMachine.js';
import { fetchRoadRouteEstimate } from '../services/thirdPartyService.js';

const isDbConnected = () => mongoose.connection.readyState === 1;

const KNOWN_LOCATIONS: Record<string, { lat: number; lon: number; address: string }> = {
  vijayawada: { lat: 16.5062, lon: 80.648, address: 'Vijayawada, NTR District, Andhra Pradesh, India' },
  vijaywada: { lat: 16.5062, lon: 80.648, address: 'Vijayawada, NTR District, Andhra Pradesh, India' },
  mangalagiri: { lat: 16.4357, lon: 80.5694, address: 'Mangalagiri, Guntur District, Andhra Pradesh, India' },
  guntur: { lat: 16.3067, lon: 80.4365, address: 'Guntur, Andhra Pradesh, India' },
  amaravati: { lat: 16.5417, lon: 80.5158, address: 'Amaravati Capital City, Andhra Pradesh, India' },
  hyderabad: { lat: 17.385, lon: 78.4867, address: 'Hyderabad, Telangana, India' },
  bengaluru: { lat: 12.9716, lon: 77.5946, address: 'Bengaluru, Karnataka, India' },
  bangalore: { lat: 12.9716, lon: 77.5946, address: 'Bengaluru, Karnataka, India' },
  chennai: { lat: 13.0827, lon: 80.2707, address: 'Chennai, Tamil Nadu, India' },
  visakhapatnam: { lat: 17.6868, lon: 83.2185, address: 'Visakhapatnam, Andhra Pradesh, India' },
  vizag: { lat: 17.6868, lon: 83.2185, address: 'Visakhapatnam, Andhra Pradesh, India' },
  mumbai: { lat: 19.076, lon: 72.8777, address: 'Mumbai, Maharashtra, India' },
  delhi: { lat: 28.6139, lon: 77.209, address: 'New Delhi, Delhi, India' },
  pune: { lat: 18.5204, lon: 73.8567, address: 'Pune, Maharashtra, India' },
  kluniversity: { lat: 16.442, lon: 80.6225, address: 'KL University, Vaddeswaram, Andhra Pradesh, India' },
  vaddeswaram: { lat: 16.442, lon: 80.6225, address: 'Vaddeswaram, Guntur, Andhra Pradesh, India' },
  kanakadurga: { lat: 16.5161, lon: 80.6056, address: 'Sri Durga Malleswara Swamy Varla Devasthanam, Vijayawada' },
  pncampus: { lat: 16.514, lon: 80.621, address: 'Pandit Nehru Bus Station, Vijayawada' },
};

export const geocodeDestination = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const query = String(req.query.q || req.query.query || '').trim();
    const userLat = Number(req.query.lat || 16.4613);
    const userLon = Number(req.query.lon || 80.5069);
    const transportMode = (String(req.query.mode || 'Car') as TransportMode) || 'Car';

    if (!query) {
      res.status(400).json({ success: false, message: 'Query parameter "q" is required.' });
      return;
    }

    const cacheKey = `geocode:${query.toLowerCase()}:${userLat.toFixed(2)}:${userLon.toFixed(2)}:${transportMode}`;
    const payload = await cacheService.remember(cacheKey, 300, async () => {
      const cleanKey = query.toLowerCase().replace(/[^a-z0-9]/g, '');
      let resolvedLat: number | null = null;
      let resolvedLon: number | null = null;
      let resolvedAddress = query;

      for (const [k, v] of Object.entries(KNOWN_LOCATIONS)) {
        if (cleanKey.includes(k) || k.includes(cleanKey)) {
          resolvedLat = v.lat;
          resolvedLon = v.lon;
          resolvedAddress = v.address;
          break;
        }
      }

      if (resolvedLat === null || resolvedLon === null) {
        try {
          const viewbox = `${userLon - 2},${userLat - 2},${userLon + 2},${userLat + 2}`;
          const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&viewbox=${viewbox}&limit=1`;
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3000);
          const osmRes = await fetch(osmUrl, {
            headers: { 'User-Agent': 'SafeTrip-App/1.0' },
            signal: controller.signal,
          });
          clearTimeout(timeoutId);

          if (osmRes.ok) {
            const data: any = await osmRes.json();
            if (Array.isArray(data) && data.length > 0) {
              resolvedLat = parseFloat(data[0].lat);
              resolvedLon = parseFloat(data[0].lon);
              resolvedAddress = data[0].display_name || query;
            }
          }
        } catch {
          // Fallback
        }
      }

      if (resolvedLat === null || resolvedLon === null) {
        const offsetFactor = (cleanKey.charCodeAt(0) % 10) * 0.008 + 0.02;
        resolvedLat = userLat + offsetFactor;
        resolvedLon = userLon + offsetFactor;
        resolvedAddress = `${query} (Local Region)`;
      }

      const routeInfo = await fetchRoadRouteEstimate(userLat, userLon, resolvedLat, resolvedLon, transportMode);
      const { arrivalTimeFormatted } = computeRouteEta(routeInfo.distanceKm, transportMode);

      return {
        name: query,
        address: resolvedAddress,
        latitude: resolvedLat,
        longitude: resolvedLon,
        distanceKm: routeInfo.distanceKm,
        estimatedMinutes: routeInfo.estimatedMinutes,
        arrivalTime: arrivalTimeFormatted,
        transportMode,
        routeSource: routeInfo.source,
      };
    });

    res.status(200).json({ success: true, data: payload });
  } catch (error) {
    res.status(500).json({ success: false, message: (error as Error).message });
  }
};

export const getDestinations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const cacheKey = `destinations:user:${userId}`;

    const destinations = await cacheService.remember(cacheKey, 120, async () => {
      if (isDbConnected()) {
        try {
          const docs = await Destination.find({ userId });
          if (docs.length > 0) return docs;
        } catch {}
      }
      return dataStore.getUserDestinations(userId);
    });

    res.status(200).json({ success: true, data: destinations });
  } catch (error) {
    res.status(500).json({ success: false, message: (error as Error).message });
  }
};

export const addDestination = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const { name, address, category, latitude, longitude, estimatedMinutes, distanceKm, icon } = req.body;

    let finalLat = latitude;
    let finalLon = longitude;
    let finalDist = distanceKm;
    let finalEst = estimatedMinutes;

    if (!finalLat || !finalLon) {
      const clean = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const match = Object.entries(KNOWN_LOCATIONS).find(([k]) => clean.includes(k) || k.includes(clean));
      if (match) {
        finalLat = match[1].lat;
        finalLon = match[1].lon;
      } else {
        finalLat = 16.5062;
        finalLon = 80.648;
      }
      finalDist = haversineDistanceKm({ latitude: 16.4613, longitude: 80.5069 }, { latitude: finalLat, longitude: finalLon });
      finalEst = computeRouteEta(finalDist, 'Car').estimatedMinutes;
    }

    let created: any = null;
    if (isDbConnected()) {
      try {
        created = await Destination.create({
          userId,
          name: name.trim(),
          address: address.trim(),
          category: category || 'Other',
          latitude: finalLat,
          longitude: finalLon,
          estimatedMinutes: finalEst || 20,
          distanceKm: finalDist || 5.0,
          icon: icon || 'location-outline',
        });
      } catch {}
    }

    if (!created) {
      created = dataStore.addUserDestination(userId, {
        name: name.trim(),
        address: address.trim(),
        category: category || 'Other',
        latitude: finalLat,
        longitude: finalLon,
        estimatedMinutes: finalEst || 20,
        distanceKm: finalDist || 5.0,
        icon: icon || 'location-outline',
      });
    }

    await cacheService.del(`destinations:user:${userId}`);
    res.status(201).json({ success: true, message: 'Destination saved', data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: (error as Error).message });
  }
};

export const deleteDestination = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const id = String(req.params.id);

    if (isDbConnected()) {
      try {
        await Destination.findOneAndDelete({ _id: id, userId });
      } catch {}
    }

    dataStore.deleteUserDestination(userId, id);
    await cacheService.del(`destinations:user:${userId}`);

    res.status(200).json({ success: true, message: 'Destination removed' });
  } catch (error) {
    res.status(500).json({ success: false, message: (error as Error).message });
  }
};

export const searchPlaces = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const query = String(req.query.q || req.query.query || '').trim();
    const userLat = Number(req.query.lat || 16.4613);
    const userLon = Number(req.query.lon || 80.5069);
    const transportMode = (String(req.query.mode || 'Car') as TransportMode) || 'Car';

    if (!query || query.length < 2) {
      res.status(200).json({ success: true, data: [] });
      return;
    }

    const cacheKey = `places:${query.toLowerCase()}:${userLat.toFixed(2)}:${userLon.toFixed(2)}:${transportMode}`;
    const results = await cacheService.remember(cacheKey, 300, async () => {
      const cleanKey = query.toLowerCase().replace(/[^a-z0-9]/g, '');
      const items: Array<{
        id: string;
        name: string;
        address: string;
        latitude: number;
        longitude: number;
        distanceKm: number;
        estimatedMinutes: number;
        arrivalTime: string;
        category?: string;
      }> = [];

      for (const [k, v] of Object.entries(KNOWN_LOCATIONS)) {
        if (cleanKey.includes(k) || k.includes(cleanKey)) {
          const dist = Math.max(
            Number((haversineDistanceKm({ latitude: userLat, longitude: userLon }, { latitude: v.lat, longitude: v.lon }) * 1.26).toFixed(1)),
            0.2
          );
          const { estimatedMinutes, arrivalTimeFormatted } = computeRouteEta(dist, transportMode);
          items.push({
            id: 'known_' + k,
            name: v.address.split(',')[0],
            address: v.address,
            latitude: v.lat,
            longitude: v.lon,
            distanceKm: dist,
            estimatedMinutes,
            arrivalTime: arrivalTimeFormatted,
            category: 'Landmark',
          });
        }
      }

      try {
        const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        const osmRes = await fetch(osmUrl, {
          headers: { 'User-Agent': 'SafeTrip-App/1.0' },
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (osmRes.ok) {
          const data: any = await osmRes.json();
          if (Array.isArray(data)) {
            for (const item of data) {
              const lat = parseFloat(item.lat);
              const lon = parseFloat(item.lon);
              if (!items.some((r) => Math.abs(r.latitude - lat) < 0.005 && Math.abs(r.longitude - lon) < 0.005)) {
                const dist = Math.max(
                  Number((haversineDistanceKm({ latitude: userLat, longitude: userLon }, { latitude: lat, longitude: lon }) * 1.26).toFixed(1)),
                  0.2
                );
                const { estimatedMinutes, arrivalTimeFormatted } = computeRouteEta(dist, transportMode);
                items.push({
                  id: 'osm_' + item.place_id,
                  name: item.name || item.display_name.split(',')[0],
                  address: item.display_name,
                  latitude: lat,
                  longitude: lon,
                  distanceKm: dist,
                  estimatedMinutes,
                  arrivalTime: arrivalTimeFormatted,
                  category: item.type || 'Location',
                });
              }
            }
          }
        }
      } catch {
        // Fallback
      }

      if (items.length === 0) {
        const offsetFactor = (cleanKey.charCodeAt(0) % 10) * 0.008 + 0.02;
        const lat = userLat + offsetFactor;
        const lon = userLon + offsetFactor;
        const dist = haversineDistanceKm({ latitude: userLat, longitude: userLon }, { latitude: lat, longitude: lon });
        const { estimatedMinutes, arrivalTimeFormatted } = computeRouteEta(dist, transportMode);
        items.push({
          id: 'query_' + Date.now(),
          name: query,
          address: `${query}, Local Region`,
          latitude: lat,
          longitude: lon,
          distanceKm: dist,
          estimatedMinutes,
          arrivalTime: arrivalTimeFormatted,
          category: 'Custom Place',
        });
      }

      return items.slice(0, 6);
    });

    res.status(200).json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, message: (error as Error).message });
  }
};
