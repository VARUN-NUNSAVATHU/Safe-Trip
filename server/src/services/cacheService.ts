import Redis from 'ioredis';
import { ENV } from '../config/env.js';

interface MemoryEntry {
  value: string;
  expiresAt: number;
}

/**
 * Distributed Cache Service (Redis via ioredis + Cache-Aside + Automatic Fallback)
 * Connects to Redis when REDIS_URL is configured; degrades cleanly to TTL in-memory store offline.
 */
export class CacheService {
  private redisClient: Redis | null = null;
  private redisConnected = false;
  private inMemoryStore: Map<string, MemoryEntry> = new Map();
  private hits = 0;
  private misses = 0;
  private keyPrefix = 'safetrip:';

  constructor() {
    if (ENV.REDIS_URL && ENV.NODE_ENV !== 'test') {
      this.initRedis(ENV.REDIS_URL);
    }
  }

  public initRedis(redisUrl: string): void {
    try {
      this.redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: 1,
        connectTimeout: 2500,
        retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 1000)),
        lazyConnect: true,
      });

      this.redisClient.on('ready', () => {
        this.redisConnected = true;
        console.log('[SafeTrip Cache] Redis connected');
      });

      this.redisClient.on('error', (err) => {
        if (this.redisConnected) {
          console.warn('[SafeTrip Cache] Redis error, using memory fallback:', err.message);
        }
        this.redisConnected = false;
      });

      this.redisClient.connect().catch(() => {
        this.redisConnected = false;
      });
    } catch {
      this.redisConnected = false;
    }
  }

  private fullKey(key: string): string {
    return `${this.keyPrefix}${key}`;
  }

  async get<T = any>(key: string): Promise<T | null> {
    const namespacedKey = this.fullKey(key);

    if (this.redisClient && this.redisConnected) {
      try {
        const raw = await this.redisClient.get(namespacedKey);
        if (raw !== null) {
          this.hits += 1;
          return JSON.parse(raw) as T;
        }
        this.misses += 1;
        return null;
      } catch {
        this.redisConnected = false;
      }
    }

    const entry = this.inMemoryStore.get(namespacedKey);
    if (!entry) {
      this.misses += 1;
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.inMemoryStore.delete(namespacedKey);
      this.misses += 1;
      return null;
    }

    this.hits += 1;
    return JSON.parse(entry.value) as T;
  }

  async set(key: string, value: any, ttlSeconds = 300): Promise<void> {
    const namespacedKey = this.fullKey(key);
    const serialized = JSON.stringify(value);

    if (this.redisClient && this.redisConnected) {
      try {
        await this.redisClient.set(namespacedKey, serialized, 'EX', Math.max(1, ttlSeconds));
        return;
      } catch {
        this.redisConnected = false;
      }
    }

    this.inMemoryStore.set(namespacedKey, {
      value: serialized,
      expiresAt: Date.now() + Math.max(1, ttlSeconds) * 1000,
    });
  }

  async del(key: string): Promise<void> {
    const namespacedKey = this.fullKey(key);
    this.inMemoryStore.delete(namespacedKey);

    if (this.redisClient && this.redisConnected) {
      try {
        await this.redisClient.del(namespacedKey);
      } catch {
        this.redisConnected = false;
      }
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    const fullPrefix = this.fullKey(prefix);
    for (const k of Array.from(this.inMemoryStore.keys())) {
      if (k.startsWith(fullPrefix)) {
        this.inMemoryStore.delete(k);
      }
    }

    if (this.redisClient && this.redisConnected) {
      try {
        const keys = await this.redisClient.keys(`${fullPrefix}*`);
        if (keys.length > 0) {
          await this.redisClient.del(...keys);
        }
      } catch {
        this.redisConnected = false;
      }
    }
  }

  /**
   * Cache-Aside helper: returns cached value or invokes fetcher and stores result.
   */
  async remember<T>(key: string, ttlSeconds: number, fetcher: () => Promise<T>): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }
    const fresh = await fetcher();
    await this.set(key, fresh, ttlSeconds);
    return fresh;
  }

  getStats() {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? `${((this.hits / total) * 100).toFixed(1)}%` : '0%';
    return {
      backend: this.redisConnected ? 'redis' : 'memory-fallback',
      redisConnected: this.redisConnected,
      hits: this.hits,
      misses: this.misses,
      hitRate,
      keysCount: this.inMemoryStore.size,
    };
  }

  async disconnect(): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.quit().catch(() => {});
      this.redisClient = null;
      this.redisConnected = false;
    }
  }
}

export const cacheService = new CacheService();
