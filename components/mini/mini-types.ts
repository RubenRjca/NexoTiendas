// ── Tipos del módulo Mini Tienditas Nexovia ──────────────────────
export type MiniStoreStatus = 'active' | 'en_ruta' | 'paused'
export interface MiniStore {
  id: string; slug: string; name: string; tagline: string; description: string
  status: MiniStoreStatus; zones: string; route_days: string; whatsapp: string; routes_text: string
}
export type MiniProductKind = 'rotacion_rapida' | 'consumo' | 'alto_valor_hogar'
export interface MiniProduct {
  id: string; name: string; price_usd: number; unit: string; active: boolean; position: number
  product_kind: MiniProductKind; stock_qty: number | null
}
export interface MiniClient {
  id: string; code: string; name: string; alias: string; phone: string
  gps_lat: number | null; gps_lng: number | null; address_ref: string
  zone: string; credit_limit_usd: number | null; next_due: string | null; created_at: string
}
export interface MiniOrderItem { name: string; qty: number; unitPrice: number; amount: number; product_id?: string; stock_reserved?: boolean }
export type MiniOrderState = 'por_confirmar' | 'pendiente_entrega' | 'entregado' | 'cancelado' | 'en_espera_stock'
export type MiniOrderOrigin = 'vendedor' | 'cliente'
export interface MiniOrder {
  id: string; client_id: string; store_id: string
  items: MiniOrderItem[]; items_summary: string
  total_usd: number; bcv_rate: number; freq: string; due_date: string
  state: MiniOrderState; origin: MiniOrderOrigin; note: string
  voided: boolean; voided_at?: string | null; void_reason?: string
  created_at: string
}
export interface MiniPayment {
  id: string; client_id: string; store_id: string
  amount_usd: number; bcv_rate: number; kind: 'abono' | 'completo'; note: string
  voided: boolean; voided_at?: string | null; void_reason?: string
  created_at: string
}
export interface MiniActivity { id: string; kind: string; summary: string; created_at: string; client_id?: string | null }

export interface MiniData {
  store: MiniStore
  products: MiniProduct[]
  clients: MiniClient[]
  orders: MiniOrder[]
  payments: MiniPayment[]
  bcvRate: number | null
  bcvOfficialDate: string | null
  bcvStale: boolean
  reload: () => Promise<void>
}
