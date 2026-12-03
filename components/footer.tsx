'use client'
import Image from 'next/image'
import Link from 'next/link'
import { Download, MessageCircle, Mail } from 'lucide-react'
import { CONTACT_EMAIL, whatsappLink } from '@/lib/constants'
import { ShareAppButton } from '@/components/share-app-button'
import { ReportarFallaButton } from '@/components/ReportarFalla'
import { useStandalone } from '@/components/use-standalone'

export function Footer() {
  const standalone = useStandalone()
  const triggerInstall = () => window.dispatchEvent(new Event('nexo:install'))

  return (
    <footer className="relative z-10 border-t border-white/10 bg-noche pb-24 text-papel lg:pb-0">
      {/* Franja de difusión: navegador web → descarga · app instalada → compartir */}
      {!standalone ? (
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <Image src="/brand/isotipo.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
            <p className="font-display text-sm font-bold text-white sm:text-base">
              Descarga Nexo Tiendas y descubre<br className="hidden sm:block" /> todas las tiendas de la red.
            </p>
          </div>
          <button type="button" onClick={triggerInstall} className="btn-gold shrink-0">
            <Download size={18} aria-hidden /> Instalar gratis
          </button>
        </div>
      </div>
      ) : (
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <Image src="/brand/isotipo.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
            <p className="font-display text-sm font-bold text-white sm:text-base">
              Comparte nuestra app<br className="hidden sm:block" /> y lleva la red a tu gente.
            </p>
          </div>
          <ShareAppButton className="shrink-0" label="Compartir Nexo Tiendas" />
        </div>
      </div>
      )}

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Link href="/" aria-label="Nexo Tiendas — inicio" className="inline-flex items-center">
            <Image src="/brand/logo-lockup.png" alt="Nexo Tiendas — logotipo oficial" width={1202} height={646} sizes="220px" className="brand-lockup h-14 w-auto sm:h-16" />
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-papel/80">
            La super-app del comercio local hispanohablante: tiendas, servicios, oficios y emprendimientos de toda la región en un solo lugar ligero.
          </p>
        </div>
        <nav aria-label="Red Nexo Tiendas">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-gold">La red</p>
          <ul className="mt-3 space-y-2 text-sm text-papel/80">
            <li><Link href="/" className="transition hover:text-gold">Explorar tiendas</Link></li>
            <li><Link href="/ofertas" className="transition hover:text-gold">Ofertas y Premios</Link></li>
            <li><Link href="/trabajos" className="transition hover:text-gold">Trabajos y Vacantes</Link></li>
            <li><Link href="/publicar" className="transition hover:text-gold">Publicar mi tienda</Link></li>
            <li><Link href="/publicar#mini-planes" className="transition hover:text-gold">Planes Mini Tienditas</Link></li>
            <li><Link href="/mini" className="transition hover:text-gold">Mini Tienditas Nexovia</Link></li>
            <li><Link href="/checkout" className="transition hover:text-gold">Activar plan · USD / cripto</Link></li>
            <li><Link href="/widget" className="transition hover:text-gold">Widget Red Nexo para tu web</Link></li>
            <li><Link href="/favoritos" className="transition hover:text-gold">Mis favoritos</Link></li>
            <li><Link href="/historial" className="transition hover:text-gold">Mi historial</Link></li>
          </ul>
        </nav>
        <nav aria-label="Soporte">
          <p className="font-display text-xs font-bold uppercase tracking-widest text-gold">Soporte</p>
          <ul className="mt-3 space-y-2 text-sm text-papel/80">
            <li>
              <a href={whatsappLink('Hola Nexo Tiendas, tengo una consulta.')} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition hover:text-gold">
                <MessageCircle size={15} aria-hidden /> WhatsApp directo
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-2 transition hover:text-gold">
                <Mail size={15} aria-hidden /> {CONTACT_EMAIL}
              </a>
            </li>
            <li><Link href="/publicar#faq" className="transition hover:text-gold">Preguntas frecuentes</Link></li>
            <li><Link href="/privacidad" className="transition hover:text-gold">Privacidad y datos</Link></li>
            <li><Link href="/terminos" className="transition hover:text-gold">Términos y Condiciones</Link></li>
            <li><Link href="/seguridad" className="transition hover:text-gold">Política de Seguridad</Link></li>
            <li><Link href="/difusion" className="transition hover:text-gold">Kit de Difusión</Link></li>
            <li><ReportarFallaButton variant="link" role="visitante" /></li>
          </ul>
        </nav>
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-widest text-gold">La red cruzada</p>
          <p className="mt-3 text-sm leading-relaxed text-papel/80">
            Cada tienda de la red luce el <Link href="/widget" className="font-semibold text-white underline decoration-gold/60 underline-offset-2 hover:text-gold">widget de Nexo Tiendas</Link>: quien compra en una tienda descubre todas las demás.
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] text-papel/60 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Nexo Tiendas · Hecho en Venezuela para Hispanoamérica</p>
          <p>Nexo Tiendas no almacena contraseñas ni datos bancarios de sus usuarios.</p>
        </div>
      </div>
    </footer>
  )
}
