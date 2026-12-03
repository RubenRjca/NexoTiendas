// ── v4 · Hispanoamérica: países, regiones, ciudades y moneda ─────
// Selector dependiente País → Región/Estado/Provincia → Ciudad.
// Mantener etiquetas en español. Añadir un país = una entrada aquí.
import { VE_LOCATIONS } from '@/lib/constants'

export interface CountryDef {
  code: string
  /** Nombre para humanos */
  label: string
  /** Nombre del primer nivel administrativo según el país */
  regionLabel: string
  /** Moneda principal (código ISO 4217) */
  currency: string
  /** Símbolo/moneda legible en UI */
  currencyLabel: string
  /** Código telefónico (referencia; WhatsApp usa 58, etc.) */
  phoneCode: string
  /** Regiones y ciudades conocidas */
  regions: Record<string, string[]>
}

export const COUNTRIES: CountryDef[] = [
  {
    code: 'VE', label: 'Venezuela', regionLabel: 'Estado', currency: 'VES', currencyLabel: 'Bs. / USD',
    phoneCode: '+58', regions: VE_LOCATIONS,
  },
  {
    code: 'CO', label: 'Colombia', regionLabel: 'Departamento', currency: 'COP', currencyLabel: 'COP $',
    phoneCode: '+57',
    regions: {
      'Bogotá D.C.': ['Bogotá'],
      'Antioquia': ['Medellín', 'Envigado', 'Itagüí', 'Bello'],
      'Valle del Cauca': ['Cali', 'Palmira', 'Buenaventura'],
      'Atlántico': ['Barranquilla', 'Soledad'],
      'Santander': ['Bucaramanga', 'Girón'],
      'Bolívar': ['Cartagena'],
      'San Andrés y Providencia': ['San Andrés'],
    },
  },
  {
    code: 'MX', label: 'México', regionLabel: 'Estado', currency: 'MXN', currencyLabel: 'MX $',
    phoneCode: '+52',
    regions: {
      'Ciudad de México': ['Ciudad de México'],
      'Jalisco': ['Guadalajara', 'Zapopan', 'Puerto Vallarta'],
      'Nuevo León': ['Monterrey', 'San Pedro Garza García'],
      'Estado de México': ['Toluca', 'Naucalpan'],
      'Puebla': ['Puebla de Zaragoza'],
      'Veracruz': ['Veracruz', 'Xalapa'],
      'Yucatán': ['Mérida', 'Cancún'],
    },
  },
  {
    code: 'AR', label: 'Argentina', regionLabel: 'Provincia', currency: 'ARS', currencyLabel: 'AR $',
    phoneCode: '+54',
    regions: {
      'Ciudad Autónoma de Buenos Aires': ['Buenos Aires (CABA)'],
      'Buenos Aires': ['La Plata', 'Mar del Plata', 'Bahía Blanca'],
      'Córdoba': ['Córdoba Capital', 'Villa Carlos Paz'],
      'Santa Fe': ['Rosario', 'Santa Fe Capital'],
      'Mendoza': ['Mendoza Capital'],
      'Tucumán': ['San Miguel de Tucumán'],
    },
  },
  {
    code: 'CL', label: 'Chile', regionLabel: 'Región', currency: 'CLP', currencyLabel: 'CL $',
    phoneCode: '+56',
    regions: {
      'Región Metropolitana': ['Santiago', 'Providencia', 'Maipú', 'Las Condes'],
      'Valparaíso': ['Valparaíso', 'Viña del Mar'],
      'Biobío': ['Concepción'],
      'La Araucanía': ['Temuco'],
    },
  },
  {
    code: 'PE', label: 'Perú', regionLabel: 'Departamento', currency: 'PEN', currencyLabel: 'S/',
    phoneCode: '+51',
    regions: {
      'Lima': ['Lima', 'Callao'],
      'Arequipa': ['Arequipa'],
      'La Libertad': ['Trujillo'],
      'Cusco': ['Cusco'],
      'Piura': ['Piura'],
    },
  },
  {
    code: 'EC', label: 'Ecuador', regionLabel: 'Provincia', currency: 'USD', currencyLabel: 'US $',
    phoneCode: '+593',
    regions: {
      'Pichincha': ['Quito'],
      'Guayas': ['Guayaquil', 'Samborondón'],
      'Manabí': ['Manta', 'Portoviejo'],
      'Azuay': ['Cuenca'],
    },
  },
  {
    code: 'ES', label: 'España', regionLabel: 'Comunidad autónoma', currency: 'EUR', currencyLabel: '€',
    phoneCode: '+34',
    regions: {
      'Comunidad de Madrid': ['Madrid'],
      'Cataluña': ['Barcelona', 'Girona'],
      'Andalucía': ['Sevilla', 'Málaga', 'Granada'],
      'Comunidad Valenciana': ['Valencia', 'Alicante'],
      'Galicia': ['Vigo'],
    },
  },
  {
    code: 'UY', label: 'Uruguay', regionLabel: 'Departamento', currency: 'UYU', currencyLabel: 'UY $',
    phoneCode: '+598',
    regions: {
      'Montevideo': ['Montevideo'],
      'Canelones': ['Ciudad de la Costa'],
      'Maldonado': ['Punta del Este', 'Maldonado'],
    },
  },
  {
    code: 'PA', label: 'Panamá', regionLabel: 'Provincia', currency: 'USD', currencyLabel: 'US $',
    phoneCode: '+507',
    regions: {
      'Panamá': ['Ciudad de Panamá'],
      'Colón': ['Colón'],
      'Chiriquí': ['David'],
    },
  },
  {
    code: 'CR', label: 'Costa Rica', regionLabel: 'Provincia', currency: 'CRC', currencyLabel: '₡',
    phoneCode: '+506',
    regions: {
      'San José': ['San José'],
      'Heredia': ['Heredia'],
      'Alajuela': ['Alajuela'],
      'Guanacaste': ['Liberia'],
    },
  },
  {
    code: 'GT', label: 'Guatemala', regionLabel: 'Departamento', currency: 'GTQ', currencyLabel: 'Q',
    phoneCode: '+502',
    regions: {
      'Guatemala': ['Ciudad de Guatemala'],
      'Quetzaltenango': ['Quetzaltenango'],
      'Sacatepéquez': ['Antigua Guatemala'],
    },
  },
  {
    code: 'BO', label: 'Bolivia', regionLabel: 'Departamento', currency: 'BOB', currencyLabel: 'Bs',
    phoneCode: '+591',
    regions: {
      'La Paz': ['La Paz', 'El Alto'],
      'Santa Cruz': ['Santa Cruz de la Sierra'],
      'Cochabamba': ['Cochabamba'],
    },
  },
  {
    code: 'PY', label: 'Paraguay', regionLabel: 'Departamento', currency: 'PYG', currencyLabel: '₲',
    phoneCode: '+595',
    regions: {
      'Central': ['Asunción', 'San Lorenzo'],
      'Alto Paraná': ['Ciudad del Este'],
    },
  },
  {
    code: 'DO', label: 'República Dominicana', regionLabel: 'Provincia', currency: 'DOP', currencyLabel: 'RD $',
    phoneCode: '+1',
    regions: {
      'Distrito Nacional': ['Santo Domingo'],
      'Santiago': ['Santiago de los Caballeros'],
      'La Altagracia': ['Punta Cana'],
    },
  },
]

export const COUNTRY_CODES = COUNTRIES.map((c) => c.code)
export const DEFAULT_COUNTRY = 'VE'

export const countryByCode = (code: string | undefined | null) =>
  COUNTRIES.find((c) => c.code === (code ?? '').toUpperCase())

export const countryLabel = (code: string | undefined | null) =>
  countryByCode(code)?.label ?? 'Venezuela'

export const currencyOf = (code: string | undefined | null) =>
  countryByCode(code)?.currency ?? 'VES'

export const regionsOf = (code: string): string[] =>
  countryByCode(code)?.regions ? Object.keys(countryByCode(code)!.regions).sort((a, b) => a.localeCompare(b, 'es')) : []

export const regionLabelOf = (code: string) => countryByCode(code)?.regionLabel ?? 'Estado'

export const citiesOf = (code: string, region: string): string[] =>
  countryByCode(code)?.regions[region] ?? []

/** Distancia aproximada en km (Haversine). */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

/** Texto legible a partir de km */
export function distanceLabel(km: number): string {
  if (!Number.isFinite(km)) return ''
  if (km < 1) return `${Math.round(km * 1000)} m`
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`
}
