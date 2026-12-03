'use client'
// ── Panel del vendedor Mini Tienditas Nexovia ────────────────────
// Módulos: Nueva Orden / Fiado · Cobros de Hoy · Mis Clientes / Respaldo.
// Toda la operación ocurre aquí (no en la paginita pública).
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Store, Loader2, LogIn, Sparkles, ShoppingBasket, HandCoins, Users, CheckCircle2, AlertCircle, ScanLine, Inbox, Truck } from 'lucide-react'
import { isSupabaseConfigured, getSupabaseBrowser } from '@/lib/supabase'
import { slugify, genClientCode } from '@/lib/mini/shared'
import { NuevaOrden } from '@/components/mini/NuevaOrden'
import { CobrosHoy } from '@/components/mini/CobrosHoy'
import { ClientesBackup } from '@/components/mini/ClientesBackup'
import { PedidosClientes } from '@/components/mini/PedidosClientes'
import { InventarioRuta } from '@/components/mini/InventarioRuta'
import { ReportarFallaButton } from '@/components/ReportarFalla'
import { ScannerModal } from '@/components/mini/ScannerModal'
import { ClientFichaModal } from '@/components/mini/ClientFichaModal'
import type { MiniStore, MiniProduct, MiniClient, MiniOrder, MiniPayment, MiniData } from '@/components/mini/mini-types'

type Tab = 'orden' | 'cobros' | 'pedidos' | 'clientes' | 'inventario'

export function MiniDashboard() {
  const [sessionChecked, setSessionChecked] = useState(false)
  const [loggedIn, setLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [store, setStore] = useState<MiniStore | null>(null)
  const [products, setProducts] = useState<MiniProduct[]>([])
  const [clients, setClients] = useState<MiniClient[]>([])
  const [orders, setOrders] = useState<MiniOrder[]>([])
  const [payments, setPayments] = useState<MiniPayment[]>([])
  const [bcvRate, setBcvRate] = useState<number | null>(null)
  const [bcvOfficialDate, setBcvOfficialDate] = useState<string | null>(null)
  const [bcvStale, setBcvStale] = useState(false)
  const [tab, setTab] = useState<Tab>('orden')
  const [error, setError] = useState<string | null>(null)
  const [scanOpen, setScanOpen] = useState(false)
  const [fichaId, setFichaId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // ── Carga de tasa BCV (con caché en el servidor + contingencia) ──
  const loadBcv = useCallback(async () => {
    try {
      const res = await fetch('/api/bcv', { cache: 'no-store' })
      const json = await res.json() as { ok: boolean; rate: number | null; officialDate: string | null; stale: boolean }
      if (json.ok) { setBcvRate(json.rate); setBcvOfficialDate(json.officialDate); setBcvStale(json.stale) }
    } catch { /* sin tasa: la UI avisará */ }
  }, [])

  // ── Carga de datos del vendedor (RLS: solo lo suyo) ──────────
  const loadAll = useCallback(async () => {
    const sb = getSupabaseBrowser()
    if (!sb) { setLoading(false); return }
    setLoading(true)
    const { data: sessionData } = await sb.auth.getSession()
    const user = sessionData.session?.user ?? null
    setLoggedIn(Boolean(user))
    if (!user) { setSessionChecked(true); setLoading(false); return }
    const { data: storeRow, error: storeErr } = await sb.from('mini_stores').select('*').eq('owner_id', user.id).maybeSingle()
    if (storeErr) setError(storeErr.message)
    setStore((storeRow as MiniStore | null) ?? null)
    if (storeRow) {
      const [p, c, o, pay] = await Promise.all([
        sb.from('mini_products').select('*').eq('store_id', storeRow.id).order('position').order('created_at'),
        sb.from('mini_clients').select('*').eq('store_id', storeRow.id).order('zone').order('name'),
        sb.from('mini_orders').select('*').eq('store_id', storeRow.id).order('created_at', { ascending: false }).limit(500),
        sb.from('mini_payments').select('*').eq('store_id', storeRow.id).order('created_at', { ascending: false }).limit(500),
      ])
      setProducts((p.data as MiniProduct[] | null) ?? [])
      setClients((c.data as MiniClient[] | null) ?? [])
      setOrders((o.data as MiniOrder[] | null) ?? [])
      setPayments((pay.data as MiniPayment[] | null) ?? [])
    }
    setSessionChecked(true)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) { setSessionChecked(true); setLoading(false); return }
    void loadBcv()
    void loadAll()
  }, [loadBcv, loadAll])

  const incomingCount = useMemo(() => orders.filter((o) => !o.voided && (o.state === 'por_confirmar' || o.state === 'pendiente_entrega' || o.state === 'en_espera_stock')).length, [orders])

  const openByCode = useCallback((code: string) => {
    const found = clients.find((c) => c.code === code)
    if (found) { setFichaId(found.id) } else { setNotice(`Código “${code}” no está entre tus clientes.`) ; window.setTimeout(() => setNotice(null), 4000) }
    setScanOpen(false)
  }, [clients])

  const data: MiniData | null = useMemo(() => (store ? {
    store, products, clients, orders, payments, bcvRate, bcvOfficialDate, bcvStale, reload: loadAll,
  } : null), [store, products, clients, orders, payments, bcvRate, bcvOfficialDate, bcvStale, loadAll])

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 size={32} className="animate-spin text-naranja dark:text-gold" aria-label="Cargando Mini Tiendita" /></div>
  }

  if (!loggedIn) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <Store size={40} className="mx-auto text-naranja dark:text-gold" aria-hidden />
        <h1 className="mt-4 font-display text-2xl font-extrabold text-noche dark:text-white">Mini Tienditas Nexovia</h1>
        <p className="mt-2 text-sm text-noche/70 dark:text-papel/70">Para gestionar tu mini tienda (clientes fiados, rutas y cobros) inicia sesión o crea tu cuenta.</p>
        <Link href="/cuenta" className="btn-gold mt-6 inline-flex"><LogIn size={16} aria-hidden /> Iniciar sesión</Link>
      </div>
    )
  }

  if (!store) return <CreateStoreForm onCreated={loadAll} />

  return (
    <div className="mx-auto max-w-3xl px-3 py-5 sm:px-4">
      {/* Encabezado del panel */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-noche px-4 py-3 text-papel dark:border-gold/25">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold"><Store size={22} aria-hidden /></span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gold">Mini Tienditas Nexovia</p>
            <h1 className="truncate font-display text-lg font-extrabold leading-tight text-white">{store.name}</h1>
            <p className="truncate text-[10px] font-semibold text-papel/55">Paginita pública: <a className="underline decoration-gold/50 underline-offset-2 hover:text-gold" href={`/mini/${store.slug}`} target="_blank" rel="noreferrer">nexotiendas.vercel.app/mini/{store.slug}</a></p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setScanOpen(true)} title="Escanear el QR de tu cliente con la cámara" className="flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-[11px] font-extrabold text-gold transition hover:bg-gold/20"><ScanLine size={15} aria-hidden /> <span className="hidden min-[420px]:inline">Escanear QR</span></button>
          <StoreStatusSelect store={store} onChanged={loadAll} />
          </div>
          <StoreWhatsAppEditor store={store} onChanged={loadAll} />
          <StoreRoutesEditor store={store} onChanged={loadAll} />
        </div>
      </div>

      {bcvRate == null && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden /> Tasa BCV no disponible por ahora: las operaciones se guardan en USD sin equivalente en Bs.
        </p>
      )}
      {bcvRate != null && bcvStale && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden /> Fuente BCV sin respuesta: usando la última tasa guardada ({bcvOfficialDate ?? 'fecha desconocida'}). Un administrador puede fijarla a mano.
        </p>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400">{error}</p>}
      {notice && <p role="status" className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">{notice}</p>}

      {/* Pestañas */}
      <div role="tablist" aria-label="Módulos de la Mini Tiendita" className="mt-4 grid grid-cols-5 gap-1 rounded-2xl border border-noche/10 bg-white p-1 dark:border-white/10 dark:bg-noche-800">
        {([
          { id: 'orden' as Tab, label: 'Orden', sub: 'Fiado', Icon: ShoppingBasket, badge: 0 },
          { id: 'cobros' as Tab, label: 'Cobros', sub: 'De hoy', Icon: HandCoins, badge: 0 },
          { id: 'pedidos' as Tab, label: 'Pedidos', sub: 'De clientes', Icon: Inbox, badge: incomingCount },
          { id: 'clientes' as Tab, label: 'Clientes', sub: 'Respaldo', Icon: Users, badge: 0 },
          { id: 'inventario' as Tab, label: 'Stock', sub: 'Ruta', Icon: Truck, badge: 0 },
        ]).map(({ id, label, sub, Icon, badge }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 font-display transition ${tab === id ? 'bg-noche text-gold shadow dark:bg-gold dark:text-noche' : 'text-noche/65 hover:text-noche dark:text-papel/65 dark:hover:text-white'}`}
          >
            <span className="flex items-center gap-1 text-[10px] font-extrabold sm:text-[11px]"><Icon size={14} aria-hidden /> {label}</span>
            <span className="text-[7px] font-bold uppercase tracking-widest opacity-75 sm:text-[8px]">{sub}</span>
            {badge > 0 && <span aria-label={`${badge} pedidos en curso`} className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-naranja px-1 text-[9px] font-extrabold text-white">{badge > 9 ? '9+' : badge}</span>}
          </button>
        ))}
      </div>

      <div className="mt-4">{data && tab === 'orden' && <NuevaOrden data={data} />}</div>
      <div className="mt-4">{data && tab === 'cobros' && <CobrosHoy data={data} />}</div>
      <div className="mt-4">{data && tab === 'pedidos' && <PedidosClientes data={data} />}</div>
      <div className="mt-4">{data && tab === 'clientes' && <ClientesBackup data={data} />}</div>
      <div className="mt-4">{data && tab === 'inventario' && <InventarioRuta data={data} />}</div>

      <div className="mt-6 flex justify-center border-t border-noche/10 pt-4 dark:border-white/10">
        <ReportarFallaButton role="vendedor" identifier={store.name} link="/mini" />
      </div>

      {scanOpen && <ScannerModal onDetected={openByCode} onClose={() => setScanOpen(false)} />}
      {fichaId && data && <ClientFichaModal data={data} clientId={fichaId} onClose={() => setFichaId(null)} onChanged={loadAll} />}
    </div>
  )
}

// ── Rutas Programadas (bloque visible en la paginita pública) ───
function StoreRoutesEditor({ store, onChanged }: { store: MiniStore; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(store.routes_text || '')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    const sb = getSupabaseBrowser(); if (!sb) return
    const clean = value.trim().slice(0, 300)
    setSaving(true)
    await sb.from('mini_stores').update({ routes_text: clean, updated_at: new Date().toISOString() }).eq('id', store.id)
    setSaving(false); setEditing(false)
    await onChanged()
  }
  if (!editing) {
    return (
      <button type="button" onClick={() => { setValue(store.routes_text || ''); setEditing(true) }} className="max-w-64 rounded-lg px-1.5 py-0.5 text-left text-[9px] font-bold leading-snug text-papel/55 transition hover:text-gold" title="Bloque Rutas Programadas en tu paginita: qué sectores recorres y cuándo">
        {store.routes_text ? `Rutas: ${store.routes_text}` : '+ Programar rutas (visible en tu paginita)'}
      </button>
    )
  }
  return (
    <span className="flex w-64 flex-col items-end gap-1">
      <textarea autoFocus value={value} onChange={(e) => setValue(e.target.value)} maxLength={300} rows={2} placeholder="Ej. Mañana jueves: recorrido por El Centro y La Manga · tarde: El Marqués" aria-label="Rutas programadas para la paginita" className="w-full rounded-lg border border-gold/40 bg-white/10 px-2 py-1 text-[10px] font-semibold leading-snug text-white outline-none placeholder:text-papel/40" onKeyDown={(e) => { if (e.key === 'Escape') setEditing(false) }} />
      <span className="flex items-center gap-1">
        <span className="mr-1 text-[8px] font-semibold text-papel/40">{value.length}/300</span>
        <button type="button" onClick={() => void save()} disabled={saving} className="rounded-lg bg-gold px-2 py-1 text-[9px] font-extrabold uppercase text-noche">{saving ? '…' : 'OK'}</button>
        <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-1.5 py-1 text-[9px] font-bold text-papel/55 hover:text-white">✕</button>
      </span>
    </span>
  )
}

// ── WhatsApp del negocio (para recibir pedidos de la paginita) ───
function StoreWhatsAppEditor({ store, onChanged }: { store: MiniStore; onChanged: () => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(store.whatsapp || '')
  const [saving, setSaving] = useState(false)
  const save = async () => {
    const sb = getSupabaseBrowser(); if (!sb) return
    const clean = value.trim().replace(/[^0-9+ ]/g, '').slice(0, 20)
    setSaving(true)
    await sb.from('mini_stores').update({ whatsapp: clean, updated_at: new Date().toISOString() }).eq('id', store.id)
    setSaving(false); setEditing(false)
    await onChanged()
  }
  if (!editing) {
    return (
      <button type="button" onClick={() => { setValue(store.whatsapp || ''); setEditing(true) }} className="rounded-lg px-1.5 py-0.5 text-[9px] font-bold text-papel/55 transition hover:text-gold" title="Tu número de WhatsApp para que los clientes te escriban sus pedidos">
        {store.whatsapp ? `WhatsApp: ${store.whatsapp}` : '+ Agregar WhatsApp del negocio'}
      </button>
    )
  }
  return (
    <span className="flex items-center gap-1">
      <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} maxLength={20} inputMode="tel" aria-label="WhatsApp del negocio" placeholder="58…" className="w-28 rounded-lg border border-gold/40 bg-white/10 px-2 py-1 text-[10px] font-bold text-white outline-none placeholder:text-papel/40" onKeyDown={(e) => { if (e.key === 'Enter') void save(); if (e.key === 'Escape') setEditing(false) }} />
      <button type="button" onClick={() => void save()} disabled={saving} className="rounded-lg bg-gold px-2 py-1 text-[9px] font-extrabold uppercase text-noche">{saving ? '…' : 'OK'}</button>
      <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-1.5 py-1 text-[9px] font-bold text-papel/55 hover:text-white">✕</button>
    </span>
  )
}

// ── Alta de la Mini Tiendita (primer uso) ────────────────────────
function CreateStoreForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [description, setDescription] = useState('')
  const [zones, setZones] = useState('')
  const [routeDays, setRouteDays] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length < 2) { setError('El nombre del negocio es obligatorio.'); return }
    const sb = getSupabaseBrowser()
    if (!sb) return
    setSaving(true); setError(null)
    const { data: sessionData } = await sb.auth.getSession()
    const user = sessionData.session?.user
    if (!user) { setError('Sesión expirada. Vuelve a entrar.'); setSaving(false); return }
    const base = slugify(trimmed)
    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${genClientCode(4).toLowerCase()}`
      const { error: insErr } = await sb.from('mini_stores').insert({
        owner_id: user.id, slug, name: trimmed,
        tagline: tagline.trim().slice(0, 160), description: description.trim().slice(0, 320),
        zones: zones.trim().slice(0, 300), route_days: routeDays.trim().slice(0, 200),
        whatsapp: whatsapp.trim().slice(0, 20),
        status: 'active',
      })
      if (!insErr) { await onCreated(); return }
      if (!String(insErr.message).includes('duplicate')) { setError(insErr.message); setSaving(false); return }
    }
    setError('No se pudo crear la paginita (slug repetido). Intenta con otro nombre.')
    setSaving(false)
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-3xl border border-gold/30 bg-noche p-6 text-papel">
        <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.3em] text-gold"><Sparkles size={12} aria-hidden /> Mini Tienditas Nexovia</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white">Abre tu Mini Tiendita</h1>
        <p className="mt-1 text-xs leading-relaxed text-papel/65">Vende por ruta con fiado semanal o quincenal. Tus clientes consultan su cuenta con un código, sin crear nada.</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Nombre del negocio * (ej. Productos de Limpieza Don José)" className="input-base !bg-white/10 !text-white placeholder:text-papel/40" aria-label="Nombre del negocio" />
          <input value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={160} placeholder="Qué vendes (ej. Limpieza del hogar por ruta)" className="input-base !bg-white/10 !text-white placeholder:text-papel/40" aria-label="Qué vendes" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={320} rows={2} placeholder="Descripción breve para tu paginita pública" className="input-base !bg-white/10 !text-white placeholder:text-papel/40" aria-label="Descripción" />
          <input value={zones} onChange={(e) => setZones(e.target.value)} maxLength={300} placeholder="Zonas o sectores que recorres (ej. El Marqués, Terrazas, Palo Verde)" className="input-base !bg-white/10 !text-white placeholder:text-papel/40" aria-label="Zonas que recorres" />
          <input value={routeDays} onChange={(e) => setRouteDays(e.target.value)} maxLength={200} placeholder="Días y horarios (ej. Lunes y jueves 9:00–13:00)" className="input-base !bg-white/10 !text-white placeholder:text-papel/40" aria-label="Días y horarios" />
          <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={20} inputMode="tel" placeholder="WhatsApp del negocio 58… (para recibir pedidos)" className="input-base !bg-white/10 !text-white placeholder:text-papel/40" aria-label="WhatsApp del negocio" />
          {error && <p role="alert" className="flex items-center gap-2 text-[11px] font-semibold text-red-300"><AlertCircle size={13} aria-hidden /> {error}</p>}
          <button type="submit" disabled={saving} className="btn-gold w-full" aria-busy={saving}>
            {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <CheckCircle2 size={17} aria-hidden />} Crear mi Mini Tiendita
          </button>
        </form>
      </div>
    </div>
  )
}

// ── Estado de la tienda (Activo / En ruta / Pausada) ─────────────
function StoreStatusSelect({ store, onChanged }: { store: MiniStore; onChanged: () => Promise<void> }) {
  const [saving, setSaving] = useState(false)
  const setStatus = async (status: MiniStore['status']) => {
    const sb = getSupabaseBrowser(); if (!sb) return
    setSaving(true)
    await sb.from('mini_stores').update({ status, updated_at: new Date().toISOString() }).eq('id', store.id)
    await onChanged()
    setSaving(false)
  }
  const styles: Record<MiniStore['status'], string> = {
    active: 'border-emerald-400/40 text-emerald-400',
    en_ruta: 'border-amber-400/40 text-amber-400',
    paused: 'border-white/20 text-papel/60',
  }
  const labels: Record<MiniStore['status'], string> = { active: 'Activo', en_ruta: 'En ruta', paused: 'Pausada' }
  return (
    <label className={`flex shrink-0 items-center gap-1.5 rounded-xl border bg-white/5 px-2.5 py-2 text-[11px] font-bold ${styles[store.status]}`}>
      <span className="relative flex h-2.5 w-2.5"><span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${store.status === 'paused' ? 'bg-white/30' : store.status === 'en_ruta' ? 'bg-amber-400' : 'bg-emerald-400'}`} /><span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${store.status === 'paused' ? 'bg-white/40' : store.status === 'en_ruta' ? 'bg-amber-400' : 'bg-emerald-400'}`} /></span>
      <select value={store.status} disabled={saving} onChange={(e) => void setStatus(e.target.value as MiniStore['status'])} aria-label="Estado de la Mini Tiendita" className="cursor-pointer bg-transparent font-bold outline-none">
        {(Object.keys(labels) as MiniStore['status'][]).map((s) => <option key={s} value={s} className="text-noche">{labels[s]}</option>)}
      </select>
    </label>
  )
}
