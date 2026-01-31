interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

class SimpleCache {
  private cache = new Map<string, CacheEntry<any>>();
  private defaultTTL = 60 * 1000; // 1 minute default

  set<T>(key: string, data: T, ttlMs: number = this.defaultTTL): void {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttlMs,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data as T;
  }

  invalidate(key: string): void {
    this.cache.delete(key);
  }

  invalidatePrefix(prefix: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
  }

  clear(): void {
    this.cache.clear();
  }
}

export const cache = new SimpleCache();

export const CACHE_KEYS = {
  PONDS: 'ponds',
  SHRIMP_TYPES: 'catalogs:shrimp-types',
  FEED_TYPES: 'catalogs:feed-types',
  TREATMENT_TYPES: 'catalogs:treatment-types',
  SUPPLEMENT_TYPES: 'catalogs:supplement-types',
  DIAGNOSIS_TYPES: 'catalogs:diagnosis-types',
  ALERT_RULES: 'alert-rules',
  HARVEST_SETTINGS: 'catalogs:harvest-summary-settings',
};

export const CACHE_TTL = {
  CATALOGS: 5 * 60 * 1000,  // 5 minutes for catalogs
  PONDS: 2 * 60 * 1000,     // 2 minutes for ponds
  SETTINGS: 5 * 60 * 1000,  // 5 minutes for settings
};
