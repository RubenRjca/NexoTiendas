'use client'
// ── Módulo Mis Clientes / Respaldo ───────────────────────────────
import { useEffect, useMemo, useState } from 'react'
import {
  Users, Plus, Pencil, Navigation, CheckCircle2, MapPin, Loader2, X, Trash2, Package,
  Download, FileJson, FileSpreadsheet, History, AlertTriangle, Send,
  MessageCircle, Check, Megaphone,
} from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { clientBalance, accountState, ACCOUNT_LABEL, fmtUsd, genClientCode, waLink, PRODUCT_KIND_LABEL, ORDER_STATE_LABEL, todayISO, diffDays } from '@/lib/mini/shared'
import type { MiniProductKind } from '@/components/mini/mini-types'
import { ClientQR } from '@/components/mini/ClientQR'
import { SITE_URL } from '@/lib/constants'
import { buildCsv } from '@/lib/mini/csv'
import type { MiniData, MiniClient, MiniProduct, MiniActivity } from '@/components/mini/mini-types'

export function ClientesBackup({ data }: { data: MiniData }) {
  const { store, products, clients, orders, payments, bcvRate, reload } = data
  const [editing, setEditing] = useState<MiniClient | 'new' | null>(null)
  const [activity, setActivity] = useState<MiniActivity[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'todos' | 'hoy' | 'saldo' | 'mora'>('todos')
  const [reprogramIds, setReprogramIds] = useState<Set<string>>(new Set())
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const today = todayISO()
  const [avisados, setAvisados] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set()
    try {
      const raw = window.localStorage.getItem(`mini:avisado:${store.slug}:${todayISO()}`)
      return new Set(raw ? (JSON.parse(raw) as string[]) : [])
    } catch { return new Set() }
  })

  const balances = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of clients) map.set(c.id, clientBalance(orders.filter((o) => o.client_id === c.id && !o.voided && (o.state ?? 'entregado') === 'entregado'), payments.filter((p) => p.client_id === c.id && !p.voided)))
    return map
  }, [clients, orders, payments])

  useEffect(() => {
    const sb = getSupabaseBrowser(); if (!sb) return
    void sb.from('mini_activity').select('id, kind, summary, created_at, client_id').eq('store_id', store.id).order('created_at', { ascending: false }).limit(8).then(({ data: rows }) => setActivity((rows as MiniActivity[] | null) ?? []))
    const cutoff = new Date(Date.now() - 60 * 86_400_000).toISOString()
    void sb.from('mini_activity').select('client_id').eq('store_id', store.id).in('kind', ['prorroga', 'excepcion_riesgo']).gte('created_at', cutoff).limit(300)
      .then(({ data: rows }) => setReprogramIds(new Set((rows ?? []).map((r) => String((r as { client_id: string | null }).client_id ?? '')).filter(Boolean))))
  }, [store.id, reload])

  // ── Gestión "de hoy" por cliente (motivos para etiqueta) ──
  const clientInfo = useMemo(() => {
    const map = new Map<string, { motivos: string[]; saldo: number; mora: boolean; due: string | null }>()
    for (const c of clients) {
      const cOrders = orders.filter((o) => o.client_id === c.id && !o.voided)
      const cPayments = payments.filter((p) => p.client_id === c.id && !p.voided)
      const saldo = clientBalance(cOrders.filter((o) => (o.state ?? 'entregado') === 'entregado'), cPayments)
      const entregadas = cOrders.filter((o) => (o.state ?? 'entregado') === 'entregado')
      const oldestDue = entregadas.reduce<string | null>((min, o) => (!min || o.due_date < min ? o.due_date : min), null)
      const due = c.next_due ?? oldestDue
      const motivos: string[] = []
      if (saldo > 0.009 && due && due <= today) motivos.push('Cobro hoy')
      if (cOrders.some((o) => o.state === 'pendiente_entrega')) motivos.push('Entrega hoy')
      if (cOrders.some((o) => o.created_at.slice(0, 10) === today && (o.state === 'por_confirmar' || o.state === 'en_espera_stock'))) motivos.push('Pedido hoy')
      const mora = saldo > 0.009 && due != null && diffDays(due, today) > 0
      map.set(c.id, { motivos, saldo, mora, due })
    }
    return map
  }, [clients, orders, payments, today])

  const counts = useMemo(() => ({
    todos: clients.length,
    hoy: clients.filter((c) => (clientInfo.get(c.id)?.motivos.length ?? 0) > 0).length,
    saldo: clients.filter((c) => (clientInfo.get(c.id)?.saldo ?? 0) > 0.009).length,
    mora: clients.filter((c) => (clientInfo.get(c.id)?.mora ?? false) || reprogramIds.has(c.id)).length,
  }), [clients, clientInfo, reprogramIds])

  const visibleClients = useMemo(() => {
    const filtered = clients.filter((c) => {
      const info = clientInfo.get(c.id)
      if (filter === 'hoy') return (info?.motivos.length ?? 0) > 0
      if (filter === 'saldo') return (info?.saldo ?? 0) > 0.009
      if (filter === 'mora') return (info?.mora ?? false) || reprogramIds.has(c.id)
      return true
    })
    if (filter !== 'hoy') return filtered
    return [...filtered].sort((a, b) => {
      const ia = clientInfo.get(a.id); const ib = clientInfo.get(b.id)
      return (ib?.motivos.length ?? 0) - (ia?.motivos.length ?? 0) || a.zone.localeCompare(b.zone) || a.name.localeCompare(b.name)
    })
  }, [filter, clients, clientInfo, reprogramIds])

  const toggleAvisado = (code: string) => setAvisados((prev) => {
    const next = new Set(prev)
    if (next.has(code)) next.delete(code); else next.add(code)
    try { window.localStorage.setItem(`mini:avisado:${store.slug}:${todayISO()}`, JSON.stringify([...next])) } catch { /* modo privado: solo en memoria */ }
    return next
  })

  const comunicado = `📢 Avisando ruta de hoy: *${store.name}* pasará por la zona el día de hoy. Si hay cualquier imprevisto (salud, transporte, clima) lo aviso por este medio con tiempo. — *${store.name}*`
  const copyComunicado = async (id: string) => {
    try {
      await navigator.clipboard.writeText(comunicado)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2500)
    } catch {
      setError('No se pudo copiar automáticamente. Mantén presionado para copiar el comunicado.')
    }
  }

  // ── Respaldos (JSON completo / CSV resumen) ─────────────────────
  const download = (filename: string, blob: Blob) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const logBackup = async (format: string) => {
    const sb = getSupabaseBrowser(); if (!sb) return
    await sb.from('mini_activity').insert({ store_id: store.id, kind: 'backup', summary: `Respaldo ${format} descargado` })
  }

  const backupJson = async () => {
    setBusy(true); setError(null)
    try {
      const sb = getSupabaseBrowser(); if (!sb) return
      const [prods, clis, ords, pays, act] = await Promise.all([
        sb.from('mini_products').select('*').eq('store_id', store.id),
        sb.from('mini_clients').select('*').eq('store_id', store.id),
        sb.from('mini_orders').select('*').eq('store_id', store.id),
        sb.from('mini_payments').select('*').eq('store_id', store.id),
        sb.from('mini_activity').select('*').eq('store_id', store.id),
      ])
      const payload = {
        exported_at: new Date().toISOString(),
        module: 'mini-tienditas-nexovia',
        store,
        bcv_rate_actual: bcvRate,
        products: prods.data ?? [],
        clients: clis.data ?? [],
        orders: ords.data ?? [],
        payments: pays.data ?? [],
        activity: act.data ?? [],
      }
      download(`respaldo-${store.slug}-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }))
      await logBackup('JSON')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el respaldo.')
    } finally { setBusy(false) }
  }

  const backupCsv = async () => {
    setBusy(true); setError(null)
    try {
      const csv = buildCsv([
        {
          title: `Clientes y saldos — ${store.name} — ${new Date().toISOString()}`,
          headers: ['Codigo', 'Nombre', 'Alias', 'Telefono', 'Zona', 'Referencia', 'Limite_USD', 'Proximo_cobro', 'Saldo_USD', 'Estado', 'GPS_lat', 'GPS_lng'],
          rows: clients.map((c) => {
            const saldo = balances.get(c.id) ?? 0
            const paysCount = payments.filter((p) => p.client_id === c.id && !p.voided).length
            return [c.code, c.name, c.alias, c.phone, c.zone, c.address_ref, c.credit_limit_usd, c.next_due, saldo.toFixed(2), ACCOUNT_LABEL[accountState(saldo, paysCount)], c.gps_lat, c.gps_lng]
          }),
        },
        {
          title: 'Historial de órdenes (no anuladas)',
          headers: ['Fecha', 'Codigo_cliente', 'Detalle', 'Total_USD', 'Tasa_BCV', 'Freq', 'Proximo_cobro', 'Estado', 'Origen', 'Nota'],
          rows: orders.filter((o) => !o.voided).map((o) => {
            const c = clients.find((x) => x.id === o.client_id)
            return [new Date(o.created_at).toISOString(), c?.code ?? o.client_id, o.items_summary, Number(o.total_usd).toFixed(2), Number(o.bcv_rate).toFixed(2), o.freq, o.due_date, ORDER_STATE_LABEL[String(o.state ?? 'entregado')] ?? String(o.state ?? 'entregado'), o.origin ?? 'vendedor', o.note ?? '']
          }),
        },
        {
          title: 'Catálogo (tipo y stock)',
          headers: ['Producto', 'Unidad', 'Precio_USD', 'Tipo', 'Stock', 'Activo'],
          rows: products.map((p) => [p.name, p.unit, Number(p.price_usd).toFixed(2), PRODUCT_KIND_LABEL[p.product_kind ?? 'consumo'], p.stock_qty == null ? 'sin control' : p.stock_qty, p.active ? 'si' : 'no']),
        },
        {
          title: 'Historial de pagos y abonos',
          headers: ['Fecha', 'Codigo_cliente', 'Tipo', 'Monto_USD', 'Tasa_BCV', 'Nota'],
          rows: payments.filter((p) => !p.voided).map((p) => {
            const c = clients.find((x) => x.id === p.client_id)
            return [new Date(p.created_at).toISOString(), c?.code ?? p.client_id, p.kind, Number(p.amount_usd).toFixed(2), Number(p.bcv_rate).toFixed(2), p.note]
          }),
        },
      ])
      download(`respaldo-${store.slug}-${new Date().toISOString().slice(0, 10)}.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      await logBackup('CSV')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el CSV.')
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-4">
      {/* ── Catálogo simple ── */}
      <section className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800" aria-labelledby="cat-sec">
        <h2 id="cat-sec" className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70"><Package size={14} aria-hidden /> Mi catálogo</h2>
        <ProductEditor storeId={store.id} onChanged={reload} />
        <ul className="mt-2 divide-y divide-noche/8 dark:divide-white/8">
          {products.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-1.5">
              <span className={`min-w-0 text-[11px] font-bold ${p.active ? 'text-noche dark:text-white' : 'text-noche/35 line-through dark:text-papel/35'}`}><span className="truncate">{p.name}{p.unit ? <span className="font-semibold text-noche/45 dark:text-papel/45"> / {p.unit}</span> : null}</span><span className={`mt-0.5 inline-block rounded-full border px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-widest ${KIND_BADGE[(p.product_kind ?? 'consumo') as MiniProductKind]}`}>{PRODUCT_KIND_LABEL[p.product_kind ?? 'consumo']}</span>{p.stock_qty != null && <span className={`ml-1 mt-0.5 inline-block rounded-full border px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-widest ${p.stock_qty === 0 ? 'border-red-500/50 text-red-500' : 'border-noche/15 text-noche/55 dark:border-white/15 dark:text-papel/55'}`}>{p.stock_qty === 0 ? 'Agotado' : `Stock ${p.stock_qty}`}</span>}</span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="text-[11px] font-extrabold text-noche dark:text-white">{fmtUsd(Number(p.price_usd))}</span>
                <button type="button" onClick={async () => { const sb = getSupabaseBrowser(); if (!sb) return; await sb.from('mini_products').update({ active: !p.active }).eq('id', p.id); await reload() }} className="rounded-lg border border-noche/15 px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-noche/60 dark:border-white/15 dark:text-papel/60">{p.active ? 'Pausar' : 'Activar'}</button>
                <button type="button" aria-label="Eliminar producto" onClick={async () => { if (!window.confirm(`¿Eliminar “${p.name}” del catálogo? Las órdenes pasadas no se alteran.`)) return; const sb = getSupabaseBrowser(); if (!sb) return; await sb.from('mini_products').delete().eq('id', p.id); await reload() }} className="rounded-lg border border-red-500/30 p-1.5 text-red-500"><Trash2 size={13} aria-hidden /></button>
              </span>
            </li>
          ))}
          {products.length === 0 && <li className="py-3 text-center text-[11px] text-noche/50 dark:text-papel/50">Tu catálogo está vacío. Agrega tu primer producto arriba.</li>}
        </ul>
      </section>

      {/* ── Clientes ── */}
      <section className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800" aria-labelledby="cli-sec">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cli-sec" className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70"><Users size={14} aria-hidden /> Mis clientes ({clients.length})</h2>
          <button type="button" onClick={() => setEditing('new')} className="flex items-center gap-1 text-[11px] font-bold text-naranja hover:opacity-80 dark:text-gold"><Plus size={13} aria-hidden /> Nuevo cliente</button>
        </div>
        <div role="tablist" aria-label="Filtrar clientes" className="mt-2 flex flex-wrap gap-1">
          {FILTER_TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={filter === t.id} onClick={() => setFilter(t.id)} className={`rounded-lg border px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest transition ${filter === t.id ? 'border-noche bg-noche text-gold dark:border-gold dark:bg-gold dark:text-noche' : 'border-noche/12 text-noche/55 hover:border-gold/50 dark:border-white/12 dark:text-papel/55'}`}>{t.label} ({counts[t.id]})</button>
          ))}
        </div>
        <ul className="mt-2 divide-y divide-noche/8 dark:divide-white/8">
          {visibleClients.map((c) => {
            const info = clientInfo.get(c.id)
            const saldo = info?.saldo ?? balances.get(c.id) ?? 0
            const motivos = info?.motivos ?? []
            const avisado = avisados.has(c.code)
            const wa = c.phone
              ? waLink(c.phone, `¡Hola ${c.alias || c.name}! 👋 Te saluda *${store.name}*. Paso hoy por tu zona 🚚${motivos.length > 0 ? ` — pendientes: ${motivos.map((m) => m.toLowerCase()).join(', ')}` : ''}. ¿Todo bien?`)
              : null
            return (
              <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold text-noche dark:text-white">{c.name}{c.alias ? <span className="font-semibold text-noche/50 dark:text-papel/50"> · “{c.alias}”</span> : null}</span>
                  <span className="block text-[9px] font-bold uppercase tracking-widest text-noche/45 dark:text-papel/45">{c.code}{c.zone ? ` · ${c.zone}` : ''}{c.gps_lat != null ? ' · GPS ✓' : ''}</span>
                  {(motivos.length > 0 || avisado) && (
                    <span className="mt-1 flex flex-wrap items-center gap-1">
                      {motivos.map((m) => <span key={m} className={`rounded-full border px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-widest ${MOTIVO_STYLE[m] ?? 'border-noche/15 text-noche/55'}`}>{m}</span>)}
                      {avisado && <span className="flex items-center gap-0.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400"><Check size={9} aria-hidden /> Avisado</span>}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <span className={`text-[11px] font-extrabold ${saldo > 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>{saldo > 0 ? fmtUsd(saldo) : 'Al día'}</span>
                  {wa && <a href={wa} target="_blank" rel="noreferrer" aria-label={`WhatsApp a ${c.name}`} title="Abrir WhatsApp del cliente (usa el teléfono de su ficha)" className="rounded-lg border border-emerald-500/40 p-1.5 text-emerald-600 transition hover:bg-emerald-500/10 dark:text-emerald-400"><MessageCircle size={13} aria-hidden /></a>}
                  <button type="button" onClick={() => toggleAvisado(c.code)} aria-pressed={avisado} aria-label={avisado ? 'Quitar marca de avisado' : 'Marcar como avisado'} title="Marca de aviso (solo hoy)" className={`rounded-lg border p-1.5 transition ${avisado ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-noche/15 text-noche/45 hover:border-emerald-500/40 dark:border-white/15 dark:text-papel/45'}`}><Check size={13} aria-hidden /></button>
                  <button type="button" onClick={() => void copyComunicado(c.id)} aria-label="Copiar comunicado de ruta" title="Copiar comunicado rápido para Pegar en Estados o Lista de Difusión" className="rounded-lg border border-noche/15 p-1.5 text-noche/55 transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel/55 dark:hover:text-gold">{copiedId === c.id ? <Check size={13} className="text-emerald-500" aria-hidden /> : <Megaphone size={13} aria-hidden />}</button>
                  <button type="button" aria-label="Editar cliente" onClick={() => setEditing(c)} className="rounded-lg border border-noche/15 p-1.5 text-noche/60 dark:border-white/15 dark:text-papel/60"><Pencil size={13} aria-hidden /></button>
                </span>
              </li>
            )
          })}
          {visibleClients.length === 0 && <li className="py-3 text-center text-[11px] text-noche/50 dark:text-papel/50">{filter === 'hoy' ? 'Nada programado para hoy. 🎉' : filter === 'todos' ? 'Aún no tienes clientes. Créalos aquí o durante una orden.' : 'Ningún cliente en este filtro.'}</li>}
        </ul>
      </section>

      {/* ── Respaldo ── */}
      <section className="rounded-2xl border border-gold/40 bg-noche p-4 text-papel" aria-labelledby="bk-sec">
        <h2 id="bk-sec" className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-gold"><Download size={14} aria-hidden /> Respaldo completo</h2>
        <p className="mt-1 text-[10px] leading-relaxed text-papel/60">Todos tus clientes (con códigos, saldos y GPS), catálogo, órdenes, pagos y auditoría — actualizado al último segundo registrado.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => void backupJson()} disabled={busy} className="btn-gold flex-1 !py-3 text-[11px]">{busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <FileJson size={15} aria-hidden />} Descargar .json</button>
          <button type="button" onClick={() => void backupCsv()} disabled={busy} className="flex-1 rounded-xl border border-gold/40 px-4 py-3 font-display text-[11px] font-extrabold text-gold transition hover:bg-gold/10">{busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <FileSpreadsheet size={15} aria-hidden />} Descargar .csv</button>
        </div>
        {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-300"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
      </section>

      {/* ── Actividad reciente (auditoría) ── */}
      <section className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800" aria-labelledby="act-sec">
        <h2 id="act-sec" className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70"><History size={14} aria-hidden /> Actividad reciente</h2>
        <ul className="mt-2 divide-y divide-noche/8 dark:divide-white/8">
          {activity.map((a) => (
            <li key={a.id} className="flex items-baseline justify-between gap-2 py-1.5 text-[10px]">
              <span className="min-w-0 truncate font-semibold text-noche/75 dark:text-papel/75">{a.summary}</span>
              <time dateTime={a.created_at} className="shrink-0 font-semibold uppercase tracking-widest text-noche/40 dark:text-papel/40">{new Date(a.created_at).toLocaleDateString('es-VE', { day: '2-digit', month: 'short' })}</time>
            </li>
          ))}
          {activity.length === 0 && <li className="py-3 text-center text-[11px] text-noche/50 dark:text-papel/50">Sin actividad registrada todavía.</li>}
        </ul>
      </section>

      {editing && <ClientFormModal data={data} editing={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload() }} />}
    </div>
  )
}


const MOTIVO_STYLE: Record<string, string> = {
  'Cobro hoy': 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  'Entrega hoy': 'border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  'Pedido hoy': 'border-violet-500/50 bg-violet-500/10 text-violet-700 dark:text-violet-300',
}

const FILTER_TABS = [
  { id: 'todos' as const, label: 'Todos' },
  { id: 'hoy' as const, label: 'De hoy' },
  { id: 'saldo' as const, label: 'Con saldo' },
  { id: 'mora' as const, label: 'En mora / reprogr.' },
]

// ── Alta rápida de producto ───────────────────────────────────────
const KIND_OPTIONS: { id: MiniProductKind; label: string }[] = [
  { id: 'rotacion_rapida', label: 'Rotación rápida' },
  { id: 'consumo', label: 'Consumo' },
  { id: 'alto_valor_hogar', label: 'Alto valor / Hogar' },
]

const KIND_BADGE: Record<MiniProductKind, string> = {
  rotacion_rapida: 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300',
  consumo: 'border-sky-500/40 text-sky-700 dark:text-sky-300',
  alto_valor_hogar: 'border-violet-500/40 text-violet-700 dark:text-violet-300',
}

function ProductEditor({ storeId, onChanged }: { storeId: string; onChanged: () => Promise<void> }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [unit, setUnit] = useState('')
  const [kind, setKind] = useState<MiniProductKind>('consumo')
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    const p = Number(price)
    if (name.trim().length < 1 || !Number.isFinite(p) || p < 0) return
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true)
    await sb.from('mini_products').insert({ store_id: storeId, name: name.trim().slice(0, 120), price_usd: p, unit: unit.trim().slice(0, 40), product_kind: kind })
    setName(''); setPrice(''); setUnit(''); setKind('consumo')
    setSaving(false)
    await onChanged()
  }
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Producto o servicio" className="input-base min-w-36 flex-1 !py-2 text-xs" aria-label="Nombre del producto" />
        <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" placeholder="$ 0.00" className="input-base w-24 !py-2 text-right text-xs" aria-label="Precio en dólares" />
        <input value={unit} onChange={(e) => setUnit(e.target.value)} maxLength={40} placeholder="Unidad (kg, litro…)" className="input-base w-32 !py-2 text-xs" aria-label="Unidad" />
        <button type="button" onClick={() => void submit()} disabled={saving || !name.trim() || !price} className="flex h-10 w-10 items-center justify-center rounded-xl bg-noche text-gold disabled:opacity-40 dark:bg-gold dark:text-noche" aria-label="Agregar producto">{saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Plus size={16} aria-hidden />}</button>
      </div>
      <fieldset>
        <legend className="sr-only">Tipo de producto</legend>
        <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Tipo de producto">
          {KIND_OPTIONS.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={kind === o.id} onClick={() => setKind(o.id)} className={`rounded-lg border px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest transition ${kind === o.id ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/12 text-noche/55 dark:border-white/12 dark:text-papel/55'}`}>{o.label}</button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

// ── Crear / editar cliente (con GPS) ─────────────────────────────
function ClientFormModal({ data, editing, onClose, onSaved }: { data: MiniData; editing: MiniClient | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const { store, clients } = data
  const [name, setName] = useState(editing?.name ?? '')
  const [alias, setAlias] = useState(editing?.alias ?? '')
  const [phone, setPhone] = useState(editing?.phone ?? '')
  const [zone, setZone] = useState(editing?.zone ?? '')
  const [addressRef, setAddressRef] = useState(editing?.address_ref ?? '')
  const [creditLimit, setCreditLimit] = useState(editing?.credit_limit_usd != null ? String(editing.credit_limit_usd) : '')
  const [gpsLat, setGpsLat] = useState<number | null>(editing?.gps_lat ?? null)
  const [gpsLng, setGpsLng] = useState<number | null>(editing?.gps_lng ?? null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<{ name: string; code: string; phone: string } | null>(null)

  const captureGps = () => {
    if (!navigator.geolocation) { setError('GPS no disponible en este dispositivo.'); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setGpsLat(Number(pos.coords.latitude.toFixed(6))); setGpsLng(Number(pos.coords.longitude.toFixed(6))) },
      () => setError('No se pudo capturar el GPS. Activa la ubicación.'),
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const submit = async () => {
    if (name.trim().length < 2) { setError('El nombre es obligatorio.'); return }
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true); setError(null)
    const base = {
      name: name.trim().slice(0, 120), alias: alias.trim().slice(0, 60), phone: phone.trim().slice(0, 20),
      zone: zone.trim().slice(0, 80), address_ref: addressRef.trim().slice(0, 200),
      credit_limit_usd: creditLimit.trim() ? Number(creditLimit) : null,
      gps_lat: gpsLat, gps_lng: gpsLng,
    }
    if (editing) {
      const { error: updErr } = await sb.from('mini_clients').update(base).eq('id', editing.id)
      if (updErr) { setError(updErr.message); setSaving(false); return }
      await sb.from('mini_activity').insert({ store_id: store.id, kind: 'client', summary: `Cliente actualizado: ${base.name}` })
      setSaving(false)
      setDone({ name: base.name, code: editing.code, phone: base.phone })
      await onSaved()
      return
    } else {
      // Casa principal y anexo atrás = clientes independientes, cada uno con su código
      let created = null as { code: string } | null
      for (let attempt = 0; attempt < 6 && !created; attempt++) {
        const code = genClientCode()
        if (clients.some((c) => c.code === code)) continue
        const { data: ins, error: insErr } = await sb.from('mini_clients').insert({ ...base, store_id: store.id, code, next_due: null }).select('code').single()
        if (!insErr && ins) created = ins as { code: string }
        else if (!String(insErr?.message ?? '').includes('duplicate')) { setError(insErr?.message ?? 'Error al crear.'); setSaving(false); return }
      }
      if (!created) { setError('No se pudo generar un código único. Intenta de nuevo.'); setSaving(false); return }
      await sb.from('mini_activity').insert({ store_id: store.id, kind: 'client', summary: `Cliente nuevo: ${base.name} (${created.code})` })
      setSaving(false)
      setDone({ name: base.name, code: created.code, phone: base.phone })
      await onSaved()
      return
    }
  }

  if (done) {
    const waHref = done.phone ? waLink(done.phone, [
      `🧾 *Tu código de consulta — ${store.name}*`,
      `Código: *${done.code}*`,
      `🏪 Abre tu cuenta (saldo y pendientes): ${SITE_URL}/mini/${store.slug}?c=${done.code}`,
    ].join('\n')) : null
    return (
      <div role="dialog" aria-modal="true" aria-label={`QR de ${done.name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
        <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-emerald-500/40 bg-white p-5 text-center dark:bg-noche-800">
          <p className="flex items-center justify-center gap-2 font-display text-sm font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400"><CheckCircle2 size={18} aria-hidden /> {editing ? 'Cliente guardado' : 'Cliente creado'}</p>
          <p className="mt-1 text-[11px] font-semibold text-noche/60 dark:text-papel/60">Entrega este QR a {done.name}: abre su cuenta con saldo y pendientes.</p>
          <div className="mt-3 flex justify-center"><ClientQR slug={store.slug} code={done.code} size={168} /></div>
          <div className="mt-3 flex flex-col items-center gap-2">
            {waHref && <a href={waHref} target="_blank" rel="noreferrer" className="btn-gold inline-flex !py-3"><Send size={16} aria-hidden /> Enviar por WhatsApp</a>}
            <button type="button" onClick={onClose} className="btn-ghost !px-4 !py-3 text-xs">Cerrar</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={editing ? `Editar ${editing.name}` : 'Nuevo cliente'} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center">
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-noche/10 bg-white p-5 dark:border-white/10 dark:bg-noche-800">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">{editing ? `Código ${editing.code}` : 'Cliente nuevo'}</p>
            <h3 className="font-display text-lg font-extrabold text-noche dark:text-white">{editing ? 'Editar cliente' : 'Datos del cliente'}</h3>
            <p className="text-[9px] font-semibold text-noche/45 dark:text-papel/45">Casa principal y anexo atrás cuentan como clientes independientes.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-xl border border-noche/15 p-2 text-noche/60 dark:border-white/15 dark:text-papel/60"><X size={17} aria-hidden /></button>
        </div>
        <div className="mt-3 grid gap-2">
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Nombre completo *" className="input-base" aria-label="Nombre completo" />
          <input value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={60} placeholder="Alias / apodo (opcional)" className="input-base" aria-label="Alias" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} inputMode="tel" placeholder="WhatsApp formato 58…" className="input-base" aria-label="WhatsApp" />
          <div className="grid grid-cols-2 gap-2">
            <input value={zone} onChange={(e) => setZone(e.target.value)} maxLength={80} placeholder="Zona / sector" className="input-base" aria-label="Zona" />
            <input value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} inputMode="decimal" placeholder="Límite fiado USD" className="input-base" aria-label="Límite de fiado" />
          </div>
          <input value={addressRef} onChange={(e) => setAddressRef(e.target.value)} maxLength={200} placeholder="Referencia visual (casa azul, rejas negras, anexo del fondo…)" className="input-base" aria-label="Referencia visual" />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={captureGps} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche dark:border-white/15 dark:text-papel">
              {gpsLat != null ? <CheckCircle2 size={14} className="text-emerald-500" aria-hidden /> : <Navigation size={14} aria-hidden />}
              {gpsLat != null ? `GPS ${gpsLat.toFixed(5)}, ${gpsLng?.toFixed(5)}` : 'Capturar GPS actual'}
            </button>
            {gpsLat != null && <a href={`https://www.google.com/maps?q=${gpsLat},${gpsLng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] font-bold text-naranja dark:text-gold"><MapPin size={13} aria-hidden /> Ver mapa</a>}
          </div>
        </div>
        {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
        <button type="button" onClick={() => void submit()} disabled={saving || name.trim().length < 2} className="btn-gold mt-3 w-full !py-3.5" aria-busy={saving}>
          {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <CheckCircle2 size={17} aria-hidden />} {editing ? 'Guardar cambios' : 'Crear cliente'}
        </button>
      </div>
    </div>
  )
}
