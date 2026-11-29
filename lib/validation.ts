// ── Validación y saneamiento central (cliente y servidor) ───────
import type { LeadInput, Plan } from '@/types'

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g

/** Recorta, elimina caracteres de control, colapsa espacios y limita longitud. */
export function sanitizeText(input: unknown, maxLength = 200): string {
  if (typeof input !== 'string') return ''
  return input.replace(CONTROL_CHARS, '').replace(/\s+/g, ' ').trim().slice(0, maxLength)
}

/** Normaliza para búsquedas: minúsculas y sin tildes/diacríticos. */
export function normalizeForSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Escapa texto para interpolar en URLs wa.me/mailto (encodeURIComponent cubre). */
export const encodeParam = (s: string) => encodeURIComponent(sanitizeText(s, 300))

export function isValidPlan(p: unknown): p is Plan {
  return p === 'basico' || p === 'destacado' || p === 'vip'
}

/** Teléfono venezolano móvil/fijo: 04xx/02xx + 7 dígitos, con prefijo opcional +58 o 0212. */
export function isValidPhoneVE(raw: unknown): boolean {
  const digits = sanitizeText(raw, 30).replace(/[^\d+]/g, '')
  return /^(\+?58)?(0?2\d{2}|0?4\d{2})\d{7}$/.test(digits)
}

/** wa.me number: solo dígitos, con código país (8–15 dígitos). */
export function normalizeWhatsapp(raw: unknown): string {
  return sanitizeText(raw, 30).replace(/\D/g, '').slice(0, 15)
}

/** URL http(s) segura. Rechaza javascript:, data:, file:, etc. */
export function isSafeHttpUrl(raw: unknown): boolean {
  const s = sanitizeText(raw, 500)
  if (!s) return false
  try {
    const u = new URL(s)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function sanitizeUrl(raw: unknown): string | null {
  const s = sanitizeText(raw, 500)
  return isSafeHttpUrl(s) ? s : null
}

export interface FieldErrors { [field: string]: string }

// ── Validación del formulario "Publicar mi tienda" ──────────────
export function validateLead(input: Partial<Record<keyof LeadInput, unknown>>): {
  ok: boolean
  errors: FieldErrors
  value?: LeadInput
} {
  const errors: FieldErrors = {}
  const businessName = sanitizeText(input.businessName, 120)
  const businessType = sanitizeText(input.businessType, 80)
  const state = sanitizeText(input.state, 60)
  const city = sanitizeText(input.city, 80)
  const phone = sanitizeText(input.phone, 30)
  const message = sanitizeText(input.message ?? '', 600) || null
  const websiteRaw = sanitizeText(input.website ?? '', 300)
  const website = websiteRaw ? sanitizeUrl(websiteRaw) : null

  if (businessName.length < 3) errors.businessName = 'Ingresa el nombre del negocio (mín. 3 caracteres).'
  if (businessType.length < 3) errors.businessType = 'Indica el tipo de comercio u oficio (ej.: arepería, repuestos, electricista).'
  if (!state) errors.state = 'Selecciona el estado.'
  if (!city) errors.city = 'Indica la ciudad.'
  if (!isValidPhoneVE(phone)) errors.phone = 'Teléfono venezolano inválido. Ej.: 0412-5550100 o +58 412 555 0100.'
  if (websiteRaw && !website) errors.website = 'Enlace inválido. Debe iniciar con http:// o https://'
  if (!isValidPlan(input.plan)) errors.plan = 'Selecciona un plan válido.'

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    errors: {},
    value: {
      businessName,
      businessType,
      state,
      city,
      phone,
      website,
      plan: input.plan as Plan,
      message,
    },
  }
}

// ── Validación de tienda (admin) ────────────────────────────────
export interface StoreFormValue {
  name: string
  offer: string
  description: string
  category: string
  state: string
  city: string
  zone: string
  address: string
  phone: string
  whatsapp: string
  url: string | null
  plan: Plan
  priority: number
  hours: string
  logoUrl: string | null
  tags: string[]
  active: boolean
}

export function validateStoreForm(input: Record<string, unknown>): {
  ok: boolean
  errors: FieldErrors
  value?: StoreFormValue
} {
  const errors: FieldErrors = {}
  const name = sanitizeText(input.name, 120)
  const offer = sanitizeText(input.offer, 160)
  const description = sanitizeText(input.description, 600)
  const category = sanitizeText(input.category, 40)
  const state = sanitizeText(input.state, 60)
  const city = sanitizeText(input.city, 80)
  const zone = sanitizeText(input.zone, 80)
  const address = sanitizeText(input.address, 200)
  const phone = sanitizeText(input.phone, 30)
  const whatsapp = normalizeWhatsapp(input.whatsapp)
  const url = input.url ? sanitizeUrl(input.url) : null
  const logoUrl = input.logoUrl ? sanitizeUrl(input.logoUrl) : null
  const hours = sanitizeText(input.hours, 120)
  const plan = isValidPlan(input.plan) ? input.plan : null
  const priority = Number.isFinite(Number(input.priority)) ? Math.max(0, Math.min(999, Math.trunc(Number(input.priority)))) : 0
  const tags = Array.isArray(input.tags)
    ? input.tags.map((t) => sanitizeText(t, 40)).filter(Boolean).slice(0, 20)
    : sanitizeText(input.tags, 300).split(',').map((t) => sanitizeText(t, 40)).filter(Boolean).slice(0, 20)
  const active = input.active === undefined ? true : Boolean(input.active)

  if (name.length < 3) errors.name = 'Nombre requerido (mín. 3 caracteres).'
  if (offer.length < 6) errors.offer = 'Resumen requerido ("Aquí compras…", mín. 6 caracteres).'
  if (description.length < 20) errors.description = 'Descripción requerida (mín. 20 caracteres).'
  if (!category) errors.category = 'Categoría requerida.'
  if (!state) errors.state = 'Estado requerido.'
  if (!city) errors.city = 'Ciudad requerida.'
  if (!isValidPhoneVE(phone)) errors.phone = 'Teléfono inválido.'
  if (whatsapp.length < 8) errors.whatsapp = 'WhatsApp inválido (solo dígitos con código país, ej.: 584125550100).'
  if (input.url && !url) errors.url = 'URL de la tienda inválida (http/https).'
  if (input.logoUrl && !logoUrl) errors.logoUrl = 'URL de logo inválida (http/https).'
  if (!plan) errors.plan = 'Plan inválido (basico | destacado | vip).'

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    errors: {},
    value: {
      name, offer, description, category, state, city, zone, address, phone, whatsapp,
      url, plan: plan as Plan, priority, hours, logoUrl, tags, active,
    },
  }
}
