interface RateLimitBucket {
  failures: number[];
}

const buckets = new Map<string, RateLimitBucket>();

// Periodically prune stale buckets to prevent unbounded memory growth
function pruneBucket(bucket: RateLimitBucket, now: number, windowMs: number) {
  bucket.failures = bucket.failures.filter((ts) => now - ts < windowMs);
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

/**
 * Sliding-window failure rate limiter for authentication & 6-digit PIN verification.
 */
export function checkRateLimit(
  key: string,
  maxFailures = 5,
  windowMs = 15 * 60 * 1000
): RateLimitCheckResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket) {
    return { allowed: true, retryAfterSeconds: 0, remainingAttempts: maxFailures };
  }

  pruneBucket(bucket, now, windowMs);
  if (bucket.failures.length === 0) {
    buckets.delete(key);
    return { allowed: true, retryAfterSeconds: 0, remainingAttempts: maxFailures };
  }

  if (bucket.failures.length >= maxFailures) {
    const oldest = bucket.failures[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return {
      allowed: false,
      retryAfterSeconds,
      remainingAttempts: 0,
    };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, maxFailures - bucket.failures.length),
  };
}

export function recordRateLimitFailure(key: string, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const bucket = buckets.get(key) || { failures: [] };
  pruneBucket(bucket, now, windowMs);
  bucket.failures.push(now);
  buckets.set(key, bucket);
}

export function clearRateLimit(key: string) {
  buckets.delete(key);
}
