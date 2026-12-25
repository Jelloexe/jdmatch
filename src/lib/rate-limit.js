import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
const DEFAULT_LIMIT = 5;
const DEFAULT_WINDOW_MS = 60_000;
let cachedUpstashLimiter = null;
function getUpstashLimiter() {
    if (cachedUpstashLimiter)
        return cachedUpstashLimiter;
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token)
        return null;
    const redis = new Redis({ url, token });
    cachedUpstashLimiter = new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(DEFAULT_LIMIT, "60 s"),
        analytics: true,
        prefix: "jdmatch:ratelimit",
    });
    return cachedUpstashLimiter;
}
// In-memory sliding-window fallback for local development without Redis
const localBuckets = new Map();
export function checkInMemoryRateLimit(identifier, limit = DEFAULT_LIMIT, windowMs = DEFAULT_WINDOW_MS, now = Date.now()) {
    const windowStart = now - windowMs;
    const existing = (localBuckets.get(identifier) ?? []).filter((ts) => ts > windowStart);
    if (existing.length >= limit) {
        const oldest = existing[0] ?? now;
        localBuckets.set(identifier, existing);
        return {
            success: false,
            limit,
            remaining: 0,
            resetAtMs: oldest + windowMs,
        };
    }
    existing.push(now);
    localBuckets.set(identifier, existing);
    return {
        success: true,
        limit,
        remaining: Math.max(0, limit - existing.length),
        resetAtMs: now + windowMs,
    };
}
export function clearInMemoryRateLimits() {
    localBuckets.clear();
}
/**
 * Checks rate limit via Upstash Redis in production, falling back to an
 * in-memory sliding window when Upstash credentials are not configured.
 */
export async function checkAnalyzeRateLimit(identifier) {
    const upstash = getUpstashLimiter();
    if (upstash) {
        const res = await upstash.limit(identifier);
        return {
            success: res.success,
            limit: res.limit,
            remaining: res.remaining,
            resetAtMs: res.reset,
        };
    }
    return checkInMemoryRateLimit(identifier);
}
export function extractClientIdentifier(request, userId) {
    if (userId)
        return `user:${userId}`;
    const forwarded = request.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "127.0.0.1";
    return `ip:${ip}`;
}
