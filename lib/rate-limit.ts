// ── Rate limiting en memoria (ventana deslizante por clave) ─────
// Nota: en serverless cada instancia tiene su propia memoria; para
// límites globales usar Supabase/KV. Aun así protege contra ráfagas
// y abuso casual del mismo origen.
type Bucket = { timestamps: number[] }
const buckets = new Map<string, Bucket>()

const SWEEP_INTERVAL = 60_000
let lastSweep = Date.now()

function sweep(windowMs: number) {
  const now = Date.now()
  if (now - lastSweep < SWEEP_INTERVAL) return
  lastSweep = now
  for (const [key, bucket] of buckets) {
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs)
    if (bucket.timestamps.length === 0) buckets.delete(key)
  }
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  sweep(windowMs)
  const now = Date.now()
  const bucket = buckets.get(key) ?? { timestamps: [] }
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs)
  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0]
    buckets.set(key, bucket)
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    }
  }
  bucket.timestamps.push(now)
  buckets.set(key, bucket)
  return { allowed: true, remaining: limit - bucket.timestamps.length, retryAfterSeconds: 0 }
}

/** IP del cliente desde cabeceras de proxy (Vercel) — primera entrada. */
export function clientIp(headers: Headers): string {
  const fwd = headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0]?.trim().slice(0, 64) ?? 'unknown'
  return headers.get('x-real-ip')?.slice(0, 64) ?? 'unknown'
}
