import type { NextRequest } from 'next/server';

type Bucket = {
  timestamps: number[];
};

type GlobalWithBuckets = typeof globalThis & {
  __qomRateBuckets?: Map<string, Bucket>;
};

function getBuckets(): Map<string, Bucket> {
  const globalStore = globalThis as GlobalWithBuckets;
  if (!globalStore.__qomRateBuckets) {
    globalStore.__qomRateBuckets = new Map();
  }
  return globalStore.__qomRateBuckets;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const buckets = getBuckets();
  const now = Date.now();
  const cutoff = now - windowMs;

  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets) {
      const fresh = bucket.timestamps.filter((time) => time > cutoff);
      if (fresh.length === 0) buckets.delete(bucketKey);
      else bucket.timestamps = fresh;
    }
  }

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((time) => time > cutoff);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    buckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getRequestIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip')?.trim() || 'local';
}
