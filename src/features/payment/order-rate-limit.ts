import "server-only";

// Rate limit sederhana in-memory untuk pembuatan pesanan publik.
// Catatan: tidak bertahan restart & tidak terkoordinasi antar instance;
// ganti ke Redis/DB untuk deployment multi-instance. (Sama seperti login.)
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_PER_WINDOW = 10;
const WINDOW_MS = 60 * 1000;

export function checkOrderRateLimit(key: string) {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true as const };
  }

  if (current.count >= MAX_PER_WINDOW) {
    return { allowed: false as const, retryAfterMs: current.resetAt - now };
  }

  current.count += 1;
  return { allowed: true as const };
}
