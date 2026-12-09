import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth.js';
import { Trip } from '../models/Trip.js';
import { dataStore } from '../services/dataStore.js';
import { cacheService } from '../services/cacheService.js';
import { postgresService } from '../services/sqlService.js';

/**
 * Controller demonstrating:
 * 1. MongoDB Aggregation Pipelines ($match, $group, $sort, $project, $facet)
 * 2. Redis Cache-Aside (`cacheService.remember`)
 * 3. PostgreSQL Relational JOIN + Grouping Report (`postgresService.getAnalyticalReport`)
 */
export const getTripAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId || 'guest';
    const cacheKey = `analytics:trip-stats:${userId}`;

    const result = await cacheService.remember(cacheKey, 60, async () => {
      if (mongoose.connection.readyState === 1) {
        try {
          const matchStage: any = {
            $match: {
              userId,
              status: { $in: ['COMPLETED', 'ACTIVE', 'SOS_ALERT'] },
            },
          };

          const [modeStats, facetOverview] = await Promise.all([
            Trip.aggregate([
              matchStage,
              {
                $group: {
                  _id: '$transportMode',
                  totalTrips: { $sum: 1 },
                  totalDistanceKm: { $sum: { $ifNull: ['$distanceKm', 5.0] } },
                  avgDurationMinutes: { $avg: { $ifNull: ['$elapsedMinutes', '$estimatedDurationMinutes'] } },
                  avgSafetyScore: { $avg: { $ifNull: ['$safetyScore', 88] } },
                  minDistanceKm: { $min: { $ifNull: ['$distanceKm', 5.0] } },
                  maxDistanceKm: { $max: { $ifNull: ['$distanceKm', 5.0] } },
                },
              },
              { $sort: { totalTrips: -1 } },
              {
                $project: {
                  _id: 0,
                  transportMode: '$_id',
                  totalTrips: 1,
                  totalDistanceKm: { $round: ['$totalDistanceKm', 1] },
                  avgDurationMinutes: { $round: ['$avgDurationMinutes', 1] },
                  avgSafetyScore: { $round: ['$avgSafetyScore', 0] },
                  rangeKm: {
                    min: '$minDistanceKm',
                    max: '$maxDistanceKm',
                  },
                },
              },
            ]),
            Trip.aggregate([
              { $match: { userId } },
              {
                $facet: {
                  byStatus: [
                    { $group: { _id: '$status', count: { $sum: 1 } } },
                    { $project: { _id: 0, status: '$_id', count: 1 } },
                  ],
                  byHour: [
                    { $group: { _id: { $hour: '$startTime' }, count: { $sum: 1 } } },
                    { $sort: { _id: 1 } },
                    { $project: { _id: 0, hour: '$_id', count: 1 } },
                  ],
                },
              },
            ]),
          ]);

          return {
            source: 'MongoDB Aggregation Pipeline',
            stats: modeStats,
            overview: facetOverview[0] || { byStatus: [], byHour: [] },
          };
        } catch (err) {
          console.warn('[Analytics] Mongo aggregation error, using fallback:', err);
        }
      }

      // High-performance In-Memory Aggregation Equivalent
      const allTrips = dataStore.getUserTrips(userId);
      const modeGroups: Record<
        string,
        { count: number; totalKm: number; totalMinutes: number; totalSafety: number; minKm: number; maxKm: number }
      > = {};
      const statusCounts: Record<string, number> = {};
      const hourCounts: Record<number, number> = {};

      for (const t of allTrips) {
        statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
        const hour = new Date(t.startTime).getHours();
        hourCounts[hour] = (hourCounts[hour] || 0) + 1;

        if (!['COMPLETED', 'ACTIVE', 'SOS_ALERT'].includes(t.status)) continue;

        const mode = t.transportMode || 'Car';
        const dist = Number(t.distanceKm ?? 5.0);
        const mins = Number(t.elapsedMinutes ?? t.estimatedDurationMinutes ?? 15);
        const score = Number(t.safetyScore ?? 90);

        if (!modeGroups[mode]) {
          modeGroups[mode] = { count: 0, totalKm: 0, totalMinutes: 0, totalSafety: 0, minKm: dist, maxKm: dist };
        }
        modeGroups[mode].count += 1;
        modeGroups[mode].totalKm += dist;
        modeGroups[mode].totalMinutes += mins;
        modeGroups[mode].totalSafety += score;
        modeGroups[mode].minKm = Math.min(modeGroups[mode].minKm, dist);
        modeGroups[mode].maxKm = Math.max(modeGroups[mode].maxKm, dist);
      }

      const fallbackStats = Object.keys(modeGroups)
        .map((mode) => {
          const g = modeGroups[mode];
          return {
            transportMode: mode,
            totalTrips: g.count,
            totalDistanceKm: Number(g.totalKm.toFixed(1)),
            avgDurationMinutes: Number((g.totalMinutes / g.count).toFixed(1)),
            avgSafetyScore: Math.round(g.totalSafety / g.count),
            rangeKm: { min: g.minKm, max: g.maxKm },
          };
        })
        .sort((a, b) => b.totalTrips - a.totalTrips);

      return {
        source: 'Aggregation Engine (Local)',
        stats: fallbackStats,
        overview: {
          byStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
          byHour: Object.entries(hourCounts)
            .map(([hour, count]) => ({ hour: Number(hour), count }))
            .sort((a, b) => a.hour - b.hour),
        },
      };
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Aggregation Failed',
      message: error.message,
    });
  }
};

export const getRelationalSafetyReport = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const minTrips = Math.max(1, Number(req.query.minTrips) || 1);
    const currentUserId = req.user?.userId;
    const includeAll = req.query.scope === 'all' && req.user?.role === 'admin';
    const cacheKey = `analytics:relational-report:${includeAll ? 'all' : currentUserId || 'public'}:${minTrips}`;

    const report = await cacheService.remember(cacheKey, 60, () =>
      postgresService.getAnalyticalReport(minTrips)
    );

    const filteredRows =
      !includeAll && currentUserId
        ? (report.rows || []).filter((r: any) => r.userId === currentUserId)
        : report.rows;

    res.status(200).json({
      success: true,
      ...report,
      rows: filteredRows,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: 'Relational Query Failed',
      message: error.message,
    });
  }
};
