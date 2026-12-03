'use client'
// ── Compartir la app (v5) ───────────────────────────────────────
// Web Share API en dispositivos que la soportan; si no, copia el
// enlace oficial. Úsalo donde antes iba cualquier CTA de instalación
// dentro de la experiencia de app instalada.
import { useEffect, useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { SITE_NAME, SITE_URL } from '@/lib/constants'

export function ShareAppButton({ className = '', label = 'Compartir' }: { className?: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2500)
    return () => window.clearTimeout(t)
  }, [copied])

  const share = async () => {
    const text = `${SITE_NAME} — la red del comercio local hispanohablante. Tiendas, servicios, oficios, ofertas y vacantes en un solo lugar. Descúbrela aquí:`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: SITE_NAME, text, url: SITE_URL })
        return
      } catch (err) {
        // Usuario canceló el menú nativo: no copiar nada ni molestar
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${SITE_URL}`)
      setCopied(true)
    } catch {
      window.prompt('Copia el enlace de Nexo Tiendas:', SITE_URL)
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2.5 font-display text-xs font-extrabold text-noche transition hover:brightness-110 active:scale-[0.98] ${className}`}
    >
      {copied ? <Check size={16} aria-hidden /> : <Share2 size={16} aria-hidden />}
      {copied ? '¡Enlace copiado!' : label}
    </button>
  )
}
