'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  ShieldCheck, LogOut, Search, Plus, Pencil, Power, X, Save, Loader2, AlertCircle,
  Crown, Star, Store as StoreIcon, Database, MemoryStick, ShieldAlert, Trash2, Clock3,
} from 'lucide-react'
import { PhotosManager } from '@/components/admin/photos-manager'
import { AnnouncementsManager } from '@/components/admin/announcements-manager'
import { JobsManager } from '@/components/admin/jobs-manager'
import { CouponsManager } from '@/components/admin/coupons-manager'
import { PaymentsManager } from '@/components/admin/payments-manager'
import { VE_STATES, VE_LOCATIONS, CATEGORIES, STORE_STATUS_LABEL } from '@/lib/constants'
import { AntiFraudPanel } from '@/components/admin/anti-fraud-panel'
import { StoreMonogram } from '@/components/store-monogram'
import { SERVICE_MODE_LABEL, ALL_SERVICE_MODES } from '@/lib/opening-hours'
import type { CategoryId, Plan, ServiceMode, Store, OpeningBlock } from '@/types'
import { MiniBackupButton } from '@/components/admin/mini-backup-button'
import { ErrorReportsPanel } from '@/components/admin/error-reports-panel'

type Backend = 'supabase' | 'memory'
type ModalState = { mode: 'closed' } | { mode: 'edit'; store: Store } | { mode: 'new' }

const EMPTY_FORM = {
  name: '', offer: '', description: '', category: 'ropa' as CategoryId,
  state: 'Distrito Capital', city: 'Caracas', zone: 'Centro', address: '',
  phone: '+58 412-555-0000', whatsapp: '584125550000', url: '', logoUrl: '',
  plan: 'basico' as Plan, priority: 0, hours: 'Lun–Sáb 8:00–18:00',
  tags: '', active: true,
  originType: 'app_direct' as 'app_direct' | 'web_client',
  instagram: '', tiktok: '', facebook: '',
}

type FormState = typeof EMPTY_FORM

export function AdminDashboard({ backend, initialStores, adminUser }: { backend: Backend; initialStores: Store[]; adminUser: string }) {
  const router = useRouter()
  const [stores, setStores] = useState<Store[]>(initialStores)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<ModalState>({ mode: 'closed' })
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const stats = useMemo(() => ({
    total: stores.length,
    activas: stores.filter((s) => (s.status ?? (s.active ? 'active' : 'suspended')) === 'active').length,
    vip: stores.filter((s) => s.plan === 'vip' && s.active).length,
    destacado: stores.filter((s) => s.plan === 'destacado' && s.active).length,
    basico: stores.filter((s) => s.plan === 'basico' && s.active).length,
    revision: stores.filter((s) => (s.status ?? 'active') === 'pending_review').length,
    suspendidas: stores.filter((s) => (s.status ?? 'active') === 'suspended').length,
  }), [stores])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return stores
    return stores.filter((s) => [s.name, s.city, s.state, s.zone, s.category].join(' ').toLowerCase().includes(q))
  }, [stores, query])

  const refresh = async () => {
    const res = await fetch('/api/admin/stores', { cache: 'no-store' })
    const data = (await res.json()) as { ok: boolean; stores?: Store[] }
    if (data.ok && data.stores) setStores(data.stores)
  }

  const patchStore = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id); setError(null)
    try {
      const res = await fetch(`/api/admin/stores/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = (await res.json()) as { ok: boolean; store?: Store; error?: string }
      if (!res.ok || !data.ok || !data.store) throw new Error(data.error ?? 'No se pudo guardar.')
      setStores((list) => list.map((s) => (s.id === id ? data.store! : s)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado.')
    } finally {
      setBusyId(null)
    }
  }

  const deactivate = async (store: Store) => {
    if (!window.confirm(`¿Desactivar "${store.name}"? No se borra: deja de aparecer en el directorio y puedes reactivarla cuando quieras.`)) return
    setBusyId(store.id); setError(null)
    try {
      const res = await fetch(`/api/admin/stores/${encodeURIComponent(store.id)}`, { method: 'DELETE' })
      const data = (await res.json()) as { ok: boolean; error?: string }
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'No se pudo desactivar.')
      setStores((list) => list.map((s) => (s.id === store.id ? { ...s, active: false } : s)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado.')
    } finally {
      setBusyId(null)
    }
  }

  const logout = async () => {
    await fetch('/api/admin/session', { method: 'DELETE' })
    router.refresh()
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Encabezado del panel */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Image src="/brand/isotipo.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
          <div>
            <p className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold"><ShieldCheck size={12} aria-hidden /> Panel protegido</p>
            <h1 className="font-display text-2xl font-extrabold text-noche dark:text-white">Administración de la red</h1>
            <p className="text-[11px] font-semibold text-noche/55 dark:text-papel/55">Sesión: {adminUser}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide ${backend === 'supabase' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}
            title={backend === 'supabase' ? 'Los cambios se guardan en tu base de datos Supabase' : 'Los cambios viven solo en memoria y se pierden al reiniciar. Configura Supabase para persistir.'}>
            {backend === 'supabase' ? <Database size={12} aria-hidden /> : <MemoryStick size={12} aria-hidden />}
            {backend === 'supabase' ? 'Persistencia: Supabase' : 'Memoria (sin guardar)'}
          </span>
          <MiniBackupButton />
          <button type="button" onClick={logout} className="btn-ghost !px-4 !py-2 text-xs"><LogOut size={15} aria-hidden /> Salir</button>
        </div>
      </div>

      {/* Estadísticas */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {[
          ['Total', stats.total, StoreIcon],
          ['Activas', stats.activas, ShieldCheck],
          ['VIP', stats.vip, Crown],
          ['Destacadas', stats.destacado, Star],
          ['Básicas', stats.basico, StoreIcon],
          ['En revisión', stats.revision, ShieldAlert],
          ['Suspendidas', stats.suspendidas, ShieldAlert],
        ].map(([label, value, Icon]) => {
          const I = Icon as typeof StoreIcon
          return (
            <div key={label as string} className="card p-4 text-center">
              <I size={18} className="mx-auto text-naranja dark:text-gold" aria-hidden />
              <dd className="mt-1 font-display text-2xl font-extrabold text-noche dark:text-white">{value as number}</dd>
              <dt className="text-[10px] font-bold uppercase tracking-widest text-noche/55 dark:text-papel/55">{label as string}</dt>
            </div>
          )
        })}
      </dl>

      <AntiFraudPanel />

      {error && (
        <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
          <AlertCircle size={16} aria-hidden /> {error}
        </p>
      )}

      {/* Barra de acciones */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/40 dark:text-papel/45" />
          <label htmlFor="admin-buscar" className="sr-only">Filtrar tiendas</label>
          <input id="admin-buscar" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filtrar por nombre, ciudad, estado o categoría…" className="input-base pl-11" />
        </div>
        <button type="button" onClick={() => setModal({ mode: 'new' })} className="btn-gold shrink-0"><Plus size={17} aria-hidden /> Nueva tienda</button>
      </div>

      {/* Listado */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-noche/10 dark:border-white/10">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-noche text-[10px] font-bold uppercase tracking-widest text-gold dark:bg-noche-800">
              <tr>
                <th scope="col" className="px-4 py-3">Negocio</th>
                <th scope="col" className="px-4 py-3">Ubicación</th>
                <th scope="col" className="px-4 py-3">Plan</th>
                <th scope="col" className="px-4 py-3">Prioridad</th>
                <th scope="col" className="px-4 py-3">Estado</th>
                <th scope="col" className="px-4 py-3">Confianza</th>
                <th scope="col" className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-noche/10 bg-white dark:divide-white/10 dark:bg-noche-700/60">
              {filtered.map((s) => {
                const st = (s.status ?? (s.active ? 'active' : 'suspended')) as 'active' | 'pending_review' | 'suspended'
                const tier = s.verifiedTier ?? (s.verified ? 'verified' : 'none')
                const stCls =
                  st === 'active'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : st === 'pending_review'
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      : 'bg-red-500/10 text-red-700 dark:text-red-400'
                return (
                  <tr key={s.id} className={st === 'suspended' ? 'bg-red-500/5 opacity-70' : st === 'pending_review' ? 'bg-amber-500/5' : undefined}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <StoreMonogram name={s.name} color={s.logoColor} logoUrl={s.logoUrl} size={40} />
                        <div className="min-w-0">
                          <p className="max-w-[180px] truncate font-display text-[13px] font-bold text-noche dark:text-white">{s.name}</p>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-noche/50 dark:text-papel/50">{s.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-noche/75 dark:text-papel/75">{s.city}, {s.state}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Plan de ${s.name}`}
                        value={s.plan}
                        disabled={busyId === s.id}
                        onChange={(e) => patchStore(s.id, { plan: e.target.value })}
                        className="rounded-lg border border-noche/15 bg-transparent px-2 py-1.5 text-xs font-bold dark:border-white/15"
                      >
                        <option value="basico">Básico</option>
                        <option value="destacado">Destacado</option>
                        <option value="vip">VIP</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number" min={0} max={999} inputMode="numeric"
                        aria-label={`Prioridad de ${s.name}`}
                        defaultValue={s.priority}
                        disabled={busyId === s.id}
                        onBlur={(e) => { const n = Number(e.target.value); if (n !== s.priority) patchStore(s.id, { priority: n }) }}
                        className="w-16 rounded-lg border border-noche/15 bg-transparent px-2 py-1.5 text-xs dark:border-white/15"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide ${stCls}`}>
                          {STORE_STATUS_LABEL[st]}
                        </span>
                        {st === 'pending_review' && (
                          <button type="button" disabled={busyId === s.id} onClick={() => patchStore(s.id, { status: 'active' })} className="rounded-lg bg-emerald-600 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-white transition hover:bg-emerald-700 disabled:opacity-50">
                            Aprobar y publicar
                          </button>
                        )}
                        {st === 'suspended' && (
                          <button type="button" disabled={busyId === s.id} onClick={() => patchStore(s.id, { status: 'active' })} className="rounded-lg border border-amber-500/50 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-amber-700 transition hover:bg-amber-500/10 disabled:opacity-50 dark:text-amber-400">
                            Reactivar
                          </button>
                        )}
                        {st === 'active' && (
                          <button type="button" disabled={busyId === s.id} onClick={() => patchStore(s.id, { status: 'suspended' })} className="text-[9px] font-bold uppercase tracking-wide text-noche/40 underline underline-offset-2 transition hover:text-red-600 dark:text-papel/40 dark:hover:text-red-400">
                            Suspender
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <label className="sr-only" htmlFor={`tier-${s.id}`}>Nivel de confianza de {s.name}</label>
                      <select
                        id={`tier-${s.id}`}
                        value={tier}
                        disabled={busyId === s.id}
                        aria-label={`Nivel de confianza de ${s.name}`}
                        onChange={(e) => patchStore(s.id, { verifiedTier: e.target.value })}
                        className="rounded-lg border border-noche/15 bg-transparent px-2 py-1.5 text-xs font-bold dark:border-white/15"
                      >
                        <option value="none">Perfil registrado</option>
                        <option value="verified">Verificada ✓</option>
                        <option value="physical">Física auditada ★</option>
                      </select>
                      {tier === 'none' && <p className="mt-1 max-w-[120px] text-[9px] font-semibold leading-tight text-amber-700/85 dark:text-amber-400/85">Verifica antes de realizar pagos</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {busyId === s.id && <Loader2 size={15} className="animate-spin text-naranja dark:text-gold" aria-hidden />}
                        <button type="button" onClick={() => setModal({ mode: 'edit', store: s })} aria-label={`Editar ${s.name}`} className="rounded-lg p-2 text-noche/60 transition hover:bg-noche/5 hover:text-naranja dark:text-papel/60 dark:hover:bg-white/5 dark:hover:text-gold"><Pencil size={16} aria-hidden /></button>
                        <button type="button" onClick={() => deactivate(s)} aria-label={`Suspender ${s.name}`} title="Suspender (no borra datos; puedes reactivar)" className="rounded-lg p-2 text-noche/60 transition hover:bg-red-500/10 hover:text-red-500 dark:text-papel/60"><Power size={16} aria-hidden /></button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-noche/55 dark:text-papel/55">Ninguna tienda coincide con “{query}”.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Anuncios y vacantes de la red */}
      <AnnouncementsManager stores={stores} />
      <JobsManager stores={stores} />

      {/* v4: Cupones digitales y pagos de planes */}
      <CouponsManager stores={stores} />
      <PaymentsManager />

      {/* Reportes de fallas globales + exportador para análisis IA */}
      <ErrorReportsPanel />

      {modal.mode !== 'closed' && (
        <StoreFormModal
          mode={modal.mode}
          store={modal.mode === 'edit' ? modal.store : undefined}
          onClose={() => setModal({ mode: 'closed' })}
          onSaved={async () => { setModal({ mode: 'closed' }); await refresh() }}
        />
      )}
    </div>
  )
}

// ── Modal de alta/edición ─────────────────────────────────────────
function StoreFormModal({ mode, store, onClose, onSaved }: { mode: 'edit' | 'new'; store?: Store; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState<FormState>(() =>
    store
      ? {
          name: store.name, offer: store.offer, description: store.description, category: store.category,
          state: store.state, city: store.city, zone: store.zone, address: store.address,
          phone: store.phone, whatsapp: store.whatsapp, url: store.url, logoUrl: store.logoUrl ?? '',
          plan: store.plan, priority: store.priority, hours: store.hours,
          tags: store.tags.join(', '), active: store.active,
          originType: store.originType ?? 'app_direct',
          instagram: store.instagram ?? '', tiktok: store.tiktok ?? '', facebook: store.facebook ?? '',
        }
      : EMPTY_FORM,
  )
  const [serviceModes, setServiceModes] = useState<ServiceMode[]>(() => store?.serviceModes?.length ? [...store.serviceModes] : ['physical'])
  const [openingHours, setOpeningHours] = useState<OpeningBlock[]>(() => store?.openingHours ? store.openingHours.map((b) => ({ ...b, d: [...b.d] })) : [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const toggleServiceMode = (m: ServiceMode) => {
    setServiceModes((list) => {
      const has = list.includes(m)
      if (has && list.length === 1) return list // al menos una modalidad
      return has ? list.filter((x) => x !== m) : [...list, m]
    })
  }
  const toggleDay = (blockIndex: number, day: number) => {
    setOpeningHours((blocks) => blocks.map((b, i) => {
      if (i !== blockIndex) return b
      const d = b.d.includes(day) ? b.d.filter((x) => x !== day) : [...b.d, day].sort((a, b2) => a - b2)
      return { ...b, d }
    }))
  }
  const setBlockTime = (blockIndex: number, key: 'o' | 'c', value: string) => {
    setOpeningHours((blocks) => blocks.map((b, i) => (i === blockIndex ? { ...b, [key]: value } : b)))
  }
  const addBlock = () => setOpeningHours((blocks) => [...blocks, { d: [1, 2, 3, 4, 5], o: '09:00', c: '18:00' }])
  const removeBlock = (blockIndex: number) => setOpeningHours((blocks) => blocks.filter((_, i) => i !== blockIndex))

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    setForm((f) => ({ ...f, [k]: value }))
  }
  const cities = VE_LOCATIONS[form.state] ?? []

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaving(true); setError(null); setFieldErrors({})
    const payload = {
      ...form,
      priority: Number(form.priority),
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      url: form.url.trim() || null,
      logoUrl: form.logoUrl.trim() || null,
      instagram: form.instagram.trim() || null,
      tiktok: form.tiktok.trim() || null,
      facebook: form.facebook.trim() || null,
      originType: form.originType,
      serviceModes,
      openingHours: openingHours.length > 0 ? openingHours.filter((b) => b.d.length > 0 && b.o && b.c) : null,
    }
    try {
      const res = await fetch(
        mode === 'new' ? '/api/admin/stores' : `/api/admin/stores/${encodeURIComponent(store!.id)}`,
        { method: mode === 'new' ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) },
      )
      const data = (await res.json()) as { ok: boolean; error?: string; fieldErrors?: Record<string, string> }
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'No se pudo guardar.')
        if (data.fieldErrors) setFieldErrors(data.fieldErrors)
        return
      }
      await onSaved()
    } catch {
      setError('Error de conexión. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  const fe = (k: string) => fieldErrors[k] ? <p className="field-error" role="alert"><AlertCircle size={12} aria-hidden />{fieldErrors[k]}</p> : null
  const label = 'mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70'

  return (
    <div role="dialog" aria-modal="true" aria-label={mode === 'new' ? 'Nueva tienda' : `Editar ${store?.name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-6">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-papel p-6 dark:bg-noche-800 sm:rounded-3xl">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-extrabold text-noche dark:text-white">{mode === 'new' ? 'Nueva tienda o servicio' : `Editar: ${store?.name}`}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-2 text-noche/60 hover:bg-noche/5 dark:text-papel/60 dark:hover:bg-white/5"><X size={18} aria-hidden /></button>
        </div>

        <form onSubmit={save} noValidate className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="f-name" className={label}>Nombre *</label><input id="f-name" value={form.name} onChange={set('name')} className="input-base" maxLength={120} required />{fe('name')}</div>
          <div className="sm:col-span-2"><label htmlFor="f-offer" className={label}>Resumen (“Aquí compras…” / “Servicio de…”) *</label><input id="f-offer" value={form.offer} onChange={set('offer')} className="input-base" maxLength={160} required />{fe('offer')}</div>
          <div className="sm:col-span-2"><label htmlFor="f-description" className={label}>Descripción *</label><textarea id="f-description" rows={3} value={form.description} onChange={set('description')} className="input-base" maxLength={600} required />{fe('description')}</div>
          <div><label htmlFor="f-cat" className={label}>Categoría *</label><select id="f-cat" value={form.category} onChange={set('category')} className="input-base">{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>{fe('category')}</div>
          <div><label htmlFor="f-plan" className={label}>Plan *</label><select id="f-plan" value={form.plan} onChange={set('plan')} className="input-base"><option value="basico">Básico</option><option value="destacado">Destacado</option><option value="vip">VIP</option></select>{fe('plan')}</div>
          <div><label htmlFor="f-state" className={label}>Estado *</label><select id="f-state" value={form.state} onChange={set('state')} className="input-base">{VE_STATES.map((s) => <option key={s} value={s}>{s}</option>)}</select>{fe('state')}</div>
          <div><label htmlFor="f-city" className={label}>Ciudad *</label><input id="f-city" list="admin-ciudades" value={form.city} onChange={set('city')} className="input-base" maxLength={80} /><datalist id="admin-ciudades">{cities.map((c) => <option key={c} value={c} />)}</datalist>{fe('city')}</div>
          <div><label htmlFor="f-zone" className={label}>Zona</label><input id="f-zone" value={form.zone} onChange={set('zone')} className="input-base" maxLength={80} />{fe('zone')}</div>
          <div><label htmlFor="f-address" className={label}>Dirección</label><input id="f-address" value={form.address} onChange={set('address')} className="input-base" maxLength={200} />{fe('address')}</div>
          <div><label htmlFor="f-phone" className={label}>Teléfono *</label><input id="f-phone" value={form.phone} onChange={set('phone')} className="input-base" maxLength={30} />{fe('phone')}</div>
          <div><label htmlFor="f-whatsapp" className={label}>WhatsApp (solo dígitos +58) *</label><input id="f-whatsapp" value={form.whatsapp} onChange={set('whatsapp')} className="input-base" inputMode="numeric" maxLength={15} />{fe('whatsapp')}</div>
          <div className="sm:col-span-2"><label htmlFor="f-url" className={label}>URL de la tienda / catálogo</label><input id="f-url" type="url" value={form.url} onChange={set('url')} className="input-base" placeholder="https://…" maxLength={300} />{fe('url')}</div>
          <div className="sm:col-span-2"><label htmlFor="f-logo" className={label}>URL del logo (opcional)</label><input id="f-logo" type="url" value={form.logoUrl} onChange={set('logoUrl')} className="input-base" placeholder="https://…/logo.png" maxLength={300} />{fe('logoUrl')}</div>
          <div><label htmlFor="f-origin" className={label}>Origen de afiliación *</label><select id="f-origin" value={form.originType} onChange={set('originType')} className="input-base"><option value="app_direct">Aliado directo de la app</option><option value="web_client">Cliente plan web (entra gratis)</option></select></div>
          <div><label htmlFor="f-priority" className={label}>Prioridad en portada (0–999)</label><input id="f-priority" type="number" min={0} max={999} value={form.priority} onChange={set('priority')} className="input-base" />{fe('priority')}</div>
          <div className="sm:col-span-2"><label htmlFor="f-ig" className={label}>Instagram (URL)</label><input id="f-ig" type="url" inputMode="url" value={form.instagram} onChange={set('instagram')} className="input-base" placeholder="https://www.instagram.com/tu_tienda" maxLength={300} />{fe('instagram')}</div>
          <div><label htmlFor="f-tt" className={label}>TikTok (URL)</label><input id="f-tt" type="url" inputMode="url" value={form.tiktok} onChange={set('tiktok')} className="input-base" placeholder="https://www.tiktok.com/@tu_tienda" maxLength={300} />{fe('tiktok')}</div>
          <div><label htmlFor="f-fb" className={label}>Facebook (URL)</label><input id="f-fb" type="url" inputMode="url" value={form.facebook} onChange={set('facebook')} className="input-base" placeholder="https://www.facebook.com/tu_tienda" maxLength={300} />{fe('facebook')}</div>
          {store?.id && (
            <PhotosManager storeId={store.id} plan={form.plan} />
          )}
          <div><label htmlFor="f-hours" className={label}>Horario (texto libre)</label><input id="f-hours" value={form.hours} onChange={set('hours')} className="input-base" maxLength={120} />{fe('hours')}</div>

          {/* v6 — Modalidad de atención */}
          <fieldset className="sm:col-span-2">
            <legend className={label}>Modalidad de atención *</legend>
            <div className="flex flex-wrap gap-2">
              {ALL_SERVICE_MODES.map((m) => {
                const active = serviceModes.includes(m)
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleServiceMode(m)}
                    aria-pressed={active}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-bold transition ${
                      active
                        ? 'border-violet-500 bg-violet-500/15 text-violet-700 ring-2 ring-violet-500 dark:text-violet-300'
                        : 'border-noche/15 text-noche/60 hover:border-violet-500 dark:border-white/15 dark:text-papel/60'
                    }`}
                  >
                    {SERVICE_MODE_LABEL[m]}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-[10px] text-noche/50 dark:text-papel/50">Puedes combinar varias (ej.: tienda física + delivery). Al menos una es obligatoria.</p>
          </fieldset>

          {/* v6 — Horario estructurado para “Abierto ahora” */}
          <fieldset className="sm:col-span-2">
            <legend className={label}><span className="inline-flex items-center gap-1.5"><Clock3 size={12} aria-hidden /> Horario estructurado (activa “Abierto ahora”)</span></legend>
            {openingHours.length === 0 && (
              <p className="rounded-xl border border-dashed border-noche/20 px-4 py-3 text-[11px] text-noche/55 dark:border-white/20 dark:text-papel/55">Sin bloques: se muestra solo el horario de texto libre y no hay estado en vivo.</p>
            )}
            <div className="space-y-2">
              {openingHours.map((block, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2 rounded-2xl border border-noche/10 p-2.5 dark:border-white/10">
                  <div className="flex gap-1" role="group" aria-label={`Días del bloque ${i + 1}`}>
                    {['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((dLabel, d) => {
                      const active = block.d.includes(d)
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => toggleDay(i, d)}
                          aria-pressed={active}
                          title={['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][d]}
                          className={`h-8 w-8 rounded-lg border text-[10px] font-extrabold transition ${
                            active ? 'border-gold bg-gold text-noche' : 'border-noche/15 text-noche/55 hover:border-gold dark:border-white/15 dark:text-papel/55'
                          }`}
                        >
                          {dLabel}
                        </button>
                      )
                    })}
                  </div>
                  <label className="sr-only" htmlFor={`f-open-${i}`}>Abre</label>
                  <input id={`f-open-${i}`} type="time" value={block.o} onChange={(e) => setBlockTime(i, 'o', e.target.value)} className="input-base !w-auto !px-2.5 !py-2 text-xs" aria-label="Hora de apertura" />
                  <span className="text-xs font-bold text-noche/45 dark:text-papel/45">a</span>
                  <label className="sr-only" htmlFor={`f-close-${i}`}>Cierra</label>
                  <input id={`f-close-${i}`} type="time" value={block.c} onChange={(e) => setBlockTime(i, 'c', e.target.value)} className="input-base !w-auto !px-2.5 !py-2 text-xs" aria-label="Hora de cierre" />
                  <button type="button" onClick={() => removeBlock(i)} aria-label={`Eliminar bloque ${i + 1}`} className="ml-auto rounded-lg p-2 text-red-500/80 transition hover:bg-red-500/10"><Trash2 size={16} aria-hidden /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={addBlock} className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche/70 transition hover:border-gold hover:text-noche dark:border-white/15 dark:text-papel/70 dark:hover:text-gold"><Plus size={14} aria-hidden /> Agregar bloque</button>
            <p className="mt-1.5 text-[10px] text-noche/50 dark:text-papel/50">Bloques por rango de días. Puedes cruzar medianoche (ej.: 18:00 → 02:00). Hora local de Venezuela.</p>
          </fieldset>
          <div className="sm:col-span-2"><label htmlFor="f-tags" className={label}>Etiquetas (separadas por coma)</label><input id="f-tags" value={form.tags} onChange={set('tags')} className="input-base" placeholder="arepas, comida criolla, delivery" maxLength={300} />{fe('tags')}</div>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-noche/10 px-4 py-3 dark:border-white/10 sm:col-span-2">
            <input type="checkbox" checked={form.active} onChange={set('active')} className="h-5 w-5 accent-emerald-500" />
            <span className="text-sm font-semibold text-noche/85 dark:text-papel/85">Tienda activa (visible en el directorio)</span>
          </label>

          {error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-600 dark:text-red-400 sm:col-span-2"><AlertCircle size={14} aria-hidden />{error}</p>}

          <div className="flex gap-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
            <button type="submit" disabled={saving} className="btn-gold flex-1" aria-busy={saving}>
              {saving ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Save size={17} aria-hidden />} Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
