'use client'
// ── Reportar actividad sospechosa / fraude (v3) ─────────────────
// Botón discreto + modal con motivos. POST /api/report-fraud (rate-limit
// por IP, 3 reportes distintos sin resolver ⇒ suspensión automática del
// perfil y alerta prioritaria en /admin).
import { useEffect, useState, type FormEvent } from 'react'
import { Flag, X, Loader2, ShieldCheck } from 'lucide-react'
import { FRAUD_REASONS, FRAUD_REASON_LABEL } from '@/lib/constants'
import type { FraudReason } from '@/types'

export function ReportFraudButton({
  targetType,
  storeSlug,
  jobId,
  compact = false,
}: {
  targetType: 'store' | 'job'
  storeSlug?: string
  jobId?: string
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<FraudReason | ''>('')
  const [comment, setComment] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!reason || sending) return
    setSending(true)
    setError(null)
    try {
      const res = await fetch('/api/report-fraud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, storeSlug, jobId, reason, comment: comment.trim() || null }),
      })
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? 'No se pudo enviar el reporte. Intenta de nuevo.')
        return
      }
      setDone(true)
    } catch {
      setError('Error de conexión. Revisa tu red e inténtalo de nuevo.')
    } finally {
      setSending(false)
    }
  }

  const reset = () => {
    setOpen(false)
    window.setTimeout(() => {
      setReason(''); setComment(''); setDone(false); setError(null)
    }, 250)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'inline-flex items-center gap-1 text-[10px] font-semibold text-noche/40 transition hover:text-red-600 dark:text-papel/40 dark:hover:text-red-400'
            : 'inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2 py-1.5 text-[11px] font-semibold text-noche/45 transition hover:border-red-500/20 hover:bg-red-500/5 hover:text-red-600 dark:text-papel/45 dark:hover:text-red-400'
        }
        aria-label="Reportar actividad sospechosa o fraude"
      >
        <Flag size={compact ? 11 : 12} aria-hidden />
        Reportar actividad sospechosa / fraude
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-noche/75 p-4 backdrop-blur-sm"
          onClick={reset}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-red-500/25 bg-white p-5 shadow-glow dark:bg-noche-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <p id="report-title" className="flex items-center gap-2 font-display text-base font-extrabold text-noche dark:text-white">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
                  <Flag size={18} aria-hidden />
                </span>
                Reportar actividad sospechosa
              </p>
              <button
                type="button"
                onClick={reset}
                aria-label="Cerrar"
                className="rounded-lg p-1.5 text-noche/45 transition hover:bg-noche/5 dark:text-papel/50 dark:hover:bg-white/5"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            {done ? (
              <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold leading-relaxed text-emerald-800 dark:text-emerald-300">
                <ShieldCheck size={18} className="mb-1.5" aria-hidden />
                Gracias. Tu reporte quedó registrado. Si el perfil acumula 3 reportes distintos sin resolver, se suspende automáticamente mientras administración lo revisa.
                <button type="button" onClick={reset} className="btn-gold mt-3 w-full !py-2.5 text-xs">Cerrar</button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <fieldset>
                  <legend className="text-[11px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">Motivo del reporte</legend>
                  <div className="mt-1.5 space-y-1.5">
                    {FRAUD_REASONS.map((r) => (
                      <label
                        key={r}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] font-medium transition ${
                          reason === r
                            ? 'border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300'
                            : 'border-noche/10 text-noche/80 hover:border-red-500/30 dark:border-white/10 dark:text-papel/80'
                        }`}
                      >
                        <input
                          type="radio"
                          name="fraud-reason"
                          value={r}
                          checked={reason === r}
                          onChange={() => setReason(r)}
                          className="h-4 w-4 accent-red-600"
                          required
                        />
                        {FRAUD_REASON_LABEL[r]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="fraud-comment" className="text-[11px] font-bold uppercase tracking-wide text-noche/60 dark:text-papel/60">
                    Comentario breve <span className="font-medium normal-case text-noche/40 dark:text-papel/40">(opcional, máx. 400)</span>
                  </label>
                  <textarea
                    id="fraud-comment"
                    rows={3}
                    maxLength={400}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Cuéntanos qué ocurrió: método de pago que te pidieron, enlaces, números…"
                    className="input-base mt-1.5 text-sm"
                  />
                </div>
                {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>}
                <p className="text-[10px] leading-snug text-noche/50 dark:text-papel/50">
                  Reportar es gratuito y anónimo. Los datos del reporte solo los ve administración de Nexo Tiendas. Uso indebido puede acarrear bloqueo de tu acceso.
                </p>
                <button type="submit" disabled={!reason || sending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-display text-sm font-extrabold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">
                  {sending && <Loader2 size={16} className="animate-spin" aria-hidden />}
                  {sending ? 'Enviando…' : 'Enviar reporte'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
