// /api/geo — Detección de ubicación del visitante (cabeceras de Vercel)
// Vercel inyecta x-vercel-ip-country / x-vercel-ip-country-region / x-vercel-ip-city
// en cada request. En local/preview devuelve null y el cliente usa su selector
// o el país por defecto. El visitante puede cambiar país/región/ciudad cuando quiera.
import { NextRequest, NextResponse } from 'next/server'
import { countryByCode } from '@/lib/geo'
import { rateLimit, clientIp } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const rl = rateLimit(`geo:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) return NextResponse.json({ ok: false, error: 'Demasiadas consultas.' }, { status: 429 })

  const countryRaw = (request.headers.get('x-vercel-ip-country') ?? '').toUpperCase().slice(0, 2)
  const region = decodeURIComponentSafe(request.headers.get('x-vercel-ip-country-region') ?? '').slice(0, 80)
  const city = decodeURIComponentSafe(request.headers.get('x-vercel-ip-city') ?? '').slice(0, 80)

  const def = countryByCode(countryRaw)
  if (!def) return NextResponse.json({ ok: true, detected: null })
  return NextResponse.json({ ok: true, detected: { country: def.code, region: region || null, city: city || null } })
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
