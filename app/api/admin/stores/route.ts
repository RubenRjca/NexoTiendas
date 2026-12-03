// /api/admin/stores — GET (listar) y POST (crear) tiendas del panel admin
import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { listStores, createStore } from '@/lib/store-repository'
import { validateStoreForm, validateOpeningHours, validateServiceModes } from '@/lib/validation'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import type { Store } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function requireAdmin(request: NextRequest) {
  return verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok
}

export async function GET(request: NextRequest) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  try {
    const { backend, stores } = await listStores()
    return NextResponse.json({ ok: true, backend, stores })
  } catch (err) {
    console.error('Error listando tiendas:', err)
    return NextResponse.json({ ok: false, error: 'Error interno consultando tiendas.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`admin-create:${clientIp(request.headers)}`, 30, 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: 'Demasiadas operaciones. Espera un momento.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 })
  }

  const raw = body as Record<string, unknown>
  const parsed = validateStoreForm(raw)
  if (!parsed.ok || !parsed.value) {
    return NextResponse.json({ ok: false, error: 'Revisa los campos marcados.', fieldErrors: parsed.errors }, { status: 422 })
  }

  const v = parsed.value
  const baseSlug = v.name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)
  const store: Omit<Store, 'id'> = {
    slug: `${baseSlug}-${Date.now().toString(36)}`,
    name: v.name,
    offer: v.offer,
    description: v.description,
    category: v.category as Store['category'],
    state: v.state,
    city: v.city,
    zone: v.zone,
    address: v.address,
    phone: v.phone,
    whatsapp: v.whatsapp,
    url: v.url ?? 'https://www.example.com',
    plan: v.plan,
    priority: v.priority,
    active: false, // hasta aprobación (status pending_review)
    rating: 5,
    reviews: 0,
    since: new Date().getFullYear(),
    hours: v.hours || 'Lun–Sáb 8:00–18:00',
    verified: false,
    verifiedAt: null,
    verifiedTier: 'none',
    // v3: las altas desde /admin entran en revisión y NO son públicas hasta
    // que administración las apruebe (botón "Aprobar" en el panel).
    status: 'pending_review',
    originType: v.originType,
    instagram: v.instagram,
    tiktok: v.tiktok,
    facebook: v.facebook,
    tags: v.tags,
    logoColor: '#A855F7',
    logoUrl: v.logoUrl,
    // v6: horario estructurado + modalidad (opcionales, aditivos)
    openingHours: raw.openingHours === undefined ? null : validateOpeningHours(raw.openingHours),
    serviceModes: raw.serviceModes === undefined ? undefined : validateServiceModes(raw.serviceModes),
  }

  try {
    const { backend, store: created } = await createStore(store)
    return NextResponse.json({ ok: true, backend, store: created }, { status: 201 })
  } catch (err) {
    console.error('Error creando tienda:', err)
    return NextResponse.json({ ok: false, error: 'No se pudo crear la tienda.' }, { status: 500 })
  }
}
