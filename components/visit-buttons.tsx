'use client'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { useFavorites } from '@/components/favorites-context'

/** CTAs de la ficha: registrar la visita en historial y abrir la tienda real. */
export function VisitButtons({ slug, url, whatsapp, name }: { slug: string; url: string; whatsapp: string; name: string }) {
  const { recordVisit } = useFavorites()
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        onClick={() => {
          recordVisit(slug)
          window.open(url, '_blank', 'noopener,noreferrer')
        }}
        className="btn-gold flex-1"
      >
        <ExternalLink size={18} aria-hidden /> Visitar sitio web
      </button>
      <a
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola ${name}, te escribo desde Nexo Tiendas.`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-ghost flex-1 border-emerald-600/30 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
      >
        <MessageCircle size={18} aria-hidden /> WhatsApp directo
      </a>
    </div>
  )
}
