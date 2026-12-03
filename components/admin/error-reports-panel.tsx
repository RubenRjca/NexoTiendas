'use client'
// ── Reportes de Fallas (bandeja del Super-Admin) ──────────────────
// Lectura/gestión solo con sesión de administrador. Soporta descarga
// del documento consolidado (.md) para análisis por IA.
import { useEffect, useMemo, useState } from 'react'
import { Wrench, Loader2, AlertTriangle, RefreshCw, ExternalLink, FileDown, Inbox } from 'lucide-react'

type Status = 'nuevo' | 'revisado' | 'resuelto'
interface Report {
  id: string; created_at: string; role: string; name: string; identifier: string
  link: string; path: string; device: string; message: string; status: Status; admin_note: string
}
const ROLE_LABEL: Record<string, string> = { visitante: 'Visitante', cliente: 'Cliente red', cliente_mini: 'Cliente Mini', vendedor: 'Vendedor Mini', comercio: 'Comercio' }
const STATUS_CLS: Record<Status, string> = {
  nuevo: 'border-red-400/50 bg-red-500/10 text-red-600 dark:text-red-400',
  revisado: 'border-amber-400/50 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  resuelto: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
}

export function ErrorReportsPanel() {
  const [reports, setReports] = useState<Report[] | null>(null)
  const [counts, setCounts] = useState<Record<string, number>>({ nuevo: 0, revisado: 0, resuelto: 0 })
  const [filter, setFilter] = useState<'todos' | Status>('todos')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/admin/error-reports', { cache: 'no-store' })
      const json = await res.json() as { ok: boolean; reports?: Report[]; counts?: Record<string, number>; error?: string }
      if (!json.ok) throw new Error(json.error ?? 'No se pudo cargar.')
      setReports(json.reports ?? [])
      setCounts(json.counts ?? { nuevo: 0, revisado: 0, resuelto: 0 })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar.')
    } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const visible = useMemo(() => (reports ?? []).filter((r) => filter === 'todos' || r.status === filter), [reports, filter])

  const patch = async (id: string, body: Record<string, unknown>) => {
    setSavingId(id); setError(null)
    try {
      const res = await fetch('/api/admin/error-reports', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...body }) })
      const json = await res.json() as { ok: boolean; error?: string }
      if (!json.ok) throw new Error(json.error ?? 'No se pudo guardar.')
      await load()
    } catch (err) { setError(err instanceof Error ? err.message : 'No se pudo guardar.') }
    finally { setSavingId(null) }
  }

  return (
    <section aria-labelledby="fallas-title" className="card mt-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="fallas-title" className="flex items-center gap-2 font-display text-lg font-extrabold text-noche dark:text-white"><Wrench size={18} className="text-naranja dark:text-gold" aria-hidden /> Reportes de Fallas</h2>
          <p className="text-[11px] font-semibold text-noche/55 dark:text-papel/55">nuevo: <b>{counts.nuevo ?? 0}</b> · revisado: <b>{counts.revisado ?? 0}</b> · resuelto: <b>{counts.resuelto ?? 0}</b></p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void load()} className="flex items-center gap-1.5 rounded-xl border border-noche/15 px-3 py-2 text-[11px] font-bold text-noche/70 transition hover:border-gold dark:border-white/15 dark:text-papel/70"><RefreshCw size={13} aria-hidden /> Actualizar</button>
          <a href="/api/admin/error-reports?format=md" download className="btn-gold !px-4 !py-2 text-xs"><FileDown size={15} aria-hidden /> Descargar Documento para Análisis IA</a>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar por estado">
        {(['todos', 'nuevo', 'revisado', 'resuelto'] as const).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={`rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest transition ${filter === f ? 'border-gold bg-gold/15 text-naranja dark:text-gold' : 'border-noche/15 text-noche/55 dark:border-white/15 dark:text-papel/55'}`}>{f === 'todos' ? `Todos (${reports?.length ?? 0})` : `${f} (${counts[f] ?? 0})`}</button>
        ))}
      </div>

      {error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

      {loading ? (
        <p className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-noche/55 dark:text-papel/55"><Loader2 size={16} className="animate-spin" aria-hidden /> Cargando reportes…</p>
      ) : !reports || reports.length === 0 ? (
        <p className="flex flex-col items-center gap-2 py-8 text-center text-[12px] font-semibold text-noche/50 dark:text-papel/50"><Inbox size={30} className="text-noche/30 dark:text-papel/30" aria-hidden /> Aún no hay reportes de fallas.</p>
      ) : (
        <ul className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1">
          {visible.map((r) => (
            <li key={r.id} className="rounded-2xl border border-noche/10 p-3 dark:border-white/10">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-widest ${STATUS_CLS[r.status]}`}>{r.status}</span>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:text-papel/50">{ROLE_LABEL[r.role] ?? r.role} · {new Date(r.created_at).toLocaleString('es-VE')}</span>
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-noche/60 dark:text-papel/60">{r.name || 'Anónimo'}{r.identifier ? ` · ${r.identifier}` : ''}</p>
                  <p className="mt-0.5 truncate text-[9px] font-semibold uppercase tracking-widest text-noche/40 dark:text-papel/40" title={r.device}>{r.path || '—'}{r.device ? ` · ${r.device.slice(0, 60)}` : ''}</p>
                </div>
                {r.link && <a href={r.link.startsWith('http') ? r.link : `https://nexotiendas.vercel.app${r.link}`} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-2.5 py-2 text-[10px] font-bold text-sky-700 dark:text-sky-300"><ExternalLink size={12} aria-hidden /> Ver origen</a>}
              </div>
              <p className="mt-2 whitespace-pre-wrap rounded-xl border border-noche/10 bg-noche/[0.03] px-3 py-2 text-[11px] font-semibold leading-snug text-noche/85 dark:border-white/10 dark:bg-white/5 dark:text-papel/85">{r.message}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor={`status-${r.id}`}>Cambiar estado</label>
                <select id={`status-${r.id}`} value={r.status} disabled={savingId === r.id} onChange={(e) => void patch(r.id, { status: e.target.value })} className="rounded-xl border border-noche/15 bg-transparent px-2 py-1.5 text-[10px] font-bold text-noche outline-none dark:border-white/15 dark:text-papel">
                  <option value="nuevo">nuevo</option>
                  <option value="revisado">revisado</option>
                  <option value="resuelto">resuelto</option>
                </select>
                <input defaultValue={r.admin_note} onChange={(e) => setNoteDraft((m) => ({ ...m, [r.id]: e.target.value }))} maxLength={500} placeholder="Nota interna (opcional)" aria-label="Nota interna" className="min-w-36 flex-1 rounded-xl border border-noche/15 bg-transparent px-2 py-1.5 text-[10px] font-semibold text-noche outline-none placeholder:text-noche/35 dark:border-white/15 dark:text-papel dark:placeholder:text-papel/35" onKeyDown={(e) => { if (e.key === 'Enter' && noteDraft[r.id] !== undefined) void patch(r.id, { admin_note: noteDraft[r.id] }) }} />
                <button type="button" disabled={savingId === r.id || noteDraft[r.id] === undefined} onClick={() => void patch(r.id, { admin_note: noteDraft[r.id] ?? '' })} className="rounded-xl border border-noche/15 px-2.5 py-1.5 text-[10px] font-bold text-noche/70 disabled:opacity-40 dark:border-white/15 dark:text-papel/70">{savingId === r.id ? '…' : 'Guardar nota'}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
