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
  rating: number
  reviews: number
  since: number
  hours: string
  verified: boolean
  tags: string[]
  /** Color de fondo del monograma cuando no hay logo externo */
  logoColor: string
  /** URL https de logo real (opcional; gestionable desde /admin) */
  logoUrl?: string | null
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
}

export interface AdminStoreInput extends Partial<Omit<Store, 'id'>> {}

export interface HistoryEntry {
  slug: string
  visitedAt: number
}

export interface AdminSessionPayload {
  sub: string
  exp: number
}
