interface CacheEntry {
  value: any;
  expiry?: number;
}

class CacheService {
  private store: Map<string, CacheEntry> = new Map();

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const expiry = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    this.store.set(key, { value, expiry });
  }

  async get<T = any>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (entry.expiry && Date.now() > entry.expiry) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async setex(key: string, seconds: number, value: any): Promise<void> {
    await this.set(key, value, seconds);
  }

  async exists(key: string): Promise<boolean> {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (entry.expiry && Date.now() > entry.expiry) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  async expire(key: string, seconds: number): Promise<void> {
    const entry = this.store.get(key);
    if (entry) {
      entry.expiry = Date.now() + seconds * 1000;
    }
  }

  async acquireLock(key: string, ttlSeconds: number = 30): Promise<boolean> {
    const entry = this.store.get(key);
    if (entry && (!entry.expiry || Date.now() < entry.expiry)) {
      return false;
    }
    this.store.set(key, { value: '1', expiry: Date.now() + ttlSeconds * 1000 });
    return true;
  }

  async releaseLock(key: string): Promise<void> {
    this.store.delete(key);
  }

  async addToSet(key: string, ...members: string[]): Promise<void> {
    const entry = this.store.get(key);
    const set = entry?.value || [];
    for (const member of members) {
      if (!set.includes(member)) {
        set.push(member);
      }
    }
    this.store.set(key, { value: set });
  }

  async removeFromSet(key: string, ...members: string[]): Promise<void> {
    const entry = this.store.get(key);
    if (!entry?.value) return;
    const set = entry.value as string[];
    const filtered = set.filter(m => !members.includes(m));
    this.store.set(key, { value: filtered });
  }

  async getSetMembers(key: string): Promise<string[]> {
    const entry = this.store.get(key);
    return entry?.value || [];
  }

  async increment(key: string): Promise<number> {
    const entry = this.store.get(key);
    const value = (entry?.value as number) || 0;
    const newValue = value + 1;
    this.store.set(key, { value: newValue });
    return newValue;
  }

  async decrement(key: string): Promise<number> {
    const entry = this.store.get(key);
    const value = (entry?.value as number) || 0;
    const newValue = value - 1;
    this.store.set(key, { value: newValue });
    return newValue;
  }

  async hset(key: string, field: string, value: any): Promise<void> {
    const entry = this.store.get(key);
    const hash = entry?.value || {};
    hash[field] = value;
    this.store.set(key, { value: hash });
  }

  async hget<T = any>(key: string, field: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry?.value) return null;
    return (entry.value as any)[field] || null;
  }

  async hgetall<T = any>(key: string): Promise<Record<string, T>> {
    const entry = this.store.get(key);
    return entry?.value || {};
  }

  async hdel(key: string, ...fields: string[]): Promise<void> {
    const entry = this.store.get(key);
    if (!entry?.value) return;
    const hash = entry.value as Record<string, any>;
    for (const field of fields) {
      delete hash[field];
    }
    this.store.set(key, { value: hash });
  }

  async zadd(key: string, score: number, member: string): Promise<void> {
    const entry = this.store.get(key);
    const sortedSet = entry?.value || [];
    const existing = sortedSet.find((item: any) => item.member === member);
    if (existing) {
      existing.score = score;
    } else {
      sortedSet.push({ score, member });
    }
    this.store.set(key, { value: sortedSet });
  }

  async zrangebyscore(key: string, min: number, max: number): Promise<string[]> {
    const entry = this.store.get(key);
    if (!entry?.value) return [];
    const sortedSet = entry.value as { score: number; member: string }[];
    return sortedSet
      .filter(item => item.score >= min && item.score <= max)
      .map(item => item.member);
  }

  async zrevrange(key: string, start: number, stop: number): Promise<string[]> {
    const entry = this.store.get(key);
    if (!entry?.value) return [];
    const sortedSet = entry.value as { score: number; member: string }[];
    return sortedSet
      .sort((a, b) => b.score - a.score)
      .slice(start, stop === -1 ? undefined : stop + 1)
      .map(item => item.member);
  }

  clear(): void {
    this.store.clear();
  }
}

export const cache = new CacheService();

export const cacheKeys = {
  userAvailability: (userId: string) => `availability:${userId}`,
  sessionLock: (sessionId: string) => `lock:session:${sessionId}`,
  userStreak: (userId: string) => `streak:${userId}`,
  activeMatch: (userId: string) => `match:${userId}`,
  onlineUsers: () => 'online:users'
};
