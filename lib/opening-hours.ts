// ── Horario en vivo y modalidad de atención (v6) ─────────────────
// Calcula en cliente "Abierto ahora / Cerrado" según la hora local de la
// tienda (por defecto América/Caracas; las tiendas semilla son venezolanas).
import type { OpeningBlock, ServiceMode } from '@/types'

export const SERVICE_MODE_LABEL: Record<ServiceMode, string> = {
  physical: 'Tienda Física',
  delivery: 'Delivery / Envíos',
  online: 'Solo Online',
}
export const ALL_SERVICE_MODES: ServiceMode[] = ['physical', 'delivery', 'online']

const toMinutes = (hhmm: string): number | null => {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm).trim())
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

/** Limpia y valida bloques horarios (devuelve null si no hay ninguno válido). */
export function parseOpeningHours(raw: unknown): OpeningBlock[] | null {
  if (!Array.isArray(raw)) return null
  const out: OpeningBlock[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const d = Array.isArray((item as { d?: unknown }).d)
      ? (item as { d: unknown[] }).d.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
      : []
    const o = toMinutes(String((item as { o?: unknown }).o ?? ''))
    const c = toMinutes(String((item as { c?: unknown }).c ?? ''))
    if (d.length === 0 || o === null || c === null) continue
    out.push({ d: [...new Set(d)].sort(), o: String((item as { o: string }).o).trim(), c: String((item as { c: string }).c).trim() })
  }
  return out.length ? out : null
}

/** Limpia modalidades de atención (default: ['physical']). */
export function parseServiceModes(raw: unknown): ServiceMode[] {
  if (!Array.isArray(raw)) return ['physical']
  const modes = raw.map((v) => String(v)).filter((v): v is ServiceMode => ALL_SERVICE_MODES.includes(v as ServiceMode))
  return modes.length ? [...new Set(modes)] : ['physical']
}

/** Día (0=domingo) y minutos desde medianoche en la zona horaria de la tienda. */
function localParts(now: Date, timeZone: string): { day: number; minutes: number } {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
    })
    const parts = fmt.formatToParts(now)
    const wd = parts.find((p) => p.type === 'weekday')?.value ?? 'Sun'
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0') % 24
    const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0')
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd)
    return { day: day === -1 ? 0 : day, minutes: hour * 60 + minute }
  } catch {
    // Respaldo: hora local del dispositivo
    return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() }
  }
}

const WEEKDAYS_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

export interface OpenState {
  status: 'open' | 'closed'
  /** 'Abierto ahora' o 'Cerrado' */
  label: string
  /** Detalle: 'Cierra 18:00' o 'Abre hoy 09:30' / 'Abre mañana 09:30' / 'Abre lunes 09:30' */
  nextLabel: string | null
}

/**
 * Calcula el estado en vivo. Devuelve null cuando la tienda no informó horario
 * (la UI muestra entonces el texto libre `hours` sin insignia de estado).
 */
export function openState(
  hours: OpeningBlock[] | null | undefined,
  now: Date = new Date(),
  timeZone = 'America/Caracas',
): OpenState | null {
  const blocks = parseOpeningHours(hours)
  if (!blocks) return null
  const { day, minutes } = localParts(now, timeZone)
  const DAY = 1440

  // ¿Abierto ahora? (misma día, bloques normales y de madrugada desde ayer)
  for (const b of blocks) {
    const o = toMinutes(b.o)
    let c = toMinutes(b.c)
    if (o === null || c === null) continue
    const overnight = c <= o
    if (overnight) c += DAY
    const yesterday = (day + 6) % 7
    if (overnight && b.d.includes(yesterday) && minutes < c) {
      return { status: 'open', label: 'Abierto ahora', nextLabel: `Cierra ${b.c}` }
    }
    if (b.d.includes(day)) {
      if (!overnight && minutes >= o && minutes < c) return { status: 'open', label: 'Abierto ahora', nextLabel: `Cierra ${b.c}` }
      if (overnight && minutes >= o) return { status: 'open', label: 'Abierto ahora', nextLabel: `Cierra ${b.c}` }
    }
  }

  // Próxima apertura dentro de los próximos 7 días (hoy incluido si aún no llega)
  let best: number | null = null
  for (const b of blocks) {
    const o = toMinutes(b.o)
    if (o === null) continue
    for (const d of b.d) {
      const delta = (d - day + 7) % 7
      const openAt = delta * DAY + o
      if ((delta === 0 && openAt > minutes) || delta > 0) {
        if (best === null || openAt < best) best = openAt
      }
    }
  }
  if (best === null) return { status: 'closed', label: 'Cerrado', nextLabel: null }
  const bestDay = Math.floor(best / DAY)
  const bestMin = best % DAY
  const hh = String(Math.floor(bestMin / 60)).padStart(2, '0')
  const mm = String(bestMin % 60).padStart(2, '0')
  const dayLabel = bestDay === 0 ? 'hoy' : bestDay === 1 ? 'mañana' : `el ${WEEKDAYS_ES[(day + bestDay) % 7]}`
  return { status: 'closed', label: 'Cerrado', nextLabel: `Abre ${dayLabel} ${hh}:${mm}` }
}

/** Etiqueta corta de modalidades: 'Tienda Física + Delivery / Envíos' */
export function serviceModesLabel(modes: ServiceMode[] | undefined | null): string {
  const list = parseServiceModes(modes)
  return list.map((m) => SERVICE_MODE_LABEL[m]).join(' + ')
}
