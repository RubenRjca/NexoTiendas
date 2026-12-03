// ── Helpers compartidos del módulo Mini Tienditas Nexovia ────────
// Puros (isomorfos): se usan en el panel del vendedor, la paginita
// pública y rutas API. Sin dependencias de React ni de Supabase.

export const CLIENT_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sin 0/O/1/I/L
export function genClientCode(len = 6): string {
  let out = ''
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(len)
    crypto.getRandomValues(buf)
    for (let i = 0; i < len; i++) out += CLIENT_CODE_ALPHABET[buf[i] % CLIENT_CODE_ALPHABET.length]
    return out
  }
  for (let i = 0; i < len; i++) out += CLIENT_CODE_ALPHABET[Math.floor(Math.random() * CLIENT_CODE_ALPHABET.length)]
  return out
}

export const slugify = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'mini-tiendita'

export const fmtUsd = (n: number): string =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const fmtBs = (usd: number, rate: number | null): string =>
  rate == null ? 'Bs. —' : `Bs. ${(usd * rate).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const fmtDate = (iso: string): string => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const fmtDateTime = (iso: string): string => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })} · ${d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })}`
}

export const todayISO = (): string => {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const addDaysISO = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00`)
  d.setDate(d.getDate() + days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const diffDays = (fromISO: string, toISO: string): number => {
  const a = new Date(`${fromISO}T00:00:00`).getTime()
  const b = new Date(`${toISO}T00:00:00`).getTime()
  return Math.round((b - a) / 86_400_000)
}

export const FREQ_DAYS: Record<string, number> = { semanal: 7, quincenal: 15, mensual: 30 }

/** Normaliza teléfonos a formato wa.me: solo dígitos, con código de país. */
export const waDigits = (raw: string): string => {
  let d = String(raw ?? '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('0')) d = `58${d.slice(1)}` // Venezuela por defecto (0414… → 58414…)
  return d
}

export const waLink = (phone: string, text: string): string =>
  `https://wa.me/${waDigits(phone)}?text=${encodeURIComponent(text)}`

export interface MiniMovementOrder { total_usd: number | string; voided?: boolean; due_date?: string; created_at?: string }
export interface MiniMovementPayment { amount_usd: number | string; voided?: boolean; created_at?: string }

/** Saldo = compras no anuladas − pagos no anulados. */
export function clientBalance(orders: MiniMovementOrder[], payments: MiniMovementPayment[]): number {
  const ventas = orders.filter((o) => !o.voided).reduce((s, o) => s + Number(o.total_usd), 0)
  const pagos = payments.filter((p) => !p.voided).reduce((s, p) => s + Number(p.amount_usd), 0)
  return Math.round((ventas - pagos) * 100) / 100
}

/** Estado de cuenta legible para chips. */
export type AccountState = 'pendiente' | 'abonado' | 'al_dia'
export function accountState(balance: number, paymentsCount: number): AccountState {
  if (balance <= 0.009) return 'al_dia'
  return paymentsCount > 0 ? 'abonado' : 'pendiente'
}
export const ACCOUNT_LABEL: Record<AccountState, string> = {
  pendiente: 'Pendiente',
  abonado: 'Abonado',
  al_dia: 'Al día',
}

export const fmtBcv = (rate: number | null): string =>
  rate == null ? 'Tasa BCV no disponible' : `Bs. ${rate.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} por $1 (BCV)`

/** Enlace de la paginita con el código del cliente prellenado (contenido del QR). */
export const miniClientLink = (siteUrl: string, slug: string, code: string): string =>
  `${siteUrl}/mini/${slug}?c=${encodeURIComponent(code)}`

export const PRODUCT_KIND_LABEL: Record<string, string> = {
  rotacion_rapida: 'Rotación rápida',
  consumo: 'Consumo',
  alto_valor_hogar: 'Alto valor / Hogar',
}

/** ¿El cliente está en zona de riesgo (mora o prórrogas acumuladas sin abonar)? */
export function isHighRisk(moraDays: number, prorrogasSinAbono: number): boolean {
  return moraDays >= 7 || prorrogasSinAbono >= 2
}

export const ORDER_STATE_LABEL: Record<string, string> = {
  por_confirmar: 'Por confirmar',
  pendiente_entrega: 'Pendiente de entrega',
  en_espera_stock: 'En espera de stock',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

/** Mensaje prellenado para "Pedir por WhatsApp" desde la paginita. */
export function waOrderText(storeName: string, items: { name: string; qty: number }[], totalUsd: number, code: string, clientName: string, note?: string): string {
  const lines = [
    `🧺 *Pedido para ${storeName}*`,
    ...items.map((i) => `• ${i.qty}× ${i.name}`),
    `💰 Total: $${totalUsd.toFixed(2)}`,
    `🙋 Cliente: ${clientName}`,
    `🧾 Código: *${code}*`,
  ]
  if (note && note.trim()) lines.push(`📝 Nota: ${note.trim()}`)
  return lines.join('\n')
}
