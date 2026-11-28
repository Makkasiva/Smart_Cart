class CacheService {
  constructor(defaultTTL = 60 * 1000) {
    this.defaultTTL = defaultTTL;
    this.cache = new Map();
    this.hits = 0;
    this.misses = 0;
    this.deletions = 0;
    this.expiredEntries = 0;
  }

  _now() {
    return Date.now();
  }

  _isExpired(entry) {
    return !entry || entry.expiryTime <= this._now();
  }

  set(key, value, ttl = this.defaultTTL) {
    const expiryTime = this._now() + ttl;
    this.cache.set(key, { key, value, expiryTime });
    return value;
  }

  get(key) {
    const entry = this.cache.get(key);

    if (!entry) {
      this.misses += 1;
      return null;
    }

    if (this._isExpired(entry)) {
      this.cache.delete(key);
      this.expiredEntries += 1;
      this.misses += 1;
      return null;
    }

    this.hits += 1;
    return entry.value;
  }

  delete(key) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
      this.deletions += 1;
      return true;
    }
    return false;
  }

  clear() {
    const removedCount = this.cache.size;
    this.cache.clear();
    this.deletions += removedCount;
    return true;
  }

  invalidatePrefix(prefix) {
    let deleted = 0;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
        deleted += 1;
      }
    }
    this.deletions += deleted;
    return deleted;
  }

  getStats() {
    const size = this.cache.size;
    const totalRequests = this.hits + this.misses;
    const hitRatio = totalRequests > 0 ? (this.hits / totalRequests) * 100 : 0;

    return {
      size,
      hits: this.hits,
      misses: this.misses,
      deletions: this.deletions,
      expiredEntries: this.expiredEntries,
      hitRatio: Number(hitRatio.toFixed(2)),
    };
  }
}

module.exports = new CacheService();
