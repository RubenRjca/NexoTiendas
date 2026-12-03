'use client'
// ── Enlace externo seguro (v3) ──────────────────────────────────
// Interstitial de Seguridad Obligatorio antes de salir a WhatsApp,
// redes o sitios externos. Aviso + enlaces a /terminos y /seguridad.
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { ShieldAlert, X } from 'lucide-react'

export const SECURITY_NOTICE =
  'Nunca envíes pagos por adelantado por WhatsApp, Pago Móvil, transferencias o criptomonedas si no conoces físicamente el comercio o no estás 100% seguro de su reputación. Nexo Tiendas es únicamente un directorio informativo y no intermedia pagos ni se hace responsable por acuerdos externos.'

export function SecureExternalLink({
  href,
  className,
  children,
  ariaLabel,
  title,
  onContinue,
}: {
  href: string
  className?: string
  children: ReactNode
  ariaLabel?: string
  title?: string
  /** Se ejecuta cuando el usuario confirma "Entendido, continuar" (p. ej. registrar visita) */
  onContinue?: () => void
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    setOpen(true)
  }
  const proceed = () => {
    try {
      onContinue?.()
    } catch {
      /* noop */
    }
    window.open(href, '_blank', 'noopener,noreferrer')
    setOpen(false)
  }

  return (
    <>
      <a href={href} className={className} aria-label={ariaLabel ?? title} title={title} onClick={onClick}>
        {children}
      </a>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="interstitial-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-noche/75 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-gold/40 bg-white p-5 shadow-glow dark:border-gold/30 dark:bg-noche-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <p id="interstitial-title" className="flex items-center gap-2 font-display text-base font-extrabold text-noche dark:text-white">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gold/20 text-naranja dark:text-gold">
                  <ShieldAlert size={20} aria-hidden />
                </span>
                Consejo de Seguridad Nexo Tiendas
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar aviso"
                className="rounded-lg p-1.5 text-noche/45 transition hover:bg-noche/5 hover:text-noche dark:text-papel/50 dark:hover:bg-white/5"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-noche/85 dark:text-papel/90">
              <span aria-hidden>⚠️ </span>
              {SECURITY_NOTICE}
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-noche/60 dark:text-papel/60">
              Más información:{' '}
              <Link href="/terminos" className="font-bold text-naranja underline underline-offset-2 hover:brightness-110 dark:text-gold" onClick={() => setOpen(false)}>
                Términos y Condiciones
              </Link>{' '}
              ·{' '}
              <Link href="/seguridad" className="font-bold text-naranja underline underline-offset-2 hover:brightness-110 dark:text-gold" onClick={() => setOpen(false)}>
                Política de Seguridad
              </Link>
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
              <button type="button" onClick={proceed} className="btn-gold !py-2.5 text-sm">
                Entendido, continuar
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-noche/15 px-4 py-2.5 text-sm font-bold text-noche/75 transition hover:bg-noche/5 dark:border-white/15 dark:text-papel/80 dark:hover:bg-white/5"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
