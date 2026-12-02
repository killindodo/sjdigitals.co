export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly resetAtMs: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiterOptions {
  readonly maxRequests?: number;
  readonly windowMs?: number;
  readonly maxEntries?: number;
}

export interface RateLimiter {
  readonly maxRequests: number;
  readonly windowMs: number;
  check(key: string, nowMs?: number): RateLimitResult;
  prune(nowMs?: number): number;
  reset(key?: string): void;
  size(): number;
}

export type HeaderSource =
  | Headers
  | Readonly<Record<string, string | readonly string[] | undefined>>;

const DEFAULT_MAX_REQUESTS = 5;
const DEFAULT_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_MAX_ENTRIES = 5000;

function readHeader(headers: HeaderSource, name: string): string | null {
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name);
  }

  const record = headers as Record<string, string | readonly string[] | undefined>;
  const targetLower = name.toLowerCase();
  for (const [key, value] of Object.entries(record)) {
    if (key.toLowerCase() === targetLower && value !== undefined) {
      if (Array.isArray(value)) {
        return value[0] ?? null;
      }
      return typeof value === "string" ? value : null;
    }
  }
  return null;
}

function normalizeIpCandidate(rawCandidate: string): string | null {
  let candidate = rawCandidate.trim();
  if (!candidate || candidate.length > 80) {
    return null;
  }

  if (candidate.startsWith("[")) {
    const closingBracket = candidate.indexOf("]");
    if (closingBracket > 1) {
      candidate = candidate.slice(1, closingBracket);
    }
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d{1,5}$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  if (candidate.toLowerCase().startsWith("::ffff:")) {
    candidate = candidate.slice(7);
  }

  if (!/^[0-9a-fA-F:.]{2,64}$/.test(candidate)) {
    return null;
  }

  return candidate.toLowerCase();
}

/**
 * Safely extracts the client IP from proxy headers (`x-forwarded-for`, `x-real-ip`), falling back to `'unknown'`.
 */
export function extractClientIp(headers: HeaderSource): string {
  for (const singleIpHeader of ["cf-connecting-ip", "x-vercel-forwarded-for"] as const) {
    const rawValue = readHeader(headers, singleIpHeader);
    if (rawValue) {
      const firstToken = rawValue.split(",")[0];
      if (firstToken) {
        const normalized = normalizeIpCandidate(firstToken);
        if (normalized) {
          return normalized;
        }
      }
    }
  }

  const forwardedFor = readHeader(headers, "x-forwarded-for");
  if (forwardedFor) {
    const firstToken = forwardedFor.split(",")[0];
    if (firstToken) {
      const normalized = normalizeIpCandidate(firstToken);
      if (normalized) {
        return normalized;
      }
    }
  }

  const realIp = readHeader(headers, "x-real-ip");
  if (realIp) {
    const normalized = normalizeIpCandidate(realIp);
    if (normalized) {
      return normalized;
    }
  }

  return "unknown";
}

/**
 * Creates a bounded in-memory sliding-window rate limiter with stale-entry pruning.
 */
export function createRateLimiter(options: RateLimiterOptions = {}): RateLimiter {
  const maxRequests = Math.max(1, Math.floor(options.maxRequests ?? DEFAULT_MAX_REQUESTS));
  const windowMs = Math.max(1000, Math.floor(options.windowMs ?? DEFAULT_WINDOW_MS));
  const maxEntries = Math.max(10, Math.floor(options.maxEntries ?? DEFAULT_MAX_ENTRIES));

  const buckets = new Map<string, number[]>();
  let lastPruneAtMs = 0;

  function prune(nowMs: number = Date.now()): number {
    const cutoff = nowMs - windowMs;
    let removed = 0;

    for (const [key, timestamps] of buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        buckets.delete(key);
        removed += 1;
      } else if (active.length !== timestamps.length) {
        buckets.set(key, active);
      }
    }

    lastPruneAtMs = nowMs;
    return removed;
  }

  function evictOldestIfFull(): void {
    while (buckets.size >= maxEntries) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      buckets.delete(oldestKey);
    }
  }

  function check(rawKey: string, nowMs: number = Date.now()): RateLimitResult {
    const key = rawKey.trim().slice(0, 80) || "unknown";

    if (nowMs - lastPruneAtMs >= windowMs || buckets.size >= maxEntries) {
      prune(nowMs);
    }

    const cutoff = nowMs - windowMs;
    const existing = buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= maxRequests) {
      // Refresh LRU position while keeping active timestamps intact.
      buckets.delete(key);
      buckets.set(key, active);

      const oldestTs = active[0] ?? nowMs;
      const resetAtMs = oldestTs + windowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));

      return {
        allowed: false,
        remaining: 0,
        resetAtMs,
        retryAfterSeconds,
      };
    }

    if (!buckets.has(key)) {
      evictOldestIfFull();
    } else {
      buckets.delete(key);
    }

    const updated = [...active, nowMs];
    buckets.set(key, updated);

    const oldestTs = updated[0] ?? nowMs;
    const resetAtMs = oldestTs + windowMs;

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - updated.length),
      resetAtMs,
      retryAfterSeconds: 0,
    };
  }

  function reset(key?: string): void {
    if (key !== undefined) {
      buckets.delete(key);
      return;
    }
    buckets.clear();
    lastPruneAtMs = 0;
  }

  function size(): number {
    return buckets.size;
  }

  return {
    maxRequests,
    windowMs,
    check,
    prune,
    reset,
    size,
  };
}

export const inquiryRateLimiter: RateLimiter = createRateLimiter({
  maxRequests: DEFAULT_MAX_REQUESTS,
  windowMs: DEFAULT_WINDOW_MS,
  maxEntries: DEFAULT_MAX_ENTRIES,
});
