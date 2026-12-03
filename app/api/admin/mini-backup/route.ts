// /api/admin/mini-backup — Respaldo global de Mini Tienditas (solo Super-Admin)
// GET ?format=json (default) | csv
import { NextRequest, NextResponse } from 'next/server'
import { ORDER_STATE_LABEL } from '@/lib/mini/shared'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { serviceClient } from '@/lib/supabase-admin'
import { buildCsv } from '@/lib/mini/csv'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value).ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado.' }, { status: 401 })
  }
  const sb = serviceClient()
  if (!sb) return NextResponse.json({ ok: false, error: 'Backend no configurado.' }, { status: 503 })
  const format = request.nextUrl.searchParams.get('format') === 'csv' ? 'csv' : 'json'

  const [stores, products, clients, orders, payments, activity, bcv, errorReports] = await Promise.all([
    sb.from('mini_stores').select('*'),
    sb.from('mini_products').select('*'),
    sb.from('mini_clients').select('*'),
    sb.from('mini_orders').select('*'),
    sb.from('mini_payments').select('*'),
    sb.from('mini_activity').select('*').order('created_at', { ascending: false }).limit(5000),
    sb.from('bcv_rates').select('rate, source, official_date, fetched_at').order('fetched_at', { ascending: false }).limit(1).maybeSingle(),
    sb.from('error_reports').select('*').order('created_at', { ascending: false }).limit(5000),
  ])
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')

  if (format === 'csv') {
    const storeName = new Map((stores.data ?? []).map((s) => [String(s.id), String(s.name)]))
    const clientCode = new Map((clients.data ?? []).map((c) => [String(c.id), String(c.code)]))
    const csv = buildCsv([
      { title: `Mini Tienditas — comercios — ${stamp}`, headers: ['id', 'slug', 'nombre', 'estado', 'zonas', 'dias_ruta', 'whatsapp', 'creada'], rows: (stores.data ?? []).map((s) => [s.id, s.slug, s.name, s.status, s.zones, s.route_days, s.whatsapp ?? '', s.created_at]) },
      { title: 'Clientes', headers: ['codigo', 'comercio', 'nombre', 'alias', 'telefono', 'zona', 'referencia', 'gps_lat', 'gps_lng', 'limite_usd', 'proximo_cobro', 'creado'], rows: (clients.data ?? []).map((c) => [c.code, storeName.get(String(c.store_id)) ?? '', c.name, c.alias, c.phone, c.zone, c.address_ref, c.gps_lat, c.gps_lng, c.credit_limit_usd, c.next_due, c.created_at]) },
      { title: 'Ordenes', headers: ['fecha', 'comercio', 'codigo_cliente', 'detalle', 'total_usd', 'tasa_bcv', 'freq', 'cobro', 'estado', 'origen', 'nota', 'anulada'], rows: (orders.data ?? []).map((o) => [o.created_at, storeName.get(String(o.store_id)) ?? '', clientCode.get(String(o.client_id)) ?? '', o.items_summary, Number(o.total_usd).toFixed(2), Number(o.bcv_rate).toFixed(2), o.freq, o.due_date, ORDER_STATE_LABEL[String(o.state ?? 'entregado')] ?? o.state ?? 'entregado', o.origin ?? 'vendedor', o.note ?? '', o.voided ? 'SI' : 'no']) },
      { title: 'Pagos', headers: ['fecha', 'comercio', 'codigo_cliente', 'tipo', 'monto_usd', 'tasa_bcv', 'nota', 'anulado'], rows: (payments.data ?? []).map((p) => [p.created_at, storeName.get(String(p.store_id)) ?? '', clientCode.get(String(p.client_id)) ?? '', p.kind, Number(p.amount_usd).toFixed(2), Number(p.bcv_rate).toFixed(2), p.note, p.voided ? 'SI' : 'no']) },
      { title: 'Catalogo', headers: ['comercio', 'producto', 'unidad', 'precio_usd', 'tipo', 'stock', 'activo'], rows: (products.data ?? []).map((p) => [storeName.get(String(p.store_id)) ?? '', p.name, p.unit, Number(p.price_usd).toFixed(2), p.product_kind ?? 'consumo', p.stock_qty == null ? 'sin control' : p.stock_qty, p.active ? 'si' : 'no']) },
      { title: 'ReportesFallas', headers: ['fecha', 'rol', 'nombre', 'identificador', 'ruta', 'estado', 'mensaje'], rows: (errorReports.data ?? []).map((r) => [r.created_at, r.role, r.name, r.identifier, r.path, r.status, String(r.message ?? '').replace(/\r?\n/g, ' | ')]) },
    ])
    return new NextResponse(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="respaldo-mini-global-${stamp}.csv"` } })
  }

  return new NextResponse(JSON.stringify({
    exported_at: new Date().toISOString(), module: 'mini-tienditas-nexovia', scope: 'global',
    stores: stores.data ?? [], products: products.data ?? [], clients: clients.data ?? [],
    orders: orders.data ?? [], payments: payments.data ?? [], activity: activity.data ?? [],
    error_reports: errorReports.data ?? [],
    bcv_rate_latest: bcv.data ?? null,
  }, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="respaldo-mini-global-${stamp}.json"` } })
}
