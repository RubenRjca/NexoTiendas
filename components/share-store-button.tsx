'use client'
// ── Compartir tienda (v3) ───────────────────────────────────────
// Web Share API en móviles; en escritorio copia al portapapeles con
// confirmación. El enlace apunta a la ficha con ?ref=compartido.
import { useEffect, useState } from 'react'
import { Check, Share2 } from 'lucide-react'

export function ShareStoreButton({ slug, name, className = '' }: { slug: string; name: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2500)
    return () => window.clearTimeout(t)
  }, [copied])

  const share = async () => {
    const url = `https://nexotiendas.vercel.app/tienda/${slug}?ref=compartido`
    const text = `Mira ${name} en Nexo Tiendas — directorio del comercio local venezolano`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${name} · Nexo Tiendas`, text, url })
        return
      } catch {
        // cancelado por el usuario o no soportado: caer al portapapeles
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // último recurso: prompt visible
      window.prompt('Copia el enlace de esta tienda:', url)
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`Compartir ${name}`}
      title="Compartir esta tienda"
      className={`inline-flex items-center gap-1.5 rounded-xl border border-noche/12 px-3 py-2 text-xs font-bold text-noche/70 transition hover:border-gold hover:text-naranja focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-white/12 dark:text-papel/75 dark:hover:text-gold ${className}`}
    >
      {copied ? <Check size={14} aria-hidden className="text-emerald-600 dark:text-emerald-400" /> : <Share2 size={14} aria-hidden />}
      {copied ? '¡Enlace copiado!' : 'Compartir'}
    </button>
  )
}
