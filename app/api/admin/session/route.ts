// POST /api/admin/session — login de administrador (cookie httpOnly firmada)
// DELETE /api/admin/session — cerrar sesión
import { NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_COOKIE, adminCookieOptions, createAdminToken, verifyAdminCredentials,
} from '@/lib/admin-auth'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { sanitizeText } from '@/lib/validation'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers)
  const rl = rateLimit(`admin-login:${ip}`, 5, 5 * 60 * 1000)
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } },
    )
  }

  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { ok: false, error: 'Panel deshabilitado: configura ADMIN_USERNAME y ADMIN_PASSWORD en el entorno del servidor.' },
      { status: 503 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 })
  }

  const usuario = sanitizeText((body as Record<string, unknown>)?.usuario, 80)
  const clave = sanitizeText((body as Record<string, unknown>)?.clave, 120)
  if (!usuario || !clave) {
    return NextResponse.json({ ok: false, error: 'Usuario y clave son requeridos.' }, { status: 400 })
  }

  if (!verifyAdminCredentials(usuario, clave)) {
    // Mensaje genérico: no revela si el usuario existe
    return NextResponse.json({ ok: false, error: 'Credenciales inválidas.' }, { status: 401 })
  }

  const token = createAdminToken(usuario)
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, token, adminCookieOptions())
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, '', { ...adminCookieOptions(), maxAge: 0 })
  return res
}
