// ── Validación y saneamiento central (cliente y servidor) ───────
import type { AnnouncementKind, JobJornada, LeadInput, OriginType, Plan } from '@/types'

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
  const originType: OriginType = input.originType === 'web_client' ? 'web_client' : 'app_direct'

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
      originType,
    },
  }
}

// ── Validación de tienda (admin) ────────────────────────────────
/** Campo opcional http(s): vacío → null válido; presente → debe ser segura. */
function optionalSafeUrl(raw: unknown, max = 300): string | null | undefined {
  const s = sanitizeText(raw, max)
  if (!s) return null
  return sanitizeUrl(s) ?? undefined // undefined = inválida
}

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
  instagram: string | null
  tiktok: string | null
  facebook: string | null
  originType: OriginType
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
  const instagram = optionalSafeUrl(input.instagram, 300)
  const tiktok = optionalSafeUrl(input.tiktok, 300)
  const facebook = optionalSafeUrl(input.facebook, 300)
  const originType: OriginType = input.originType === 'web_client' ? 'web_client' : 'app_direct'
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
  if (instagram === undefined) errors.instagram = 'Instagram debe ser una URL http(s) válida.'
  if (tiktok === undefined) errors.tiktok = 'TikTok debe ser una URL http(s) válida.'
  if (facebook === undefined) errors.facebook = 'Facebook debe ser una URL http(s) válida.'
  if (!plan) errors.plan = 'Plan inválido (basico | destacado | vip).'

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return {
    ok: true,
    errors: {},
    value: {
      name, offer, description, category, state, city, zone, address, phone, whatsapp,
      url, plan: plan as Plan, priority, hours, logoUrl,
      instagram: instagram ?? null, tiktok: tiktok ?? null, facebook: facebook ?? null,
      originType, tags, active,
    },
  }
}

// ── Validación de anuncios (promoción/premio) ────────────────────
export interface AnnouncementFormValue {
  storeSlug: string
  type: AnnouncementKind
  title: string
  description: string
  imageUrl: string | null
  expiresAt: string // ISO
}

export function validateAnnouncement(input: Record<string, unknown>): {
  ok: boolean
  errors: FieldErrors
  value?: AnnouncementFormValue
} {
  const errors: FieldErrors = {}
  const storeSlug = sanitizeText(input.storeSlug, 80)
  const type = input.type === 'prize' ? 'prize' : input.type === 'promo' ? 'promo' : null
  const title = sanitizeText(input.title, 120)
  const description = sanitizeText(input.description, 500)
  const imageUrl = optionalSafeUrl(input.imageUrl, 400)
  const expiresAt = typeof input.expiresAt === 'string' ? input.expiresAt : ''
  const t = Date.parse(expiresAt)
  const now = Date.now()

  if (!storeSlug) errors.storeSlug = 'Selecciona la tienda.'
  if (!type) errors.type = 'Tipo inválido (promo | premio).'
  if (title.length < 6) errors.title = 'Título requerido (mín. 6 caracteres).'
  if (description.length < 12) errors.description = 'Describe el anuncio (mín. 12 caracteres).'
  if (imageUrl === undefined) errors.imageUrl = 'Imagen debe ser una URL http(s) válida.'
  if (!Number.isFinite(t)) errors.expiresAt = 'Vigencia inválida.'
  else if (t <= now) errors.expiresAt = 'La vigencia debe estar en el futuro.'
  else if (t > now + 60 * 86_400_000) errors.expiresAt = 'La vigencia máxima es de 60 días.'

  if (Object.keys(errors).length > 0 || !type) return { ok: false, errors }
  return {
    ok: true,
    errors: {},
    value: { storeSlug, type, title, description, imageUrl: imageUrl ?? null, expiresAt: new Date(t).toISOString() },
  }
}

// ── Validación de vacantes ───────────────────────────────────────
export interface JobFormValue {
  storeSlug: string
  title: string
  description: string
  jornada: JobJornada
  category: string
  state: string
  city: string
  salary: string | null
  expiresAt: string // ISO
}

export function isValidJornada(j: unknown): j is JobJornada {
  return j === 'tiempo_completo' || j === 'tiempo_parcial' || j === 'por_jornada' || j === 'pasantia'
}

export function validateJobPosting(input: Record<string, unknown>): {
  ok: boolean
  errors: FieldErrors
  value?: JobFormValue
} {
  const errors: FieldErrors = {}
  const storeSlug = sanitizeText(input.storeSlug, 80)
  const title = sanitizeText(input.title, 120)
  const description = sanitizeText(input.description, 600)
  const jornada = isValidJornada(input.jornada) ? input.jornada : null
  const category = sanitizeText(input.category, 60) || 'general'
  const state = sanitizeText(input.state, 60)
  const city = sanitizeText(input.city, 80)
  const salaryRaw = sanitizeText(input.salary ?? '', 80)
  const expiresAt = typeof input.expiresAt === 'string' ? input.expiresAt : ''
  const t = Date.parse(expiresAt)
  const now = Date.now()

  if (!storeSlug) errors.storeSlug = 'Selecciona la tienda.'
  if (title.length < 6) errors.title = 'Puesto requerido (mín. 6 caracteres).'
  if (description.length < 20) errors.description = 'Describe el puesto y requisitos (mín. 20 caracteres).'
  if (!jornada) errors.jornada = 'Selecciona la jornada.'
  if (!state) errors.state = 'Estado requerido.'
  if (!city) errors.city = 'Ciudad requerida.'
  if (!Number.isFinite(t)) errors.expiresAt = 'Vigencia inválida.'
  else if (t <= now) errors.expiresAt = 'La vigencia debe estar en el futuro.'
  else if (t > now + 31 * 86_400_000) errors.expiresAt = 'La vigencia máxima es de 30 días.'

  if (Object.keys(errors).length > 0 || !jornada) return { ok: false, errors }
  return {
    ok: true,
    errors: {},
    value: { storeSlug, title, description, jornada, category, state, city, salary: salaryRaw || null, expiresAt: new Date(t).toISOString() },
  }
}

// ── v3 · Reporte de fraude (anti-abuso, validado cliente y servidor) ──
import type { FraudReason } from '@/types'
import { FRAUD_REASONS } from '@/lib/constants'

export interface FraudReportInput {
  targetType: 'store' | 'job'
  /** Slug de la tienda (targetType='store') */
  storeSlug?: string
  /** ID uuid de la vacante (targetType='job') */
  jobId?: string
  reason: FraudReason
  comment?: string | null
}

const ID_RE = /^[A-Za-z0-9-]{3,40}$/
const SLUG_RE = /^[a-z0-9-]{2,80}$/

export function validateFraudReport(input: Record<string, unknown>): {
  ok: boolean
  errors: FieldErrors
  value?: FraudReportInput
} {
  const errors: FieldErrors = {}
  const targetType = input.targetType === 'job' ? 'job' : input.targetType === 'store' ? 'store' : null
  const reason = typeof input.reason === 'string' && (FRAUD_REASONS as string[]).includes(input.reason) ? (input.reason as FraudReason) : null
  const comment = sanitizeText(input.comment ?? '', 400)
  const storeSlug = targetType === 'store' ? sanitizeText(input.storeSlug, 80) : ''
  const jobId = targetType === 'job' ? sanitizeText(input.jobId, 40) : ''

  if (!targetType) errors.targetType = 'Destino de reporte inválido.'
  if (!reason) errors.reason = 'Selecciona el motivo.'
  if (targetType === 'store' && !SLUG_RE.test(storeSlug)) errors.storeSlug = 'Tienda inválida.'
  if (targetType === 'job' && !ID_RE.test(jobId)) errors.jobId = 'Vacante inválida.'

  if (Object.keys(errors).length > 0 || !targetType || !reason) return { ok: false, errors }
  return {
    ok: true,
    errors: {},
    value: {
      targetType,
      ...(targetType === 'store' ? { storeSlug } : { jobId }),
      reason,
      comment: comment || null,
    },
  }
}

// ── v4 · Cupones digitales ─────────────────────────────────────
export interface CouponInput {
  storeSlug: string
  type: 'discount_percent' | 'free_product' | 'free_service'
  title: string
  conditions: string | null
  percent: number | null
  stockMode: 'unlimited' | 'limited'
  stockTotal: number | null
  expiresAt: string
}

export function validateCoupon(input: Record<string, unknown>): {
  ok: boolean
  errors: FieldErrors
  value?: CouponInput
} {
  const errors: FieldErrors = {}
  const storeSlug = sanitizeText(input.storeSlug, 80)
  const type = String(input.type ?? '')
  const title = sanitizeText(input.title, 120)
  const conditions = sanitizeText(input.conditions ?? '', 280) || null
  const stockMode = String(input.stockMode ?? 'unlimited')
  const expiresAt = sanitizeText(input.expiresAt, 40)

  const percentRaw = input.percent === null || input.percent === undefined || input.percent === '' ? null : Number(input.percent)
  const stockRaw = input.stockTotal === null || input.stockTotal === undefined || input.stockTotal === '' ? null : Number(input.stockTotal)

  if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(storeSlug)) errors.storeSlug = 'Tienda inválida.'
  if (!['discount_percent', 'free_product', 'free_service'].includes(type)) errors.type = 'Tipo de beneficio inválido.'
  if (title.length < 4) errors.title = 'El título debe tener al menos 4 caracteres.'
  if (type === 'discount_percent') {
    if (percentRaw === null || !Number.isFinite(percentRaw) || percentRaw < 1 || percentRaw > 90) {
      errors.percent = 'El porcentaje debe estar entre 1 y 90.'
    }
  }
  if (!['unlimited', 'limited'].includes(stockMode)) errors.stockMode = 'Modo de stock inválido.'
  if (stockMode === 'limited') {
    if (stockRaw === null || !Number.isFinite(stockRaw) || stockRaw < 1 || stockRaw > 100000) {
      errors.stockTotal = 'Indica el total de cupones (1–100000).'
    }
  }
  const exp = Date.parse(expiresAt)
  if (!Number.isFinite(exp)) {
    errors.expiresAt = 'Fecha de vencimiento inválida.'
  } else if (exp <= Date.now()) {
    errors.expiresAt = 'El cupón debe vencer en el futuro.'
  }

  if (Object.keys(errors).length) return { ok: false, errors }
  return {
    ok: true,
    errors,
    value: {
      storeSlug, type: type as CouponInput['type'], title, conditions,
      percent: type === 'discount_percent' ? Math.trunc(percentRaw as number) : null,
      stockMode: stockMode as CouponInput['stockMode'],
      stockTotal: stockMode === 'limited' ? Math.trunc(stockRaw as number) : null,
      expiresAt: new Date(exp).toISOString(),
    },
  }
}

const COUPON_CODE_RE = /^NX-[A-Z0-9]{6,12}$/

export function validateCouponClaim(input: Record<string, unknown>): { ok: boolean; errors: FieldErrors; value?: { couponId: string } } {
  const errors: FieldErrors = {}
  const couponId = sanitizeText(input.couponId, 40)
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(couponId)) errors.couponId = 'Cupón inválido.'
  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, errors, value: { couponId } }
}

export function validateCouponRedeem(input: Record<string, unknown>): { ok: boolean; errors: FieldErrors; value?: { code: string } } {
  const errors: FieldErrors = {}
  const code = sanitizeText(input.code, 20).toUpperCase()
  if (!COUPON_CODE_RE.test(code)) errors.code = 'Código inválido (formato NX-XXXXXXXX).'
  if (Object.keys(errors).length) return { ok: false, errors }
  return { ok: true, errors, value: { code } }
}

// ── v4 · Cobros de planes ──────────────────────────────────────
// ── v6: horario estructurado y modalidad de atención ──────────────
const HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/

/** Valida bloques [{d:[0-6], o:'HH:MM', c:'HH:MM'}]. Devuelve null si no hay bloques válidos. */
export function validateOpeningHours(raw: unknown): import('@/types').OpeningBlock[] | null {
  if (!Array.isArray(raw)) return null
  const out: import('@/types').OpeningBlock[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const d = Array.isArray((item as { d?: unknown }).d)
      ? (item as { d: unknown[] }).d.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
      : []
    const o = String((item as { o?: unknown }).o ?? '').trim()
    const c = String((item as { c?: unknown }).c ?? '').trim()
    if (d.length === 0 || !HHMM.test(o) || !HHMM.test(c)) continue
    out.push({ d: [...new Set(d)].sort((a, b) => a - b), o, c })
  }
  return out.length ? out : null
}

const SERVICE_MODES = ['physical', 'delivery', 'online'] as const
/** Valida modalidades de atención; default ['physical']. */
export function validateServiceModes(raw: unknown): import('@/types').ServiceMode[] {
  if (!Array.isArray(raw)) return ['physical']
  const modes = raw.map((v) => String(v)).filter((v) => (SERVICE_MODES as readonly string[]).includes(v)) as import('@/types').ServiceMode[]
  return modes.length ? [...new Set(modes)] : ['physical']
}

export const PAYMENT_METHODS = ['nowpayments', 'usdt', 'binance_pay', 'airtm', 'uglycash', 'pago_movil', 'card_link', 'otro'] as const
export type PaymentMethodName = (typeof PAYMENT_METHODS)[number]

export interface PaymentSubmissionInput {
  storeSlug: string | null
  businessName: string | null
  plan: Plan
  amountUsd: number
  method: PaymentMethodName
  reference: string
  payerContact: string | null
  note: string | null
}

export function validatePaymentSubmission(input: Record<string, unknown>): {
  ok: boolean
  errors: FieldErrors
  value?: PaymentSubmissionInput
} {
  const errors: FieldErrors = {}
  const storeSlug = sanitizeText(input.storeSlug ?? '', 80) || null
  const businessName = sanitizeText(input.businessName ?? '', 120) || null
  const plan = String(input.plan ?? '')
  const method = String(input.method ?? '')
  const reference = sanitizeText(input.reference, 120)
  const payerContact = sanitizeText(input.payerContact ?? '', 120) || null
  const note = sanitizeText(input.note ?? '', 400) || null
  const amountUsd = Number(input.amountUsd)

  if (!isValidPlan(plan)) errors.plan = 'Plan inválido (basico | destacado | vip).'
  if (!PAYMENT_METHODS.includes(method as PaymentMethodName)) errors.method = 'Método de pago inválido.'
  if (storeSlug !== null && !/^[a-z0-9][a-z0-9-]{1,79}$/.test(storeSlug)) errors.storeSlug = 'Slug de tienda inválido.'
  if (!storeSlug && !businessName) errors.businessName = 'Indica el nombre de tu negocio (o el slug de tu tienda en Nexo).'
  if (!Number.isFinite(amountUsd) || amountUsd <= 0 || amountUsd > 100000) errors.amountUsd = 'Monto inválido.'
  if (reference.length < 4) errors.reference = 'Ingresa la referencia u operación del pago (mín. 4 caracteres).'

  if (Object.keys(errors).length) return { ok: false, errors }
  return {
    ok: true,
    errors,
    value: {
      storeSlug, businessName, plan: plan as Plan, method: method as PaymentMethodName,
      amountUsd: Math.round(amountUsd * 100) / 100, reference, payerContact, note,
    },
  }
}

