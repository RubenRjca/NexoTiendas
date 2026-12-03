'use client'
// ── Escáner de QR de cliente (cámara del navegador) ───────────────
// Lee el QR del cliente (enlace con ?c=CODIGO o el código en texto)
// y devuelve el código para saltar a la ficha exacta.
import { useEffect, useRef, useState } from 'react'
import { X, Camera, Loader2, AlertTriangle } from 'lucide-react'

export function ScannerModal({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const [status, setStatus] = useState<'starting' | 'scanning' | 'error'>('starting')
  const [error, setError] = useState<string | null>(null)
  const [manual, setManual] = useState('')
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null)
  const detectedRef = useRef(false)

  const parseCode = (raw: string): string | null => {
    const text = String(raw).trim()
    if (!text) return null
    try {
      const url = new URL(text)
      const c = url.searchParams.get('c')
      if (c && /^[A-Za-z0-9]{4,10}$/.test(c)) return c.toUpperCase()
    } catch { /* no es URL */ }
    const direct = text.match(/^[A-Za-z0-9]{4,10}$/)
    return direct ? text.toUpperCase() : null
  }

  const finish = (code: string) => {
    if (detectedRef.current) return
    detectedRef.current = true
    const scanner = scannerRef.current
    const done = () => onDetected(code)
    if (scanner) scanner.stop().then(() => { try { scanner.clear() } catch { /* ya limpio */ } ; done() }).catch(done)
    else done()
  }

  useEffect(() => {
    let cancelled = false
    const elementId = 'mini-qr-reader'
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (cancelled) return
      const scanner = new Html5Qrcode(elementId, { verbose: false })
      scannerRef.current = scanner as unknown as { stop: () => Promise<void>; clear: () => void }
      scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decoded: string) => {
          const code = parseCode(decoded)
          if (code) finish(code)
        },
        () => { /* frames sin QR: ignorar */ },
      ).then(() => { if (!cancelled) setStatus('scanning') })
      .catch(() => {
        if (cancelled) return
        setStatus('error')
        setError('No se pudo abrir la cámara. Revisa el permiso de cámara o escribe el código manualmente.')
      })
    }).catch(() => {
      if (cancelled) return
      setStatus('error')
      setError('El escáner no está disponible en este navegador. Escribe el código manualmente.')
    })
    return () => {
      cancelled = true
      const scanner = scannerRef.current
      if (scanner && !detectedRef.current) {
        scanner.stop().then(() => scanner.clear()).catch(() => undefined)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div role="dialog" aria-modal="true" aria-label="Escanear QR de cliente" className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl bg-noche p-5 text-papel sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.3em] text-gold"><Camera size={13} aria-hidden /> Escanear QR</p>
            <h2 className="mt-0.5 font-display text-lg font-extrabold text-white">Apunta al QR del cliente</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar escáner" className="rounded-xl border border-white/15 p-2 text-papel/70"><X size={17} aria-hidden /></button>
        </div>

        <div id="mini-qr-reader" className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-black [&_video]:!h-64 [&_video]:!w-full [&_video]:object-cover [&_img]:hidden" />
        {status === 'starting' && <p className="mt-3 flex items-center justify-center gap-2 text-[11px] font-semibold text-papel/60"><Loader2 size={14} className="animate-spin" aria-hidden /> Abriendo cámara…</p>}
        {status === 'error' && error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2.5 text-[11px] font-semibold text-amber-300"><AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {error}</p>}

        <form onSubmit={(e) => { e.preventDefault(); const code = parseCode(manual); if (code) finish(code) }} className="mt-3 flex gap-2">
          <input value={manual} onChange={(e) => setManual(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))} placeholder="O escribe el código (K7M2QX)" aria-label="Código del cliente" className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 text-center font-display text-sm font-extrabold uppercase tracking-[0.3em] text-gold outline-none placeholder:font-sans placeholder:text-[10px] placeholder:font-semibold placeholder:tracking-normal placeholder:text-papel/40" />
          <button type="submit" disabled={manual.length < 4} className="h-11 shrink-0 rounded-xl bg-gold px-4 font-display text-[11px] font-extrabold uppercase text-noche disabled:opacity-40">Abrir</button>
        </form>
        <p className="mt-2 text-center text-[8px] font-semibold uppercase tracking-widest text-papel/40">El QR abre la ficha exacta del cliente: domicilio, saldo y pendientes</p>
      </div>
    </div>
  )
}
