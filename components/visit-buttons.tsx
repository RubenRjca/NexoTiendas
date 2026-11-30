'use client'
import { ExternalLink, MessageCircle } from 'lucide-react'
import { useFavorites } from '@/components/favorites-context'
import { SecureExternalLink } from '@/components/secure-external-link'

/** CTAs de la ficha: registrar la visita en historial y abrir la tienda real.
 *  v3: cualquier salida a web/WhatsApp pasa por el Interstitial de Seguridad. */
export function VisitButtons({ slug, url, whatsapp, name }: { slug: string; url: string; whatsapp: string; name: string }) {
  const { recordVisit } = useFavorites()
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <SecureExternalLink
        href={url}
        className="btn-gold flex-1"
        ariaLabel={`Visitar sitio web de ${name} (se abrirá un aviso de seguridad)`}
        title="Visitar sitio externo"
        onContinue={() => recordVisit(slug)}
      >
        <ExternalLink size={18} aria-hidden /> Visitar sitio web
      </SecureExternalLink>
      <SecureExternalLink
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola ${name}, te escribo desde Nexo Tiendas.`)}`}
        className="btn-ghost flex-1 border-emerald-600/30 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
        ariaLabel={`Escribir por WhatsApp a ${name} (se abrirá un aviso de seguridad)`}
        title="WhatsApp directo"
      >
        <MessageCircle size={18} aria-hidden /> WhatsApp directo
      </SecureExternalLink>
    </div>
  )
}
