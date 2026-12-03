'use client'
// ── Paneles anti-fraude v3 para /admin ──────────────────────────
// 1) Alertas prioritarias (auto-suspensión por reportes) con "Marcar revisada"
// 2) Solicitudes "Publicar mi tienda" pendientes de revisión (aprobar/rechazar)
import { useEffect, useState } from 'react'
import {
  Siren, Inbox, Check, X, Loader2, ShieldCheck, MessageCircle, Store, Briefcase, ListChecks,
} from 'lucide-react'
import { whatsappLink } from '@/lib/constants'

interface AlertRow {
  id: string
  severity: 'high' | 'medium'
  title: string
  detail: string
  target_type: 'store' | 'job'
  target_store_slug: string | null
  target_job_id: string | null
  created_at: string
}
interface LeadRow {
  id: string
  business_name: string
  business_type: string
  state: string
  city: string
  phone: string
  website: string | null
  plan: string
  message: string | null
  origin_type: string
  status: string
  created_at: string
}
interface Counts { suspendedStores: number; pendingStores: number; suspendedJobs: number; pendingLeads: number }

const dateFmt = (iso: string) =>
  new Date(iso).toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

export function AntiFraudPanel() {
  const [alerts, setAlerts] = useState<AlertRow[]>([])
  const [leads, setLeads] = useState<LeadRow[]>([])
  const [counts, setCounts] = useState<Counts>({ suspendedStores: 0, pendingStores: 0, suspendedJobs: 0, pendingLeads: 0 })
  const [loaded, setLoaded] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = () => {
    Promise.all([
      fetch('/api/admin/alerts', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/admin/leads', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([a, l]) => {
        if (a?.ok) { setAlerts(a.alerts ?? []); setCounts(a.counts ?? counts) }
        if (l?.ok) setLeads((l.leads ?? []).filter((x: LeadRow) => x.status === 'pending_review'))
      })
      .catch(() => setError('No se pudieron cargar las alertas. Revisa la conexión.'))
      .finally(() => setLoaded(true))
  }
  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps

  const resolveAlert = async (id: string) => {
    setBusyId(id); setError(null)
    try {
      const res = await fetch('/api/admin/alerts', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data?.error ?? 'No se pudo marcar revisada.')
      setAlerts((list) => list.filter((x) => x.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado.')
    } finally {
      setBusyId(null)
    }
  }

  const leadAction = async (id: string, action: 'approve' | 'reject') => {
    setBusyId(id); setError(null)
    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data?.error ?? 'No se pudo actualizar la solicitud.')
      setLeads((list) => list.filter((x) => x.id !== id))
      setCounts((c) => ({ ...c, pendingLeads: Math.max(0, c.pendingLeads - 1) }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado.')
    } finally {
      setBusyId(null)
    }
  }

  const pendingLeads = leads.filter((l) => l.status === 'pending_review')

  return (
    <section aria-label="Blindaje anti-fraude" className="mt-6 grid gap-4 lg:grid-cols-2">
      {/* ── Alertas prioritarias ── */}
      <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-red-500/15 pb-2">
          <h2 className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.18em] text-red-600 dark:text-red-400">
            <Siren size={15} aria-hidden /> Alertas prioritarias anti-fraude
            {alerts.length > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-black text-white">{alerts.length}</span>}
          </h2>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-noche/55 dark:text-papel/55">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-400"><Store size={10} aria-hidden />{counts.suspendedStores} susp.</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-amber-700 dark:text-amber-400"><Briefcase size={10} aria-hidden />{counts.suspendedJobs} susp.</span>
          </div>
        </div>
        {!loaded ? (
          <p className="flex items-center gap-2 py-4 text-xs font-semibold text-noche/50 dark:text-papel/50"><Loader2 size={14} className="animate-spin" aria-hidden /> Cargando alertas…</p>
        ) : alerts.length === 0 ? (
          <p className="flex items-center gap-2 py-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><ShieldCheck size={16} aria-hidden /> Sin alertas sin resolver. La red está bajo revisión constante.</p>
        ) : (
          <ul className="mt-2 divide-y divide-red-500/10">
            {alerts.map((a) => (
              <li key={a.id} className="flex items-start gap-3 py-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600/15 text-red-600 dark:text-red-400"><Siren size={15} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-extrabold leading-snug text-noche dark:text-white">{a.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-noche/70 dark:text-papel/70">{a.detail}</p>
                  <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-noche/45 dark:text-papel/45">{a.target_type === 'store' ? `Tienda: ${a.target_store_slug}` : `Vacante: ${a.target_job_id?.slice(0, 8)}…`} · {dateFmt(a.created_at)}</p>
                  <button
                    type="button"
                    onClick={() => resolveAlert(a.id)}
                    disabled={busyId === a.id}
                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-400"
                  >
                    {busyId === a.id ? <Loader2 size={11} className="animate-spin" aria-hidden /> : <Check size={11} aria-hidden />} Marcar revisada
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Solicitudes en revisión ── */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/15 pb-2">
          <h2 className="flex items-center gap-2 font-display text-xs font-extrabold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-400">
            <Inbox size={15} aria-hidden /> Solicitudes “Publicar mi tienda”
            {pendingLeads.length > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-600 px-1.5 text-[10px] font-black text-white">{pendingLeads.length}</span>}
          </h2>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-noche/55 dark:text-papel/55"><ListChecks size={11} aria-hidden />Ninguna se publica sin tu aprobación</span>
        </div>
        {!loaded ? (
          <p className="flex items-center gap-2 py-4 text-xs font-semibold text-noche/50 dark:text-papel/50"><Loader2 size={14} className="animate-spin" aria-hidden /> Cargando solicitudes…</p>
        ) : pendingLeads.length === 0 ? (
          <p className="flex items-center gap-2 py-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><ShieldCheck size={16} aria-hidden /> Sin solicitudes pendientes. Buen trabajo.</p>
        ) : (
          <ul className="mt-2 max-h-80 divide-y divide-amber-500/10 overflow-y-auto">
            {pendingLeads.map((l) => (
              <li key={l.id} className="py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[12px] font-extrabold leading-snug text-noche dark:text-white">{l.business_name}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-noche/65 dark:text-papel/65">{l.city}, {l.state} · Plan {l.plan} · {l.origin_type === 'web_client' ? 'Cliente con plan web' : 'Directo app'}</p>
                    <a href={`tel:${l.phone}`} className="mt-0.5 block text-[11px] font-semibold text-naranja hover:underline dark:text-gold">{l.phone}</a>
                    {l.website && <p className="truncate text-[10px] text-noche/50 dark:text-papel/50">{l.website}</p>}
                    {l.message && <p className="mt-1 line-clamp-2 max-w-xs text-[10px] leading-snug text-noche/60 dark:text-papel/60">“{l.message}”</p>}
                    <p className="mt-1 text-[9px] font-bold uppercase tracking-widest text-noche/40 dark:text-papel/40">{dateFmt(l.created_at)} · {l.business_type || 'comercio'}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <a href={whatsappLink(`Hola ${l.business_name}, soy de Nexo Tiendas sobre tu solicitud de publicación.`)} target="_blank" rel="noopener noreferrer" aria-label="Contactar por WhatsApp" className="rounded-lg border border-emerald-600/30 bg-emerald-500/10 p-2 text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-400">
                      <MessageCircle size={14} aria-hidden />
                    </a>
                    <button type="button" onClick={() => leadAction(l.id, 'approve')} disabled={busyId === l.id} aria-label={`Aprobar solicitud de ${l.business_name}`} title="Aprobar (habilita alta pública)" className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-white transition hover:bg-emerald-700 disabled:opacity-50">
                      {busyId === l.id ? <Loader2 size={11} className="animate-spin" aria-hidden /> : <Check size={11} aria-hidden />} Aprobar
                    </button>
                    <button type="button" onClick={() => leadAction(l.id, 'reject')} disabled={busyId === l.id} aria-label={`Rechazar solicitud de ${l.business_name}`} title="Rechazar solicitud" className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400">
                      <X size={11} aria-hidden /> Rechazar
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p role="alert" className="lg:col-span-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400">{error}</p>}
    </section>
  )
}
