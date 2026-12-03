'use client'
// ── Módulo Nueva Orden / Fiado ────────────────────────────────────
import { useEffect, useMemo, useState } from 'react'
import { Minus, Plus, Search, Trash2, Save, Loader2, X, UserPlus, MapPin, Navigation, CheckCircle2, Send, AlertTriangle, FileText } from 'lucide-react'
import { useDeviceExperience } from '@/components/use-device-experience'
import { getSupabaseBrowser } from '@/lib/supabase'
import { SITE_URL } from '@/lib/constants'
import { genClientCode, clientBalance, fmtUsd, fmtBs, waLink, todayISO, addDaysISO, FREQ_DAYS, fmtDateTime } from '@/lib/mini/shared'
import { ClientQR } from '@/components/mini/ClientQR'
import { ShieldAlert } from 'lucide-react'
import { isHighRisk } from '@/lib/mini/shared'
import { clientMoraDays, fetchProrrogasSinAbono, lastPaymentAtOf } from '@/lib/mini/risk'
import { decrementStock } from '@/components/mini/stock'
import type { MiniData, MiniOrderItem } from '@/components/mini/mini-types'

interface QuickClient {
  name: string; alias: string; phone: string; zone: string; addressRef: string
  creditLimit: string; gpsLat: number | null; gpsLng: number | null
}
const emptyQuick: QuickClient = { name: '', alias: '', phone: '', zone: '', addressRef: '', creditLimit: '', gpsLat: null, gpsLng: null }

const DRAFT_VERSION = 1

export function NuevaOrden({ data }: { data: MiniData }) {
  const { store, products, clients, orders, payments, bcvRate, bcvOfficialDate, reload } = data
  const experience = useDeviceExperience()
  const [query, setQuery] = useState('')
  const [clientId, setClientId] = useState('')
  const [quick, setQuick] = useState<QuickClient>(emptyQuick)
  const [quickMode, setQuickMode] = useState(false)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [manualItems, setManualItems] = useState<{ name: string; amount: string }[]>([])
  const [freq, setFreq] = useState<'semanal' | 'quincenal' | 'mensual' | 'fecha_exacta'>('semanal')
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), 7))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ clientName: string; clientCode: string; clientPhone: string; summary: string; totalUsd: number; dueDate: string } | null>(null)
  const [prorrogas, setProrrogas] = useState(0)
  const [riskAck, setRiskAck] = useState(false)
  const [draftRestored, setDraftRestored] = useState(false)
  const draftKey = `mini:draft-order-v1:${store.id}`

  // ── Restaurar borrador local (soporte offline en ruta) ──────────
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey)
      if (raw) {
        const d = JSON.parse(raw) as { clientId?: string; quickMode?: boolean; quick?: QuickClient; quantities?: Record<string, number>; manualItems?: { name: string; amount: string }[]; freq?: typeof freq; dueDate?: string }
        if (d && typeof d === 'object') {
          if (d.clientId) setClientId(d.clientId)
          if (d.quickMode) setQuickMode(true)
          if (d.quick) setQuick(d.quick)
          if (d.quantities) setQuantities(d.quantities)
          if (d.manualItems) setManualItems(d.manualItems)
          if (d.freq) setFreq(d.freq)
          if (d.dueDate) setDueDate(d.dueDate)
          setDraftRestored(true)
        }
      }
    } catch { /* borrador corrupto: se ignora */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey])

  // ── Autoguardado del borrador (localStorage SOLO para el borrador) ──
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ v: DRAFT_VERSION, clientId, quickMode, quick, quantities, manualItems, freq, dueDate }))
      } catch { /* storage lleno/bloqueado */ }
    }, 350)
    return () => window.clearTimeout(t)
  }, [draftKey, clientId, quickMode, quick, quantities, manualItems, freq, dueDate])

  const clearDraft = () => { try { window.localStorage.removeItem(draftKey) } catch { /* opcional */ } }
  const discardDraft = () => {
    clearDraft()
    setClientId(''); setQuickMode(false); setQuick(emptyQuick); setQuantities({}); setManualItems([])
    setFreq('semanal'); setDueDate(addDaysISO(todayISO(), 7)); setDraftRestored(false)
  }

  const balances = useMemo(() => {
    const map = new Map<string, number>()
    for (const c of clients) {
      map.set(c.id, clientBalance(orders.filter((o) => o.client_id === c.id && (o.state ?? 'entregado') === 'entregado'), payments.filter((p) => p.client_id === c.id)))
    }
    return map
  }, [clients, orders, payments])

  const selectedBalance = balances.get(clientId) ?? 0
  const moraDays = clientId ? clientMoraDays(orders, clientId) : 0
  const highRisk = Boolean(clientId) && isHighRisk(moraDays, prorrogas)

  useEffect(() => {
    setRiskAck(false)
    const sb = getSupabaseBrowser()
    if (!sb || !clientId) { setProrrogas(0); return }
    let cancelled = false
    fetchProrrogasSinAbono(sb, store.id, clientId, lastPaymentAtOf(payments, clientId))
      .then((n) => { if (!cancelled) setProrrogas(n) })
      .catch(() => { /* sin dato: no bloquear */ })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, payments, store.id])

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients.slice(0, 8)
    return clients.filter((c) => [c.name, c.alias, c.code, c.zone].join(' ').toLowerCase().includes(q)).slice(0, 8)
  }, [clients, query])

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products])

  const orderItems: MiniOrderItem[] = useMemo(() => {
    const items: MiniOrderItem[] = []
    for (const p of products) {
      const qty = quantities[p.id] ?? 0
      if (qty > 0) items.push({ name: p.name, qty, unitPrice: Number(p.price_usd), amount: Math.round(qty * Number(p.price_usd) * 100) / 100, product_id: p.id })
    }
    for (const m of manualItems) {
      const amount = Number(m.amount)
      const name = m.name.trim()
      if (name && Number.isFinite(amount) && amount > 0) items.push({ name, qty: 1, unitPrice: amount, amount: Math.round(amount * 100) / 100 })
    }
    return items
  }, [products, quantities, manualItems])

  const total = useMemo(() => Math.round(orderItems.reduce((s, i) => s + i.amount, 0) * 100) / 100, [orderItems])
  const itemsSummary = useMemo(() => orderItems.map((i) => `${i.qty > 1 ? `${i.qty}× ` : ''}${i.name}`).join(', ').slice(0, 300), [orderItems])

  const setFreqAndDue = (f: typeof freq) => {
    setFreq(f)
    if (f !== 'fecha_exacta') setDueDate(addDaysISO(todayISO(), FREQ_DAYS[f]))
  }

  const captureGps = () => {
    if (!navigator.geolocation) { setError('Este dispositivo no expone GPS al navegador.'); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => setQuick((q) => ({ ...q, gpsLat: Number(pos.coords.latitude.toFixed(6)), gpsLng: Number(pos.coords.longitude.toFixed(6)) })),
      () => setError('No se pudo obtener el GPS. Activa la ubicación e intenta de nuevo.'),
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  const canSave = (quickMode ? quick.name.trim().length >= 2 : Boolean(clientId)) && total > 0 && !saving && (!highRisk || riskAck)

  const save = async () => {
    setError(null)
    if (bcvRate == null) { setError('Tasa BCV no disponible. Pide a un administrador fijarla a mano o intenta de nuevo en unos minutos.'); return }
    if (!canSave) return
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true)
    try {
      let cid = clientId
      let clientName = '', clientCode = '', clientPhone = ''
      if (quickMode) {
        // Alta rápida en el momento (mismo flujo para casa principal/anexada)
        type CreatedClient = { id: string; name: string; code: string; phone: string }
        let created: CreatedClient | null = null
        for (let attempt = 0; attempt < 6 && !created; attempt++) {
          const code = genClientCode()
          const { data: ins, error: insErr } = await sb.from('mini_clients').insert({
            store_id: store.id, code,
            name: quick.name.trim(), alias: quick.alias.trim().slice(0, 60),
            phone: quick.phone.trim().slice(0, 20), zone: quick.zone.trim().slice(0, 80),
            address_ref: quick.addressRef.trim().slice(0, 200),
            gps_lat: quick.gpsLat, gps_lng: quick.gpsLng,
            credit_limit_usd: quick.creditLimit.trim() ? Number(quick.creditLimit) : null,
            next_due: dueDate,
          }).select('id, name, code, phone').single()
          if (!insErr && ins) created = ins as CreatedClient
          else if (!String(insErr?.message ?? '').includes('duplicate')) throw new Error(insErr?.message ?? 'No se pudo crear el cliente.')
        }
        if (!created) throw new Error('No se pudo generar un código único. Intenta de nuevo.')
        cid = created.id; clientName = created.name; clientCode = created.code; clientPhone = created.phone
        await sb.from('mini_activity').insert({ store_id: store.id, kind: 'client', summary: `Cliente nuevo: ${created.name} (${created.code})` })
      } else {
        const c = clients.find((x) => x.id === cid)
        if (!c) throw new Error('Selecciona un cliente.')
        clientName = c.name; clientCode = c.code; clientPhone = c.phone
      }

      const { error: orderErr } = await sb.from('mini_orders').insert({
        store_id: store.id, client_id: cid,
        items: orderItems, items_summary: itemsSummary,
        total_usd: total, bcv_rate: bcvRate, freq, due_date: dueDate,
      })
      if (orderErr) throw new Error(orderErr.message)

      await decrementStock(sb, store.id, orderItems).catch(() => undefined)
      if (highRisk && riskAck) {
        await sb.from('mini_activity').insert({ store_id: store.id, client_id: cid, kind: 'excepcion_riesgo', summary: `Excepción de riesgo autorizada en Nueva Orden para ${clientName} (${moraDays}d mora · ${prorrogas} prórroga(s) sin abonar) · nueva fiado ${fmtUsd(total)}` })
      }
      await sb.from('mini_clients').update({ next_due: dueDate }).eq('id', cid)
      await sb.from('mini_activity').insert({ store_id: store.id, kind: 'order', summary: `Orden ${fmtUsd(total)} a ${clientName} · cobro ${dueDate}` })

      clearDraft()
      setSaved({ clientName, clientCode, clientPhone, summary: itemsSummary, totalUsd: total, dueDate })
      setQuantities({}); setManualItems([]); setQuick(emptyQuick); setQuickMode(false); setClientId(cid); setDraftRestored(false)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar. Revisa tu conexión: tu orden quedó como borrador en este dispositivo.')
    } finally {
      setSaving(false)
    }
  }

  const waComprobante = saved && saved.clientPhone ? waLink(saved.clientPhone, [
    `🧺 *${store.name}*`,
    `📅 Entrega: ${fmtDateTime(new Date().toISOString())}`,
    saved.summary.split(', ').map((l) => `• ${l}`).join('\n'),
    `💰 Total: ${fmtUsd(saved.totalUsd)} (≈ ${fmtBs(saved.totalUsd, bcvRate)})`,
    `📆 Próximo cobro: ${fmtDateTime(`${saved.dueDate}T12:00:00`)}`,
    `🧾 Tu código de consulta: *${saved.clientCode}*`,
    `🏪 Consulta tu cuenta: ${SITE_URL}/mini/${store.slug}`,
  ].join('\n')) : null

  // ── Confirmación post-guardado (comprobante) ────────────────────
  if (saved) {
    return (
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center dark:bg-emerald-500/5">
        <CheckCircle2 size={36} className="mx-auto text-emerald-500" aria-hidden />
        <h2 className="mt-2 font-display text-lg font-extrabold text-noche dark:text-white">¡Orden guardada!</h2>
        <p className="mt-1 text-xs text-noche/70 dark:text-papel/70">{saved.summary}</p>
        <p className="mt-2 font-display text-2xl font-extrabold text-noche dark:text-white">{fmtUsd(saved.totalUsd)} <span className="text-xs font-semibold text-noche/50 dark:text-papel/50">({fmtBs(saved.totalUsd, bcvRate)})</span></p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">Código de {saved.clientName}: <span className="text-naranja dark:text-gold">{saved.clientCode}</span></p>
        <div className="mt-4 flex flex-col items-center justify-center gap-2 sm:flex-row">
          {waComprobante && (
            <a href={waComprobante} target="_blank" rel="noreferrer" className="btn-gold inline-flex !py-3"><Send size={16} aria-hidden /> Enviar comprobante por WhatsApp</a>
          )}
          <button type="button" onClick={() => setSaved(null)} className="btn-ghost !px-4 !py-3 text-xs">Hacer otra orden</button>
        </div>
        {!waComprobante && <p className="mt-2 text-[10px] text-noche/50 dark:text-papel/50">El cliente no tiene teléfono registrado; anota su código para que consulte su cuenta en la paginita.</p>}
        <div className="mt-4 border-t border-emerald-500/25 pt-4">
          <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-noche/50 dark:text-papel/50">QR de consulta para {saved.clientName}</p>
          <p className="mt-0.5 text-[10px] font-semibold text-noche/55 dark:text-papel/55">El cliente abre la cámara, apunta a este código y ve su cuenta al instante.</p>
          <div className="mt-2 flex justify-center"><ClientQR slug={store.slug} code={saved.clientCode} size={148} /></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {draftRestored && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          <span className="flex items-center gap-2"><FileText size={13} aria-hidden /> Restauramos un borrador guardado en este dispositivo.</span>
          <button type="button" onClick={discardDraft} className="underline underline-offset-2 hover:opacity-80">Descartar borrador</button>
        </div>
      )}

      {/* ── 1) Cliente ── */}
      <section className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800" aria-labelledby="cl-sec">
        <div className="flex items-center justify-between gap-2">
          <h2 id="cl-sec" className="font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70">1 · Cliente</h2>
          <button type="button" onClick={() => { setQuickMode((v) => !v); setError(null) }} className="flex items-center gap-1 text-[11px] font-bold text-naranja hover:opacity-80 dark:text-gold">
            <UserPlus size={13} aria-hidden /> {quickMode ? 'Elegir existente' : 'Cliente nuevo en el momento'}
          </button>
        </div>

        {!quickMode ? (
          <>
            <div className="relative mt-2">
              <Search size={15} aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/40" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre, alias, código o zona…" className="input-base pl-10" aria-label="Buscar cliente" />
            </div>
            <ul className="mt-2 divide-y divide-noche/8 dark:divide-white/8">
              {filteredClients.map((c) => {
                const saldo = balances.get(c.id) ?? 0
                const active = clientId === c.id
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => setClientId(active ? '' : c.id)} aria-pressed={active} className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${active ? 'bg-gold/20 ring-1 ring-gold' : 'hover:bg-noche/5 dark:hover:bg-white/5'}`}>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-noche dark:text-white">{c.name}{c.alias ? <span className="font-semibold text-noche/50 dark:text-papel/50"> · “{c.alias}”</span> : null}</span>
                        <span className="block text-[9px] font-bold uppercase tracking-widest text-noche/45 dark:text-papel/45">{c.code}{c.zone ? ` · ${c.zone}` : ''}</span>
                      </span>
                      <span className={`shrink-0 font-display text-xs font-extrabold ${saldo > 0 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>{saldo > 0 ? `Debe $${saldo.toFixed(2)}` : 'Al día'}</span>
                    </button>
                  </li>
                )
              })}
              {filteredClients.length === 0 && <li className="px-3 py-4 text-center text-[11px] text-noche/50 dark:text-papel/50">Sin resultados. Usa “Cliente nuevo en el momento”.</li>}
            </ul>
          </>
        ) : (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input autoFocus value={quick.name} onChange={(e) => setQuick({ ...quick, name: e.target.value })} maxLength={120} placeholder="Nombre completo *" className="input-base sm:col-span-2" aria-label="Nombre completo" />
            <input value={quick.alias} onChange={(e) => setQuick({ ...quick, alias: e.target.value })} maxLength={60} placeholder="Alias / apodo (opcional)" className="input-base" aria-label="Alias" />
            <input value={quick.phone} onChange={(e) => setQuick({ ...quick, phone: e.target.value })} maxLength={20} inputMode="tel" placeholder="WhatsApp 58…" className="input-base" aria-label="Teléfono WhatsApp" />
            <input value={quick.zone} onChange={(e) => setQuick({ ...quick, zone: e.target.value })} maxLength={80} placeholder="Zona / sector" className="input-base" aria-label="Zona" />
            <input value={quick.creditLimit} onChange={(e) => setQuick({ ...quick, creditLimit: e.target.value })} maxLength={10} inputMode="decimal" placeholder="Límite de fiado USD (opcional)" className="input-base" aria-label="Límite de crédito" />
            <input value={quick.addressRef} onChange={(e) => setQuick({ ...quick, addressRef: e.target.value })} maxLength={200} placeholder="Referencia (casa azul con rejas negras, anexo atrás…)" className="input-base sm:col-span-2" aria-label="Referencia de la casa" />
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <button type="button" onClick={captureGps} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche transition hover:border-gold dark:border-white/15 dark:text-papel">
                {quick.gpsLat != null ? <CheckCircle2 size={14} className="text-emerald-500" aria-hidden /> : <Navigation size={14} aria-hidden />}
                {quick.gpsLat != null ? `GPS ${quick.gpsLat.toFixed(5)}, ${quick.gpsLng?.toFixed(5)}` : 'Capturar GPS actual'}
              </button>
              {quick.gpsLat != null && <a href={`https://www.google.com/maps?q=${quick.gpsLat},${quick.gpsLng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] font-bold text-naranja dark:text-gold"><MapPin size={13} aria-hidden /> Ver mapa</a>}
            </div>
          </div>
        )}
      </section>

      {/* ── 2) Productos ── */}
      <section className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800" aria-labelledby="prod-sec">
        <h2 id="prod-sec" className="font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70">2 · Productos del catálogo</h2>
        {activeProducts.length === 0 ? (
          <p className="mt-2 text-[11px] text-noche/55 dark:text-papel/55">Aún no tienes productos. Agrega tu catálogo en la pestaña <b>Clientes → Respaldo</b> o usa “Monto manual” abajo.</p>
        ) : (
          <ul className="mt-2 grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2">
            {activeProducts.map((p) => {
              const qty = quantities[p.id] ?? 0
              return (
                <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-noche/10 px-2 py-1.5 dark:border-white/10">
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] font-bold text-noche dark:text-white">{p.name}</span>
                    <span className="block text-[9px] font-semibold text-noche/50 dark:text-papel/50">{fmtUsd(Number(p.price_usd))}{p.unit ? ` / ${p.unit}` : ''}{bcvRate ? ` ≈ ${fmtBs(Number(p.price_usd), bcvRate)}` : ''}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <button type="button" aria-label="Quitar uno" onClick={() => setQuantities((q) => ({ ...q, [p.id]: Math.max(0, (q[p.id] ?? 0) - 1) }))} className="flex h-7 w-7 items-center justify-center rounded-lg border border-noche/15 text-noche dark:border-white/15 dark:text-papel"><Minus size={13} aria-hidden /></button>
                    <span aria-live="polite" className="w-6 text-center font-display text-xs font-extrabold text-noche dark:text-white">{qty}</span>
                    <button type="button" aria-label="Agregar uno" onClick={() => setQuantities((q) => ({ ...q, [p.id]: (q[p.id] ?? 0) + 1 }))} className="flex h-7 w-7 items-center justify-center rounded-lg bg-noche text-gold dark:bg-gold dark:text-noche"><Plus size={13} aria-hidden /></button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
        {/* Monto / descripción manual rápida */}
        <div className="mt-3 border-t border-dashed border-noche/15 pt-3 dark:border-white/15">
          <p className="text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">Monto manual (sin catálogo)</p>
          {manualItems.map((m, i) => (
            <div key={i} className="mt-1.5 flex gap-1.5">
              <input value={m.name} onChange={(e) => setManualItems((list) => list.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} placeholder="Descripción (ej. 2 cebollas)" className="input-base flex-1 !py-2 text-xs" aria-label="Descripción manual" />
              <input value={m.amount} onChange={(e) => setManualItems((list) => list.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} inputMode="decimal" placeholder="$ 0.00" className="input-base w-24 !py-2 text-right text-xs" aria-label="Monto manual en dólares" />
              <button type="button" aria-label="Quitar" onClick={() => setManualItems((list) => list.filter((_, j) => j !== i))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-500/30 text-red-500"><Trash2 size={15} aria-hidden /></button>
            </div>
          ))}
          <button type="button" onClick={() => setManualItems((list) => [...list, { name: '', amount: '' }])} className="mt-1.5 text-[11px] font-bold text-naranja hover:opacity-80 dark:text-gold">+ Agregar línea manual</button>
        </div>
      </section>

      {/* ── 3) Acuerdo de pago ── */}
      <section className="rounded-2xl border border-noche/10 bg-white p-4 dark:border-white/10 dark:bg-noche-800" aria-labelledby="freq-sec">
        <h2 id="freq-sec" className="font-display text-xs font-extrabold uppercase tracking-widest text-noche/70 dark:text-papel/70">3 · Acuerdo de pago</h2>
        <div role="radiogroup" aria-label="Frecuencia de cobro" className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {([
            { id: 'semanal', label: 'Semanal' },
            { id: 'quincenal', label: 'Quincenal' },
            { id: 'mensual', label: 'Mensual' },
            { id: 'fecha_exacta', label: 'Fecha exacta' },
          ] as const).map(({ id, label }) => (
            <button key={id} role="radio" aria-checked={freq === id} onClick={() => setFreqAndDue(id)} className={`min-h-11 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${freq === id ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/15 text-noche/60 hover:border-gold dark:border-white/15 dark:text-papel/60'}`}>{label}</button>
          ))}
        </div>
        <label className="mt-2 block text-[10px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50" htmlFor="due-date">Próxima fecha de cobro</label>
        <input id="due-date" type="date" value={dueDate} min={todayISO()} onChange={(e) => { setDueDate(e.target.value); setFreq('fecha_exacta') }} className="input-base mt-1" />
      </section>

      {/* ── Aviso de saldo pendiente (no bloqueante) ── */}
      {!quickMode && clientId && selectedBalance > 0 && (
        <section role="status" aria-label="Saldo pendiente" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-300">⚠ Cliente con saldo pendiente</p>
          <p className="mt-1 text-[11px] font-semibold leading-snug text-amber-800 dark:text-amber-200">Saldo actual <b>{fmtUsd(selectedBalance)}</b> + esta orden <b>{fmtUsd(total)}</b> = <b>{fmtUsd(selectedBalance + total)}</b> en fiado{bcvRate != null ? <> ≈ <b>{fmtBs(selectedBalance + total, bcvRate)}</b> (BCV)</> : null}. No hay bloqueo: decides tú como vendedor.</p>
        </section>
      )}

      {/* ── Alerta de riesgo / mora (exige excepción explícita) ── */}
      {!quickMode && clientId && highRisk && (
        <section role="alert" aria-label="Riesgo de cartera" className="rounded-2xl border border-red-500/50 bg-red-500/10 px-4 py-3">
          <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-red-600 dark:text-red-400"><ShieldAlert size={13} aria-hidden /> Riesgo / mora acumulada</p>
          <p className="mt-1 text-[10px] leading-snug text-red-700 dark:text-red-300">Este cliente {moraDays > 0 ? <>acumula <b>{moraDays} días de mora</b></> : null}{moraDays > 0 && prorrogas > 0 ? ' y ' : null}{prorrogas > 0 ? <><b>{prorrogas} prórroga(s) sin abonar</b></> : null}. Recomendado: un abono real antes de fiar más. Si decides continuar, confírmalo abajo:</p>
          <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/5 px-3 py-2 text-[10px] font-bold text-red-700 dark:text-red-300">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-red-600" checked={riskAck} onChange={(e) => setRiskAck(e.target.checked)} />
            Autorizo esta excepción bajo mi responsabilidad (queda registrada en auditoría)
          </label>
        </section>
      )}

      {/* ── Total + Guardar ── */}
      <section className="rounded-2xl border border-gold/40 bg-noche p-4 text-papel" aria-label="Total y guardar">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gold">Total en dólares</p>
            <p className="font-display text-3xl font-extrabold text-white">{fmtUsd(total)}</p>
            <p className="text-[10px] font-semibold text-papel/60">{fmtBs(total, bcvRate)}{bcvOfficialDate ? ` · BCV ${bcvOfficialDate}` : ''} · {orderItems.length} {orderItems.length === 1 ? 'ítem' : 'ítems'}</p>
          </div>
          <button type="button" onClick={save} disabled={!canSave || bcvRate == null} className="btn-gold flex-1 !py-3.5 sm:min-w-44" aria-busy={saving}>
            {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Save size={17} aria-hidden />} Guardar Orden
          </button>
        </div>
        {!canSave && <p className="mt-2 text-[10px] text-papel/50">{!quickMode && !clientId ? 'Elige el cliente (o crea uno nuevo) y ' : ''}{total <= 0 ? 'agrega al menos un producto o monto manual.' : ''}</p>}
        {error && <p role="alert" className="mt-2 flex items-start gap-2 text-[11px] font-semibold text-red-300"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest text-papel/35"><Navigation size={10} aria-hidden /> {experience === 'app_installed' ? 'App instalada · los borradores se guardan en este dispositivo' : 'El borrador se guarda en este dispositivo si pierdes señal'}</p>
      </section>
    </div>
  )
}
