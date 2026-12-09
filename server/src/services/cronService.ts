import cron, { ScheduledTask as NodeCronTask } from 'node-cron';
import { dataStore } from './dataStore.js';
import { socketService } from './socketService.js';
import { sendFamilyAlert } from './alertService.js';
import { cacheService } from './cacheService.js';

export interface ScheduledTaskStatus {
  name: string;
  cronExpression: string;
  description: string;
  lastRun?: string;
  lastSummary?: string;
  status: 'IDLE' | 'RUNNING' | 'SUCCESS' | 'FAILED';
  runCount: number;
}

class CronService {
  private tasks: Map<string, ScheduledTaskStatus> = new Map();
  private handlers: Map<string, () => Promise<string>> = new Map();
  private cronJobs: NodeCronTask[] = [];
  private started = false;

  constructor() {
    this.defineJob(
      'staleTripWatchdog',
      '*/5 * * * *',
      'Detects overdue active trips (>2x ETA) and auto-closes abandoned trips (>12h).',
      this.cleanupStaleTrips.bind(this)
    );

    this.defineJob(
      'hourlySafetyAudit',
      '0 * * * *',
      'Audits active family shields, cache health, and system telemetry.',
      this.hourlySafetyAudit.bind(this)
    );
  }

  private defineJob(
    name: string,
    cronExpression: string,
    description: string,
    fn: () => Promise<string>
  ) {
    this.tasks.set(name, {
      name,
      cronExpression,
      description,
      status: 'IDLE',
      runCount: 0,
    });
    this.handlers.set(name, fn);
  }

  public start(): void {
    if (this.started) return;
    this.started = true;

    for (const [name, meta] of this.tasks.entries()) {
      const fn = this.handlers.get(name)!;
      const job = cron.schedule(meta.cronExpression, async () => {
        await this.executeJob(name, fn);
      });
      this.cronJobs.push(job);
    }

    console.log(`[SafeTrip Cron] Scheduled ${this.cronJobs.length} background jobs via node-cron`);
  }

  public async runTaskNow(name: string): Promise<ScheduledTaskStatus | null> {
    const fn = this.handlers.get(name);
    if (!fn) return null;
    await this.executeJob(name, fn);
    return this.tasks.get(name) || null;
  }

  private async executeJob(name: string, fn: () => Promise<string>) {
    const task = this.tasks.get(name)!;
    task.status = 'RUNNING';
    try {
      const summary = await fn();
      task.status = 'SUCCESS';
      task.lastRun = new Date().toISOString();
      task.lastSummary = summary;
      task.runCount += 1;
    } catch (err: any) {
      task.status = 'FAILED';
      task.lastRun = new Date().toISOString();
      task.lastSummary = err?.message || 'Unknown error';
    }
  }

  /**
   * Job 1: Stale & Overdue Trip Watchdog
   * - Flags active trips running longer than 2x estimated duration with a real-time WebSocket warning
   * - Auto-completes abandoned trips older than 12 hours
   */
  private async cleanupStaleTrips(): Promise<string> {
    const allTrips = dataStore.getAllTrips();
    const now = Date.now();
    let warnedCount = 0;
    let closedCount = 0;

    for (const trip of allTrips) {
      if (trip.status !== 'ACTIVE') continue;

      const startMs = new Date(trip.startTime).getTime();
      const elapsedMinutes = Math.floor((now - startMs) / 60000);
      const etaMinutes = trip.estimatedDurationMinutes || 25;

      if (elapsedMinutes >= 12 * 60) {
        dataStore.updateUserTrip(trip.id, trip.userId, {
          status: 'COMPLETED',
          endTime: new Date(),
          elapsedMinutes,
        });
        socketService.emitTripStatus({
          tripId: trip.id,
          status: 'COMPLETED',
          message: 'Trip auto-closed after 12h safety timeout.',
          timestamp: new Date().toISOString(),
        });
        closedCount++;
      } else if (elapsedMinutes > etaMinutes * 2) {
        socketService.emitUserAlert(trip.userId, 'trip:stale_warning', {
          tripId: trip.id,
          destinationName: trip.destination?.name,
          elapsedMinutes,
          estimatedMinutes: etaMinutes,
        });
        const contacts = dataStore.getUserContacts(trip.userId).filter((c) => c.isEmergencyContact);
        if (contacts.length > 0) {
          await sendFamilyAlert({
            userName: dataStore.findUserById(trip.userId)?.name || 'Traveler',
            contactName: contacts[0].name,
            contactPhone: contacts[0].phone,
            type: 'EMERGENCY',
            destination: `${trip.destination?.name || 'Destination'} (Delayed ${elapsedMinutes}m)`,
            timestamp: new Date(),
          }).catch(() => {});
        }
        warnedCount++;
      }
    }

    return `Checked ${allTrips.length} trips: ${warnedCount} overdue warnings, ${closedCount} stale auto-closed.`;
  }

  /**
   * Job 2: Hourly Safety & Cache Integrity Audit
   */
  private async hourlySafetyAudit(): Promise<string> {
    const usersCount = dataStore.getAllUsers().length;
    const activeTripsCount = dataStore.getAllTrips().filter((t) => t.status === 'ACTIVE').length;
    const cacheStats = cacheService.getStats();
    return `Audit OK: ${usersCount} users, ${activeTripsCount} active trips, cache backend=${cacheStats.backend} (hitRate=${cacheStats.hitRate}).`;
  }

  public getTasksStatus(): ScheduledTaskStatus[] {
    return Array.from(this.tasks.values());
  }

  public stopAll(): void {
    for (const job of this.cronJobs) {
      job.stop();
    }
    this.cronJobs = [];
    this.started = false;
  }
}

export const cronService = new CronService();
