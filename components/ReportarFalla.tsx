'use client'
// ── Reportar falla (global, discreto) ─────────────────────────────
// Clientes, mini tienditas, vendedores, comercios y visitantes
// reportan bugs/problemas desde cualquier parte (pie de página, /mini,
// paginita). Guarda rol, identificador, enlace, ruta, dispositivo y
// mensaje en error_reports (Supabase). Solo Super-Admin lee/gestiona.
import { useState } from 'react'
import { Wrench, X, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'

const ROLES = [
  { id: 'visitante', label: 'Visitante' },
  { id: 'cliente', label: 'Cliente de la red' },
  { id: 'cliente_mini', label: 'Cliente de Mini Tiendita' },
  { id: 'vendedor', label: 'Vendedor Mini Tiendita' },
  { id: 'comercio', label: 'Comercio / tienda' },
] as const

export function ReportarFallaButton({ role = 'visitante', identifier = '', link, variant = 'chip' }: {
  role?: (typeof ROLES)[number]['id']
  identifier?: string
  link?: string
  variant?: 'chip' | 'link'
}) {
  const [open, setOpen] = useState(false)
  const [cuerpo, setCuerpo] = useState('')
  const [name, setName] = useState('')
  const [id, setId] = useState(identifier)
  const [rol, setRol] = useState<(typeof ROLES)[number]['id']>(role)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    const msg = cuerpo.trim()
    if (msg.length < 3 || sending) return
    setSending(true); setError(null)
    try {
      const res = await fetch('/api/error-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: rol,
          name: name.trim().slice(0, 120),
          identifier: id.trim().slice(0, 200),
          link: (link ?? `${window.location.pathname}${window.location.search}`).slice(0, 300),
          path: window.location.pathname.slice(0, 300),
          device: navigator.userAgent.slice(0, 300),
          message: msg.slice(0, 2000),
        }),
      })
      const json = await res.json() as { ok: boolean; error?: string }
      if (json.ok) { setDone(true); setCuerpo('') } else { setError(json.error ?? 'No se pudo enviar el reporte.') }
    } catch {
      setError('Sin conexión. Intenta de nuevo en unos minutos.')
    } finally { setSending(false) }
  }

  const trigger = variant === 'link'
    ? <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 transition hover:text-gold"><Wrench size={15} aria-hidden /> Reportar falla</button>
    : <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-noche/12 px-3 py-2 text-[10px] font-bold text-noche/55 transition hover:border-gold hover:text-naranja dark:border-white/12 dark:text-papel/55 dark:hover:text-gold"><Wrench size={12} aria-hidden /> Reportar falla</button>

  return (
    <>
      {trigger}
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Reportar una falla" className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-papel p-5 dark:bg-noche-800">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">Ayúdanos a mejorar</p>
                <h3 className="font-display text-lg font-extrabold text-noche dark:text-white">Reportar una falla</h3>
                <p className="mt-0.5 text-[10px] font-semibold text-noche/55 dark:text-papel/55">Un error, algo que no carga, un botón roto… cuéntanos qué pasó y dónde.</p>
              </div>
              <button type="button" onClick={() => { setOpen(false); setDone(false); setError(null) }} aria-label="Cerrar" className="rounded-xl border border-noche/15 p-2 text-noche/60 dark:border-white/15 dark:text-papel/60"><X size={17} aria-hidden /></button>
            </div>
            {done ? (
              <div role="status" className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 size={34} className="mx-auto text-emerald-500" aria-hidden />
                <p className="mt-2 font-display text-sm font-extrabold text-noche dark:text-white">¡Reporte recibido!</p>
                <p className="mt-1 text-[11px] leading-snug text-noche/65 dark:text-papel/65">El equipo de Nexo Tiendas lo revisará y buscará una solución. ¡Gracias por avisar!</p>
                <button type="button" onClick={() => { setOpen(false); setDone(false) }} className="btn-gold mt-3 !py-2.5 text-xs">Cerrar</button>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <select value={rol} onChange={(e) => setRol(e.target.value as typeof rol)} className="input-base !py-2.5 text-xs" aria-label="¿Quién eres?">
                    {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Nombre (opcional)" aria-label="Tu nombre" className="input-base !py-2.5 text-xs" />
                </div>
                <input value={id} onChange={(e) => setId(e.target.value)} maxLength={200} placeholder="Correo, usuario o código de cliente (opcional)" aria-label="Identificador" className="input-base !py-2.5 text-xs" />
                <textarea autoFocus value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} maxLength={2000} rows={4} placeholder="¿Qué pasó? ¿En qué parte estabas? ¿Qué esperabas que pasara?" aria-label="Describe la falla" className="input-base !py-2.5 text-xs" />
                <p className="text-right text-[8px] font-semibold text-noche/40 dark:text-papel/40">{cuerpo.length}/2000</p>
                {error && <p role="alert" className="flex items-start gap-2 text-[11px] font-semibold text-red-600 dark:text-red-400"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}
                <button type="button" onClick={() => void submit()} disabled={cuerpo.trim().length < 3 || sending} className="btn-gold flex w-full !py-3.5 disabled:opacity-40" aria-busy={sending}>{sending ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Wrench size={17} aria-hidden />} Enviar reporte</button>
                <p className="text-center text-[8px] font-semibold uppercase tracking-widest text-noche/35 dark:text-papel/35">Se guardan: tu rol, la página y tu dispositivo · Nunca contraseñas ni datos de pago</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
