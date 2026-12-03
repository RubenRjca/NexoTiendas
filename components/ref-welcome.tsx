'use client'
// ── Bienvenida a referidos (v3) ─────────────────────────────────
// Si el visitante llega con ?ref=compartido, muestra una ventana
// flotante elegante (una vez por sesión) que invita a explorar la
// plataforma. No bloquea la navegación: se cierra con un clic.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Sparkles, X, Store, Compass } from 'lucide-react'

const DISMISS_KEY = 'nexo:ref-compartido-v3'

export function RefWelcome() {
  const params = useSearchParams()
  const isRef = params?.get('ref') === 'compartido'
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!isRef) return
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === '1') return
    } catch {
      // sessionStorage no disponible (modo privado): mostrar igualmente
    }
    const t = window.setTimeout(() => setVisible(true), 700)
    return () => window.clearTimeout(t)
  }, [isRef])

  const dismiss = () => {
    setVisible(false)
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* noop */
    }
  }

  if (!visible) return null
  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="ref-welcome-title"
      className="fixed inset-x-3 bottom-20 z-[55] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-md"
    >
      <div className="overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-[#0A1633] via-[#131F45] to-[#1D2F5C] p-5 text-papel shadow-glow">
        <div className="flex items-start justify-between gap-3">
          <p id="ref-welcome-title" className="flex items-center gap-2 font-display text-[15px] font-extrabold leading-snug text-white">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-gold">
              <Sparkles size={18} aria-hidden />
            </span>
            ¡Te han recomendado este comercio en Nexo Tiendas!
          </p>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Recordar más tarde"
            className="rounded-lg p-1.5 text-papel/60 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <p className="mt-2.5 text-[13px] leading-relaxed text-papel/85">
          Aquí puedes ver toda la información verificada del negocio que te compartieron, sus promociones y canales directos. Explora cientos de comercios y servicios en un solo lugar, sigue a tus favoritos o registra tu propio emprendimiento para llegar a más clientes.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={dismiss} className="btn-gold inline-flex flex-1 items-center justify-center gap-2 !py-2.5 text-xs">
            <Compass size={15} aria-hidden /> Explorar este negocio
          </button>
          <Link
            href="/publicar"
            onClick={dismiss}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-2.5 text-xs font-bold text-gold transition hover:bg-gold hover:text-noche"
          >
            <Store size={15} aria-hidden /> Conocer Nexo Tiendas / Publicar mi negocio
          </Link>
        </div>
      </div>
    </div>
  )
}
