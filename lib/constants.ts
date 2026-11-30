// ── Constantes de negocio: planes, categorías y ubicaciones ─────
import type { CategoryId, FraudReason, Plan } from '@/types'

/** Planes de suscripción (monetización por visibilidad) */
export const PLANS: Record<Plan, { label: string; tagline: string; monthlyUsd: number; badge: string }> = {
  basico: {
    label: 'Básico',
    tagline: 'Presencia en el listado general de tu ciudad',
    monthlyUsd: 15,
    badge: 'Plan Básico',
  },
  destacado: {
    label: 'Destacado',
    tagline: 'Portada de tu categoría + sello Destacado + prioridad alta',
    monthlyUsd: 35,
    badge: 'Destacado',
  },
  vip: {
    label: 'VIP',
    tagline: 'Sección Recomendados en portada nacional + banner + botón VIP',
    monthlyUsd: 80,
    badge: 'VIP',
  },
}

export const PLAN_ORDER: Plan[] = ['vip', 'destacado', 'basico']
export const PLAN_WEIGHT: Record<Plan, number> = { vip: 300, destacado: 200, basico: 100 }

export const CATEGORIES: { id: CategoryId; label: string; icon: string }[] = [
  { id: 'ropa',       label: 'Ropa y Calzado',        icon: 'Shirt' },
  { id: 'comida',     label: 'Comida y Bebidas',      icon: 'UtensilsCrossed' },
  { id: 'servicios',  label: 'Servicios y Oficios',   icon: 'Wrench' },
  { id: 'tecnologia', label: 'Tecnología',            icon: 'Smartphone' },
  { id: 'mercado',    label: 'Mercado y Hogar',       icon: 'ShoppingBasket' },
  { id: 'salud',      label: 'Salud y Belleza',       icon: 'HeartPulse' },
  { id: 'repuestos',  label: 'Repuestos',             icon: 'Cog' },
  { id: 'otros',      label: 'Otros',                 icon: 'Shapes' },
]

export const categoryLabel = (id: CategoryId) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? 'Otros'

/** Zonas sugeridas para búsqueda/registro (filtro libre por ciudad) */
export const COMMON_ZONES = [
  'Centro', 'Norte', 'Sur', 'Este', 'Oeste',
  'Casco Histórico', 'La Trinidad', 'La Granja', 'Zona Industrial', 'La Castellana',
]

/**
 * Mapa Estado → Ciudades (Venezuela, 24 entidades federales).
 * Selectores dependientes Estado/Ciudad en toda la app.
 */
export const VE_LOCATIONS: Record<string, string[]> = {
  'Amazonas': ['Puerto Ayacucho'],
  'Anzoátegui': ['Barcelona', 'Puerto La Cruz', 'Lechería', 'Anaco', 'El Tigre'],
  'Apure': ['San Fernando de Apure', 'Achaguas'],
  'Aragua': ['Maracay', 'La Victoria', 'Turmero', 'El Limón', 'Palo Negro'],
  'Barinas': ['Barinas', 'Sabaneta'],
  'Bolívar': ['Puerto Ordaz', 'Ciudad Guayana', 'San Félix', 'Ciudad Bolívar'],
  'Carabobo': ['Valencia', 'Naguanagua', 'Puerto Cabello', 'San Diego', 'Guacara'],
  'Cojedes': ['San Carlos'],
  'Delta Amacuro': ['Tucupita'],
  'Distrito Capital': ['Caracas'],
  'Falcón': ['Coro', 'Punto Fijo', 'Las Piedras'],
  'Guárico': ['San Juan de los Morros', 'Calabozo'],
  'Lara': ['Barquisimeto', 'Cabudare', 'Carora', 'El Tocuyo'],
  'Mérida': ['Mérida', 'Ejido', 'El Vigía', 'Tovar'],
  'Miranda': ['Los Teques', 'Guarenas', 'Guatire', 'Baruta', 'Chacao', 'El Hatillo', 'Charallave', 'Cúa'],
  'Monagas': ['Maturín', 'Punta de Mata'],
  'Nueva Esparta': ['Porlamar', 'La Asunción', 'Pampatar'],
  'Portuguesa': ['Guanare', 'Acarigua'],
  'Sucre': ['Cumaná', 'Carúpano', 'Güiria'],
  'Táchira': ['San Cristóbal', 'Táriba', 'Rubio', 'Santa Bárbara'],
  'Trujillo': ['Valera', 'Boconó'],
  'La Guaira': ['La Guaira', 'Catia La Mar', 'Maiquetía'],
  'Yaracuy': ['San Felipe'],
  'Zulia': ['Maracaibo', 'Cabimas', 'San Francisco', 'Ciudad Ojeda'],
}

export const VE_STATES = Object.keys(VE_LOCATIONS).sort((a, b) => a.localeCompare(b, 'es'))

/** WhatsApp comercial de ventas Nexo Tiendas (configurable por entorno) */
export const CONTACT_WHATSAPP = (process.env.NEXT_PUBLIC_CONTACT_WHATSAPP ?? '584125550100').replace(/\D/g, '')
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? 'hola@nexotiendas.com.ve'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://nexotiendas.vercel.app').replace(/\/$/, '')
export const SITE_NAME = 'Nexo Tiendas'
export const SITE_DESCRIPTION =
  'La super-app del comercio local hispanohablante: tiendas, servicios, oficios y emprendimientos de toda la región en un solo lugar. Instálala gratis y ahorra los megas de tu teléfono.'

/** wa.me deep link con texto pre-llenado */
export const whatsappLink = (message: string, number: string = CONTACT_WHATSAPP) =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`

/** Límite estricto de fotos destacadas en la galería, por plan */
export const PLAN_PHOTO_LIMIT: Record<Plan, number> = { basico: 2, destacado: 5, vip: 12 }

export const ORIGIN_LABEL: Record<'web_client' | 'app_direct', string> = {
  web_client: 'Cliente plan web',
  app_direct: 'Aliado directo de la app',
}

export const JOB_JORNADA_LABEL: Record<'tiempo_completo' | 'tiempo_parcial' | 'por_jornada' | 'pasantia', string> = {
  tiempo_completo: 'Tiempo completo',
  tiempo_parcial: 'Tiempo parcial',
  por_jornada: 'Por jornada / proyecto',
  pasantia: 'Pasantía',
}

// ── v3 · Anti-fraude ───────────────────────────────────────────
export const FRAUD_REASON_LABEL: Record<FraudReason, string> = {
  pago_adelantado: 'Posible estafa / pago adelantado sospechoso',
  ficticia_suplantacion: 'Tienda ficticia o suplantación',
  vacante_falsa: 'Vacante falsa / empleo fraudulento',
  otro: 'Otro',
}
export const FRAUD_REASONS = Object.keys(FRAUD_REASON_LABEL) as FraudReason[]

/** Estado operativo */
export const STORE_STATUS_LABEL = {
  active: 'Activa',
  pending_review: 'En revisión',
  suspended: 'Suspendida',
} as const

/** Nivel de confianza */
export const TIER_LABEL = {
  none: 'Sin verificar',
  verified: 'Tienda Verificada',
  physical: 'Tienda Física Auditada',
} as const
