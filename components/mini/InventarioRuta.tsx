'use client'
// ── Inventario / Carga de ruta del día ───────────────────────────
// El vendedor activa por producto el control de stock, registra su
// carga del día (y etiquetas en Bs.) y el sistema descuenta solo en
// cada entrega/orden. stock 0 → "Agotado" en la paginita pública.
import { useState } from 'react'
import { Truck, Loader2, Check, Minus, Plus, PackageOpen, AlertTriangle } from 'lucide-react'
import { getSupabaseBrowser } from '@/lib/supabase'
import { fmtUsd, fmtBs, PRODUCT_KIND_LABEL, waLink } from '@/lib/mini/shared'
import { assignWaitingOrders, type AssignedWaiting } from '@/components/mini/stock'
import { MessageCircle, X, PackageCheck } from 'lucide-react'
import type { MiniData, MiniProduct } from '@/components/mini/mini-types'

export function InventarioRuta({ data }: { data: MiniData }) {
  const { store, products, bcvRate, reload } = data
  const { clients } = data
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadAmounts, setLoadAmounts] = useState<Record<string, string>>({})
  const [assigned, setAssigned] = useState<AssignedWaiting[]>([])

  const setStock = async (p: MiniProduct, value: number | null) => {
    const sb = getSupabaseBrowser(); if (!sb) return
    setBusyId(p.id); setError(null)
    const clamped = value == null ? null : Math.max(0, Math.floor(value))
    const increased = clamped != null && clamped > (p.stock_qty ?? 0)
    const { error: err } = await sb.from('mini_products').update({ stock_qty: clamped }).eq('id', p.id).eq('store_id', store.id)
    if (err) setError(err.message)
    else await sb.from('mini_activity').insert({ store_id: store.id, kind: 'inventory', summary: clamped == null ? `${p.name}: sin control de inventario` : `${p.name}: stock fijado en ${clamped}` })
    setBusyId(null)
    // Al REPONER: asigna encargos en espera por orden cronológico de llegada
    if (increased) {
      const newly = await assignWaitingOrders(sb, store.id).catch(() => [])
      if (newly.length > 0) setAssigned((cur) => [...cur, ...newly])
    }
    await reload()
  }

  const addLoad = async (p: MiniProduct) => {
    const raw = loadAmounts[p.id] ?? ''
    const n = Math.floor(Number(raw))
    if (!Number.isFinite(n) || n <= 0) { setError('Escribe cuántas unidades cargas hoy (ej. 24).'); return }
    const next = (p.stock_qty ?? 0) + n
    await setStock(p, next)
    setLoadAmounts((m) => ({ ...m, [p.id]: '' }))
    const sb = getSupabaseBrowser(); if (sb) await sb.from('mini_activity').insert({ store_id: store.id, kind: 'inventory', summary: `Carga de ruta de ${p.name}: +${n} unidades` })
  }

  const tracked = products.filter((p) => p.stock_qty != null)
  const agotados = products.filter((p) => p.stock_qty === 0).length

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-noche/10 bg-white px-4 py-3 dark:border-white/10 dark:bg-noche-800">
        <div>
          <h2 className="font-display text-sm font-extrabold text-noche dark:text-white">Carga de ruta / stock de hoy</h2>
          <p className="text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{tracked.length} de {products.length} productos controlados{agotados > 0 ? ` · ${agotados} agotado${agotados === 1 ? '' : 's'}` : ''}</p>
        </div>
        <Truck size={24} className="text-naranja dark:text-gold" aria-hidden />
      </div>
      <p className="rounded-xl border border-noche/10 bg-white/60 px-3 py-2 text-[10px] font-semibold leading-snug text-noche/60 dark:border-white/10 dark:bg-white/5 dark:text-papel/60">“Sin control” = el producto siempre está disponible en tu paginita. Al entregar una orden se descuentan solas las unidades; al llegar a 0 se marca <b>Agotado</b>. Si anulas un movimiento por error, se repone solo.</p>
      {assigned.length > 0 && (
        <div role="status" className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3">
          <p className="flex items-center justify-between gap-2 font-display text-xs font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-300"><span className="flex items-center gap-1.5"><PackageCheck size={14} aria-hidden /> {assigned.length} encargo{assigned.length > 1 ? 's' : ''} confirmado{assigned.length > 1 ? 's' : ''} por reposición</span><button type="button" onClick={() => setAssigned([])} aria-label="Descartar avisos" className="rounded-lg p-1 text-emerald-700/70 hover:text-emerald-800 dark:text-emerald-300/70"><X size={14} aria-hidden /></button></p>
          <ul className="mt-2 divide-y divide-emerald-500/15">
            {assigned.map((a) => {
              const c = clients.find((x) => x.id === a.clientId)
              return (
                <li key={a.orderId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0">
                    <span className="block text-[11px] font-extrabold text-noche dark:text-white">{c?.name ?? 'Cliente'} · {fmtUsd(a.totalUsd)}</span>
                    <span className="block truncate text-[9px] font-semibold text-noche/55 dark:text-papel/55">{a.summary}</span>
                  </span>
                  {c?.phone && <a href={waLink(c.phone, `¡Hola ${c.alias || c.name}! 👋 Ya llegó el producto que encargaste (${a.summary.slice(0, 90)}). Queda apartado para ti — paso en ruta por tu zona 🚚 — *${store.name}*`)} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 text-[10px] font-extrabold text-emerald-700 transition hover:bg-emerald-500/25 dark:text-emerald-300"><MessageCircle size={13} aria-hidden /> Ya llegó, avisar</a>}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {error && <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-noche/15 px-5 py-8 text-center dark:border-white/15"><PackageOpen size={34} className="mx-auto text-noche/30 dark:text-papel/30" aria-hidden /><p className="mt-2 font-display text-sm font-extrabold text-noche dark:text-white">Sin productos en el catálogo</p><p className="mt-1 text-[11px] text-noche/55 dark:text-papel/55">Agrega tus productos en la pestaña Clientes → Respaldo; aquí registras cuánto llevas hoy.</p></div>
      ) : (
        <ul className="space-y-2">{products.filter((p) => p.active).map((p) => {
          const trackedRow = p.stock_qty != null
          const busy = busyId === p.id
          return (
            <li key={p.id} className="rounded-2xl border border-noche/10 bg-white p-3 dark:border-white/10 dark:bg-noche-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-extrabold text-noche dark:text-white">{p.name}{p.unit ? <span className="font-semibold text-noche/45 dark:text-papel/45"> / {p.unit}</span> : null}</span>
                  <span className="block text-[9px] font-semibold text-noche/50 dark:text-papel/50">{fmtUsd(Number(p.price_usd))}{bcvRate != null ? ` ≈ ${fmtBs(Number(p.price_usd), bcvRate)}` : ''} · {PRODUCT_KIND_LABEL[p.product_kind ?? 'consumo']}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {trackedRow && p.stock_qty === 0 && <span className="rounded-full border border-red-500/50 bg-red-500/10 px-2 py-1 text-[8px] font-extrabold uppercase tracking-widest text-red-500">Agotado</span>}
                  <button type="button" disabled={busy} onClick={() => void (trackedRow ? setStock(p, null) : setStock(p, 0))} className={`rounded-xl border px-2.5 py-2 text-[9px] font-extrabold uppercase tracking-widest transition disabled:opacity-50 ${trackedRow ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-noche/15 text-noche/60 hover:border-gold dark:border-white/15 dark:text-papel/60'}`}>{trackedRow ? 'En ruta ✓' : 'Sin control'}</button>
                </span>
              </div>
              {trackedRow && (
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-noche/8 pt-2 dark:border-white/8">
                  <span className="flex items-center gap-1.5">
                    <button type="button" aria-label="Quitar una unidad" disabled={busy || (p.stock_qty ?? 0) <= 0} onClick={() => void setStock(p, (p.stock_qty ?? 0) - 1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-noche/15 text-noche disabled:opacity-30 dark:border-white/15 dark:text-papel">{busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Minus size={14} aria-hidden />}</button>
                    <span aria-live="polite" className="w-10 text-center font-display text-base font-extrabold text-noche dark:text-white">{p.stock_qty}</span>
                    <button type="button" aria-label="Agregar una unidad" disabled={busy} onClick={() => void setStock(p, (p.stock_qty ?? 0) + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-noche text-gold disabled:opacity-50 dark:bg-gold dark:text-noche"><Plus size={14} aria-hidden /></button>
                  </span>
                  <span className="flex items-center gap-1">
                    <input value={loadAmounts[p.id] ?? ''} onChange={(e) => setLoadAmounts((m) => ({ ...m, [p.id]: e.target.value.replace(/[^0-9]/g, '').slice(0, 6) }))} inputMode="numeric" placeholder="Carga hoy (ej. 24)" aria-label="Unidades que cargas hoy" className="h-9 w-28 rounded-lg border border-noche/15 bg-transparent px-2 text-center text-xs font-bold text-noche outline-none placeholder:font-sans placeholder:text-[10px] placeholder:font-semibold dark:border-white/15 dark:text-white" onKeyDown={(e) => { if (e.key === 'Enter') void addLoad(p) }} />
                    <button type="button" disabled={busy || !(loadAmounts[p.id] ?? '')} onClick={() => void addLoad(p)} className="flex h-9 items-center gap-1 rounded-lg border border-gold/50 px-2.5 text-[10px] font-extrabold text-naranja disabled:opacity-40 dark:text-gold"><Check size={13} aria-hidden /> Cargar</button>
                  </span>
                </div>
              )}
            </li>
          )
        })}</ul>
      )}
    </div>
  )
}
