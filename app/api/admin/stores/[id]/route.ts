// /api/admin/stores/[id] — PATCH (editar / activar / cambiar plan) · DELETE (desactivar)
import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { listStores, updateStore, deactivateStore } from '@/lib/store-repository'
import { validateStoreForm, isValidPlan, sanitizeText, validateOpeningHours, validateServiceModes } from '@/lib/validation'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import type { Store } from '@/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function requireAdmin(request: NextRequest) {
  return verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok
}

const PLAN_ONLY = new Set(['plan', 'priority', 'active', 'verified', 'verifiedTier', 'status'])

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const rl = rateLimit(`admin-patch:${clientIp(request.headers)}`, 60, 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: 'Demasiadas operaciones. Espera un momento.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } })
  }

  const id = sanitizeText(params.id, 80)
  if (!id) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 })
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: 'Cuerpo de petición inválido.' }, { status: 400 })
  }
  const patch = body as Record<string, unknown>

  try {
    // Edición rápida: solo plan / prioridad / estado activo
    if (Object.keys(patch).every((k) => PLAN_ONLY.has(k))) {
      const quick: Partial<Omit<Store, 'id'>> = {}
      if (patch.plan !== undefined) {
        if (!isValidPlan(patch.plan)) return NextResponse.json({ ok: false, error: 'Plan inválido (basico | destacado | vip).' }, { status: 422 })
        quick.plan = patch.plan
      }
      if (patch.priority !== undefined) {
        const n = Number(patch.priority)
        if (!Number.isFinite(n)) return NextResponse.json({ ok: false, error: 'Prioridad inválida.' }, { status: 422 })
        quick.priority = Math.max(0, Math.min(999, Math.trunc(n)))
      }
      if (patch.active !== undefined) quick.active = Boolean(patch.active)
      if (patch.verified !== undefined) quick.verified = Boolean(patch.verified)
      if (patch.verifiedTier !== undefined) {
        const t = String(patch.verifiedTier)
        if (!['none', 'verified', 'physical'].includes(t)) {
          return NextResponse.json({ ok: false, error: 'Nivel inválido (none | verified | physical).' }, { status: 422 })
        }
        quick.verifiedTier = t as Store['verifiedTier']
      }
      if (patch.status !== undefined) {
        const t = String(patch.status)
        if (!['active', 'pending_review', 'suspended'].includes(t)) {
          return NextResponse.json({ ok: false, error: 'Estado inválido (active | pending_review | suspended).' }, { status: 422 })
        }
        quick.status = t as Store['status']
        if (t === 'active') quick.suspendedReason = null
      }
      const { backend, store } = await updateStore(id, quick)
      if (!store) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })
      return NextResponse.json({ ok: true, backend, store })
    }

    // Edición completa: mezclar con el estado actual y validar todo el formulario
    const { stores } = await listStores()
    const current = stores.find((s) => s.id === id)
    if (!current) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })
    const merged = { ...current, ...patch, tags: patch.tags ?? current.tags }
    const parsed = validateStoreForm(merged)
    if (!parsed.ok || !parsed.value) {
      return NextResponse.json({ ok: false, error: 'Revisa los campos marcados.', fieldErrors: parsed.errors }, { status: 422 })
    }
    const v = parsed.value
    const { backend, store } = await updateStore(id, {
      name: v.name, offer: v.offer, description: v.description, category: v.category as Store['category'],
      state: v.state, city: v.city, zone: v.zone, address: v.address, phone: v.phone, whatsapp: v.whatsapp,
      url: v.url ?? current.url, plan: v.plan, priority: v.priority, hours: v.hours,
      logoUrl: v.logoUrl, tags: v.tags, active: v.active,
      instagram: v.instagram, tiktok: v.tiktok, facebook: v.facebook, originType: v.originType,
      openingHours: patch.openingHours === undefined ? current.openingHours : validateOpeningHours(patch.openingHours),
      serviceModes: patch.serviceModes === undefined ? current.serviceModes : validateServiceModes(patch.serviceModes),
      verified: patch.verified === undefined ? current.verified : Boolean(patch.verified),
      verifiedTier: (patch.verifiedTier as Store['verifiedTier']) ?? current.verifiedTier,
      status: (patch.status as Store['status']) ?? current.status,
    })
    return NextResponse.json({ ok: true, backend, store })
  } catch (err) {
    console.error('Error actualizando tienda:', err)
    return NextResponse.json({ ok: false, error: 'No se pudo actualizar la tienda.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  if (!requireAdmin(request)) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const id = sanitizeText(params.id, 80)
  if (!id) return NextResponse.json({ ok: false, error: 'Identificador inválido.' }, { status: 400 })
  try {
    const { backend, ok } = await deactivateStore(id)
    if (!ok) return NextResponse.json({ ok: false, error: 'Tienda no encontrada.' }, { status: 404 })
    return NextResponse.json({ ok: true, backend, message: 'Tienda desactivada (no se borra, se conserva el historial).' })
  } catch (err) {
    console.error('Error desactivando tienda:', err)
    return NextResponse.json({ ok: false, error: 'No se pudo desactivar la tienda.' }, { status: 500 })
  }
}
