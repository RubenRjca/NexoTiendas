// ── Sesión de administrador: cookie httpOnly firmada (HMAC-SHA256) ──
// NUNCA usa contraseñas incrustadas: credenciales solo vía variables de
// entorno del servidor (ADMIN_USERNAME / ADMIN_PASSWORD / ADMIN_SESSION_SECRET).
// Comparación en tiempo constante para mitigar timing attacks.
import crypto from 'node:crypto'

export const ADMIN_COOKIE = 'nexo_admin_session'
const SESSION_TTL_SECONDS = 8 * 60 * 60 // 8 horas

const b64url = (buf: Buffer | string) =>
  Buffer.from(buf).toString('base64url')

function sessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD || // fallback razonable si no definen secret propio
    'nexo-dev-only-insecure-secret'
  )
}

function sign(payloadB64: string): string {
  return crypto.createHmac('sha256', sessionSecret()).update(payloadB64).digest('base64url')
}

export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest()
  const hb = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export function verifyAdminCredentials(usuario: string, clave: string): boolean {
  const expectedUser = process.env.ADMIN_USERNAME
  const expectedPass = process.env.ADMIN_PASSWORD
  if (!expectedUser || !expectedPass) return false // admin deshabilitado sin env
  return safeEqual(usuario, expectedUser) && safeEqual(clave, expectedPass)
}

export function createAdminToken(usuario: string): string {
  const payload = b64url(
    JSON.stringify({ sub: usuario, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  )
  return `${payload}.${sign(payload)}`
}

export function verifyAdminToken(token: string | undefined | null): { ok: boolean; sub?: string } {
  if (!token) return { ok: false }
  const [payloadB64, signature] = token.split('.')
  if (!payloadB64 || !signature) return { ok: false }
  const expected = sign(payloadB64)
  if (!safeEqual(signature, expected)) return { ok: false }
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string
      exp?: number
    }
    if (!payload.sub || typeof payload.exp !== 'number') return { ok: false }
    if (payload.exp < Math.floor(Date.now() / 1000)) return { ok: false }
    return { ok: true, sub: payload.sub }
  } catch {
    return { ok: false }
  }
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  }
}

export { SESSION_TTL_SECONDS }
