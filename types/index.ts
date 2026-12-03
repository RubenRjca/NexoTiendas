// ── Tipos centrales de Nexo Tiendas ─────────────────────────────
export type Plan = 'basico' | 'destacado' | 'vip'

export type CategoryId =
  | 'ropa'
  | 'comida'
  | 'servicios'
  | 'tecnologia'
  | 'mercado'
  | 'salud'
  | 'repuestos'
  | 'otros'

export type OriginType = 'web_client' | 'app_direct'

/** Estado operativo de la tienda (Módulo anti-fraude v3) */
export type StoreStatus = 'active' | 'pending_review' | 'suspended'
/** Nivel de confianza (Módulo anti-fraude v3) */
export type VerificationTier = 'none' | 'verified' | 'physical'

/** Modalidad de atención de un comercio (v6) */
export type ServiceMode = 'physical' | 'delivery' | 'online'

/** Motivos de reporte de fraude (v3) */
export type FraudReason = 'pago_adelantado' | 'ficticia_suplantacion' | 'vacante_falsa' | 'otro'

export interface StorePhoto {
  id: string
  url: string
  alt: string
}

/** Bloque horario de atención (v6). d: 0=domingo … 6=sábado */
export interface OpeningBlock {
  d: number[]
  o: string
  c: string
}

export interface Store {
  id: string
  slug: string
  name: string
  /** v4: país de operación (ISO 3166-1 alpha-2, mayúsculas). Default VE */
  countryCode?: string
  /** v4: moneda principal de la tienda (ISO 4217). Default por país (VE→VES) */
  currency?: string
  /** v4: coordenadas opcionales (para "Cerca de mí" / distancia) */
  lat?: number | null
  lng?: number | null
  /** Frase directa: "Aquí compras…" / "Servicio de…" */
  offer: string
  description: string
  category: CategoryId
  state: string
  city: string
  zone: string
  address: string
  phone: string
  /** Número WhatsApp en formato wa.me (solo dígitos, con código país) */
  whatsapp: string
  url: string
  plan: Plan
  /** Prioridad manual de portada (mayor = más arriba). VIP/Destacado siempre primero. */
  priority: number
  active: boolean
  /** Tienda validada y activa en la red (insignia Verificada). Compat: tier !== 'none' */
  verified: boolean
  /** Fecha/hora de la verificación (ISO). null si nunca fue verificada. */
  verifiedAt?: string | null
  /** Nivel de confianza v3: none (sin verificar) · verified (sellada) · physical (física auditada) */
  verifiedTier?: VerificationTier
  /** Estado operativo v3: active · pending_review (en revisión) · suspended (suspendida por reportes) */
  status?: StoreStatus
  /** Fecha/hora de suspensión automática por reportes (ISO) */
  suspendedAt?: string | null
  /** Motivo de la suspensión (p. ej. 'fraud_reports') */
  suspendedReason?: string | null
  /** Origen de afiliación: cliente con plan web (gratis en la app con el nivel de su plan) o directo de la app */
  originType: OriginType
  rating: number
  reviews: number
  since: number
  hours: string
  /** v6: horarios estructurados por bloques. d: 0=domingo … 6=sábado · o/c: 'HH:MM' (24h) */
  openingHours?: OpeningBlock[] | null
  /** v6: modalidades de atención (física / delivery-a domicilio / online) */
  serviceModes?: ServiceMode[]
  tags: string[]
  /** Color de fondo del monograma cuando no hay logo externo */
  logoColor: string
  /** URL https de logo real (opcional; gestionable desde /admin) */
  logoUrl?: string | null
  /** Redes sociales (URLs http/https validadas). null/undefined = no tiene. */
  instagram?: string | null
  tiktok?: string | null
  facebook?: string | null
  /** Galería de fotos destacadas (límite por plan: 2 / 5 / 12) */
  photos?: StorePhoto[]
}

export interface LeadInput {
  businessName: string
  businessType: string
  state: string
  city: string
  phone: string
  website?: string | null
  plan: Plan
  message?: string | null
  /** Origen: cliente con plan web con nosotros (entra gratis y hereda su nivel) */
  originType: OriginType
}

export interface AdminStoreInput extends Partial<Omit<Store, 'id'>> {}

// ── Anuncios (promociones/descuentos y dinámicas de premios) ───
export type AnnouncementKind = 'promo' | 'prize'

export interface StoreAnnouncement {
  id: string
  storeSlug: string
  storeName: string
  storeVerified: boolean
  storeTier?: 'none' | 'verified' | 'physical'
  storePlan: Plan
  type: AnnouncementKind
  title: string
  description: string
  imageUrl?: string | null
  publishedAt: string
  expiresAt: string
}

// ── Vacantes ────────────────────────────────────────────────────
export type JobJornada = 'tiempo_completo' | 'tiempo_parcial' | 'por_jornada' | 'pasantia'
export type JobStatus = 'active' | 'closed' | 'suspended'

export interface JobPosting {
  id: string
  storeSlug: string
  storeName: string
  storeVerified: boolean
  storeTier?: 'none' | 'verified' | 'physical'
  storeWhatsapp: string
  title: string
  description: string
  jornada: JobJornada
  category: string
  state: string
  city: string
  salary?: string | null
  publishedAt: string
  expiresAt: string
  status: JobStatus
}

export interface AppNotification {
  id: string
  kind: 'announcement' | 'system'
  title: string
  body: string
  link: string
  readAt: string | null
  createdAt: string
}

export interface HistoryEntry {
  slug: string
  visitedAt: number
}

export interface AdminSessionPayload {
  sub: string
  exp: number
}

// ── v4 · Cupones digitales ─────────────────────────────────────
export type CouponType = 'discount_percent' | 'free_product' | 'free_service'
export type CouponStockMode = 'unlimited' | 'limited'
export type CouponStatus = 'claimed' | 'redeemed' | 'expired'

export interface StoreCoupon {
  id: string
  storeSlug: string
  type: CouponType
  title: string
  conditions?: string | null
  /** discount_percent → 1..90 */
  percent?: number | null
  stockMode: CouponStockMode
  stockTotal?: number | null
  claimedCount: number
  redeemedCount: number
  expiresAt: string
  active: boolean
  createdAt: string
}

export interface CouponRedemption {
  id: string
  couponId: string
  code: string
  status: CouponStatus
  redeemedAt?: string | null
  createdAt: string
}

/** Etiqueta corta mostrada en tarjetas y filtro "Con cupones activos" */
export interface ActiveCouponBadge {
  couponId: string
  storeSlug: string
  type: CouponType
  label: string
}

// ── v4 · Cobros de planes (USD / cripto) ───────────────────────
export type PaymentMethod =
  | 'nowpayments' | 'usdt' | 'binance_pay' | 'airtm' | 'uglycash' | 'pago_movil' | 'card_link' | 'otro'

export type PaymentSubmissionStatus = 'pending_review' | 'approved' | 'rejected' | 'confirmed'

export interface PaymentSubmission {
  id: string
  storeSlug?: string | null
  businessName?: string | null
  plan: Plan
  amountUsd: number
  method: PaymentMethod
  reference: string
  payerContact?: string | null
  note?: string | null
  status: PaymentSubmissionStatus
  createdAt: string
  reviewedAt?: string | null
}

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  nowpayments: 'NOWPayments (factura)',
  usdt: 'USDT (TRC20/BEP20)',
  binance_pay: 'Binance Pay',
  airtm: 'Airtm',
  uglycash: 'Uglycash',
  pago_movil: 'Pago Móvil',
  card_link: 'Tarjeta / enlace de pago',
  otro: 'Otro',
}

export const COUPON_TYPE_LABEL: Record<CouponType, string> = {
  discount_percent: 'Descuento %',
  free_product: 'Producto gratis',
  free_service: 'Servicio de cortesía',
}
