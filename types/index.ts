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

/** Motivos de reporte de fraude (v3) */
export type FraudReason = 'pago_adelantado' | 'ficticia_suplantacion' | 'vacante_falsa' | 'otro'

export interface StorePhoto {
  id: string
  url: string
  alt: string
}

export interface Store {
  id: string
  slug: string
  name: string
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
