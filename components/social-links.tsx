// ── Línea compacta de redes y canales del negocio ───────────────
// URLs validadas (http/https) en cliente y servidor; javascript:/data: jamás.
// Íconos de marca como SVG inline simplificados (lucide no trae brand icons).
// v3: toda salida pasa por el Interstitial de Seguridad.
'use client'
import { Globe, MessageCircle } from 'lucide-react'
import type { Store } from '@/types'
import { sanitizeUrl } from '@/lib/validation'
import { SecureExternalLink } from '@/components/secure-external-link'

const iconProps = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
const filled = { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true }

const InstagramIcon = () => (
  <svg {...iconProps}><rect x="2.5" y="2.5" width="19" height="19" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
)
const FacebookIcon = () => (
  <svg {...filled}><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.25-1.5 1.6-1.5H16V5C15.6 4.9 14.4 4.8 13 4.8 10.4 4.8 8.6 6.4 8.6 9.3V11H6v3h2.6v7h4.9z" /></svg>
)
const TikTokIcon = () => (
  <svg {...filled}><path d="M14.5 3a5.6 5.6 0 0 0 4.2 5.3v3.3a8.9 8.9 0 0 1-4.2-1.1v6.6a5.9 5.9 0 1 1-5.9-5.9c.3 0 .7.1 1 .2v3.4a2.6 2.6 0 1 0 2.4 2.6V3h2.5z" /></svg>
)

const btn =
  'flex h-9 w-9 items-center justify-center rounded-xl border border-noche/12 text-noche/70 transition hover:border-gold hover:text-naranja focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-white/12 dark:text-papel/70 dark:hover:text-gold'

export function SocialLinks({ store }: { store: Pick<Store, 'whatsapp' | 'instagram' | 'tiktok' | 'facebook' | 'url'> }) {
  const items: { key: string; label: string; href: string; node: React.ReactNode }[] = []
  const wa = store.whatsapp?.replace(/\D/g, '')
  if (wa) items.push({ key: 'wa', label: 'WhatsApp', href: `https://wa.me/${wa}`, node: <MessageCircle size={16} aria-hidden /> })
  const ig = sanitizeUrl(store.instagram ?? '')
  if (ig) items.push({ key: 'ig', label: 'Instagram', href: ig, node: <InstagramIcon /> })
  const tt = sanitizeUrl(store.tiktok ?? '')
  if (tt) items.push({ key: 'tt', label: 'TikTok', href: tt, node: <TikTokIcon /> })
  const fb = sanitizeUrl(store.facebook ?? '')
  if (fb) items.push({ key: 'fb', label: 'Facebook', href: fb, node: <FacebookIcon /> })
  const web = sanitizeUrl(store.url ?? '')
  if (web && !web.includes('example.com')) items.push({ key: 'web', label: 'Sitio web', href: web, node: <Globe size={16} aria-hidden /> })

  if (items.length === 0) return null
  return (
    <div className="flex items-center gap-2" aria-label="Redes y canales del negocio">
      {items.map((i) => (
        <SecureExternalLink key={i.key} href={i.href} ariaLabel={`${i.label} (se abrirá un aviso de seguridad)`} title={i.label} className={btn}>
          {i.node}
        </SecureExternalLink>
      ))}
    </div>
  )
}
