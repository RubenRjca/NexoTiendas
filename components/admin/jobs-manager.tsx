'use client'
// ── Publicar y administrar vacantes (caducidad obligatoria) ─────
// El comercio elige cuántos días estará activa (3/7/15/30) y puede
// marcarla como "Vacante Cubierta / Cerrar" en cualquier momento.
// Las consultas públicas filtran vencidas y cerradas automáticamente.
import { useCallback, useEffect, useState } from 'react'
import { Briefcase, Loader2, Send, AlertCircle, BadgeCheck } from 'lucide-react'
import { VE_STATES, VE_LOCATIONS, JOB_JORNADA_LABEL } from '@/lib/constants'
import type { JobJornada, Store } from '@/types'

interface JobRow {
  id: string; store_slug: string; title: string; jornada: JobJornada
  category: string; state: string; city: string; salary: string | null
  status: 'active' | 'closed' | 'suspended'; published_at: string; expires_at: string
}

const VIGENCIA = [
  { days: 3, label: '3 días' },
  { days: 7, label: '7 días' },
  { days: 15, label: '15 días' },
  { days: 30, label: '30 días' },
]

export function JobsManager({ stores }: { stores: Store[] }) {
  const [rows, setRows] = useState<JobRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [form, setForm] = useState({ storeSlug: '', title: '', description: '', jornada: 'tiempo_completo' as JobJornada, category: 'ventas', state: 'Distrito Capital', city: 'Caracas', salary: '', days: 15 })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/jobs', { cache: 'no-store' })
      const data = await res.json() as { ok: boolean; jobs?: JobRow[] }
      if (data.ok) setRows(data.jobs ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const cities = VE_LOCATIONS[form.state] ?? []

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(null); setNotice(null)
    const expiresAt = new Date(Date.now() + form.days * 86_400_000).toISOString()
    try {
      const res = await fetch('/api/admin/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeSlug: form.storeSlug, title: form.title, description: form.description, jornada: form.jornada, category: form.category, state: form.state, city: form.city, salary: form.salary.trim() || null, expiresAt }),
      })
      const data = await res.json() as { ok: boolean; error?: string; fieldErrors?: Record<string, string> }
      if (!res.ok || !data.ok) {
        const firstField = data.fieldErrors ? Object.values(data.fieldErrors)[0] : null
        throw new Error(firstField ?? data.error ?? 'No se pudo publicar.')
      }
      setNotice('Vacante publicada con caducidad. Aparecerá en Trabajos hasta vencer o cerrarse.')
      setForm((f) => ({ ...f, title: '', description: '', salary: '' }))
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión.')
    } finally {
      setBusy(false)
    }
  }

  const closeJob = async (id: string) => {
    if (!window.confirm('¿Marcar esta vacante como cubierta/cerrada? Dejará de aparecer de inmediato.')) return
    const res = await fetch(`/api/admin/jobs/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'close' }) })
    if (res.ok) setRows((list) => list.map((r) => (r.id === id ? { ...r, status: 'closed' } : r)))
  }

  const reactivateJob = async (id: string) => {
    if (!window.confirm('¿Reactivar esta vacante? Volverá a ser visible si aún no venció.')) return
    const res = await fetch(`/api/admin/jobs/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reactivate' }) })
    if (res.ok) setRows((list) => list.map((r) => (r.id === id ? { ...r, status: 'active' } : r)))
  }

  const activeStores = stores.filter((s) => s.active)
  const label = 'mb-1.5 block text-[10px] font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70'
  const live = rows.filter((r) => r.status === 'active' && Date.parse(r.expires_at) > Date.now())

  return (
    <section className="mt-8" aria-label="Vacantes y trabajos">
      <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-noche dark:text-white"><Briefcase size={19} className="text-naranja dark:text-gold" aria-hidden /> Trabajos y Vacantes</h2>
      <p className="mt-0.5 text-[11px] font-semibold text-noche/55 dark:text-papel/55">Caducidad obligatoria (3/7/15/30 días). Las vencidas se ocultan solas; ciérralas antes con “Vacante Cubierta”.</p>

      <form onSubmit={submit} className="card mt-3 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="job-store" className={label}>Tienda *</label>
          <select id="job-store" required value={form.storeSlug} onChange={(e) => setForm((f) => ({ ...f, storeSlug: e.target.value }))} className="input-base">
            <option value="">Selecciona…</option>
            {activeStores.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-2">
          <label htmlFor="job-title" className={label}>Puesto / Cargo *</label>
          <input id="job-title" required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} maxLength={120} placeholder="Ej.: Cocinero/a de cocina venezolana" className="input-base" />
        </div>
        <div>
          <label htmlFor="job-jornada" className={label}>Jornada *</label>
          <select id="job-jornada" value={form.jornada} onChange={(e) => setForm((f) => ({ ...f, jornada: e.target.value as JobJornada }))} className="input-base">
            {Object.entries(JOB_JORNADA_LABEL).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="job-desc" className={label}>Descripción y requisitos *</label>
          <input id="job-desc" required value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={600} placeholder="Funciones, requisitos, disponibilidad…" className="input-base" />
        </div>
        <div>
          <label htmlFor="job-state" className={label}>Estado *</label>
          <select id="job-state" value={form.state} onChange={(e) => { const st = e.target.value; setForm((f) => ({ ...f, state: st, city: (VE_LOCATIONS[st] ?? [''])[0] })) }} className="input-base">{VE_STATES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        </div>
        <div>
          <label htmlFor="job-city" className={label}>Ciudad *</label>
          <input id="job-city" list="job-ciudades" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="input-base" maxLength={80} /><datalist id="job-ciudades">{cities.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div>
          <label htmlFor="job-cat" className={label}>Oficio / Categoría</label>
          <input id="job-cat" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className="input-base" maxLength={60} placeholder="ventas, cocina, tecnología…" />
        </div>
        <div>
          <label htmlFor="job-salary" className={label}>Oferta económica (opcional)</label>
          <input id="job-salary" value={form.salary} onChange={(e) => setForm((f) => ({ ...f, salary: e.target.value }))} className="input-base" maxLength={80} placeholder="A convenir / USD 250 + comisión" />
        </div>
        <div>
          <label htmlFor="job-days" className={label}>La vacante estará activa *</label>
          <select id="job-days" value={form.days} onChange={(e) => setForm((f) => ({ ...f, days: Number(e.target.value) }))} className="input-base">{VIGENCIA.map((v) => <option key={v.days} value={v.days}>{v.label}</option>)}</select>
        </div>
        {error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 sm:col-span-2 lg:col-span-4"><AlertCircle size={14} aria-hidden />{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 sm:col-span-2 lg:col-span-4">{notice}</p>}
        <div className="sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={busy} className="btn-gold" aria-busy={busy}>{busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Send size={17} aria-hidden />} Publicar vacante</button>
        </div>
      </form>

      <div className="mt-3 overflow-x-auto overflow-hidden rounded-2xl border border-noche/10 dark:border-white/10">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="bg-noche text-[9px] font-bold uppercase tracking-widest text-gold dark:bg-noche-800">
            <tr><th className="px-4 py-2.5">Puesto</th><th className="px-4 py-2.5">Tienda</th><th className="px-4 py-2.5">Ubicación</th><th className="px-4 py-2.5">Estado</th><th className="px-4 py-2.5">Vence / acciones</th></tr>
          </thead>
          <tbody className="divide-y divide-noche/10 bg-white dark:divide-white/10 dark:bg-noche-700/60">
            {loading && <tr><td colSpan={5} className="px-4 py-6 text-center"><Loader2 size={18} className="mx-auto animate-spin text-noche/55 dark:text-papel/55" aria-label="Cargando" /></td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-noche/55 dark:text-papel/55">Aún no hay vacantes publicadas.</td></tr>}
            {rows.map((r) => {
              const expired = Date.parse(r.expires_at) <= Date.now()
              const liveRow = r.status === 'active' && !expired
              return (
                <tr key={r.id} className={!liveRow ? 'opacity-55' : undefined}>
                  <td className="max-w-[220px] truncate px-4 py-2.5 font-bold text-noche dark:text-white" title={r.title}>{r.title}</td>
                  <td className="px-4 py-2.5 text-noche/75 dark:text-papel/75">{r.store_slug}</td>
                  <td className="px-4 py-2.5 text-noche/75 dark:text-papel/75">{r.city}, {r.state}</td>
                  <td className="px-4 py-2.5">{r.status === 'suspended' ? <span className="font-bold text-red-600 dark:text-red-400">Suspendida · Fraude</span> : r.status === 'closed' ? <span className="font-bold text-red-500">Cerrada</span> : expired ? <span className="font-bold text-amber-600 dark:text-amber-400">Vencida</span> : <span className="font-bold text-emerald-600 dark:text-emerald-400">Activa</span>}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-noche/65 dark:text-papel/65">{new Date(r.expires_at).toLocaleDateString('es-VE')}</span>
                      {r.status === 'suspended' && (
                        <button type="button" onClick={() => reactivateJob(r.id)} className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-400" title="Reactivar vacante; volverá a ser visible si no venció">
                          Reactivar
                        </button>
                      )}
                      {r.status === 'active' && !expired && (
                        <button type="button" onClick={() => closeJob(r.id)} className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-400" title="Marcar como cubierta y ocultar de inmediato">
                          <span className="inline-flex items-center gap-1"><BadgeCheck size={11} aria-hidden />Vacante Cubierta</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {live.length > 0 && <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-noche/45 dark:text-papel/45">{live.length} vacante(s) visible(s) ahora en /trabajos</p>}
    </section>
  )
}
