'use client'
// ── Riel retráctil de íconos (v6) ───────────────────────────────
// Visible en la app instalada y en vistas amplias (desktop / TV).
// Expandido: ícono + etiqueta. Colapsado: tira fina de íconos con
// tooltip y foco dorado. El estado se recuerda en localStorage.
// El ancho se expone como --nexo-rail en <html> para que el contenido
// (header, main, footer) haga "padding-left" sin encimamientos.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import {
  Home, Heart, Ticket, Tag, Briefcase, BellRing, Megaphone, ShieldCheck, Settings,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import { useDeviceExperience } from '@/components/use-device-experience'

const ITEMS = [
  { href: '/', label: 'Inicio / Explorar', Icon: Home, match: (p: string) => p === '/' },
  { href: '/favoritos', label: 'Favoritos y Seguidos', Icon: Heart, match: (p: string) => p.startsWith('/favoritos') },
  { href: '/?cupones=1#explorar', label: 'Cupones', Icon: Ticket, match: () => false },
  { href: '/ofertas', label: 'Ofertas y Premios', Icon: Tag, match: (p: string) => p.startsWith('/ofertas') },
  { href: '/trabajos', label: 'Trabajos', Icon: Briefcase, match: (p: string) => p.startsWith('/trabajos') },
  { href: '/cuenta', label: 'Alertas', Icon: BellRing, match: () => false },
  { href: '/difusion', label: 'Difusión', Icon: Megaphone, match: (p: string) => p.startsWith('/difusion') },
  { href: '/seguridad', label: 'Seguridad y Términos', Icon: ShieldCheck, match: (p: string) => p.startsWith('/seguridad') || p.startsWith('/terminos') },
  { href: '/cuenta', label: 'Configuración / Cuenta', Icon: Settings, match: (p: string) => p.startsWith('/cuenta') },
] as const

const STORAGE_KEY = 'nexo:rail-expanded'

export function RetractableNav() {
  const exp = useDeviceExperience()
  const pathname = usePathname()
  const [expanded, setExpanded] = useState(false)
  const [ready, setReady] = useState(false)

  const visible = exp === 'app_installed' || exp === 'web_desktop' || exp === 'web_tv'

  // Estado persistido (default: expandido en la app instalada, colapsado en desktop/TV)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      setExpanded(raw === null ? exp === 'app_installed' : raw === '1')
    } catch {
      setExpanded(exp === 'app_installed')
    }
    setReady(true)
  }, [exp])

  // Exponer el ancho como clase en <html> (ver globals.css → --nexo-rail)
  useEffect(() => {
    const root = document.documentElement
    if (visible && ready && expanded) root.classList.add('rail-open')
    else root.classList.remove('rail-open')
    return () => root.classList.remove('rail-open')
  }, [visible, expanded, ready])

  if (!visible) return null

  return (
    <nav
      aria-label="Navegación de la app"
      className="fixed inset-y-0 left-0 z-40 flex w-14 flex-col border-r border-white/10 bg-noche text-papel transition-[width] duration-300"
      style={{ width: expanded ? 224 : 56 }}
    >
      {/* Marca del riel */}
      <div className="flex h-16 items-center gap-2 border-b border-white/10 px-2.5 sm:h-[4.5rem]">
        <Link href="/" aria-label="Nexo Tiendas — inicio" className="flex shrink-0 items-center gap-2 rounded-xl p-1 transition hover:bg-white/5">
          <Image src="/brand/isotipo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
          {expanded && (
            <span className="min-w-0 font-display text-[11px] font-extrabold leading-tight text-white">
              NEXO<br /><span className="text-gold">TIENDAS</span>
            </span>
          )}
        </Link>
      </div>

      {/* Ítems */}
      <ul className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden p-1.5">
        {ITEMS.map(({ href, label, Icon, match }) => {
          const active = match(pathname)
          return (
            <li key={label} className="group relative">
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                aria-label={label}
                title={expanded ? undefined : label}
                className={`flex h-11 items-center gap-3 rounded-xl px-2 outline-none transition focus-visible:ring-2 focus-visible:ring-gold ${
                  active
                    ? 'bg-gold text-noche'
                    : 'text-papel/75 hover:bg-white/5 hover:text-white'
                } ${expanded ? '' : 'justify-center'}`}
              >
                <Icon size={expanded ? 19 : 20} strokeWidth={2.2} aria-hidden className="shrink-0" />
                {expanded && <span className="truncate text-[12px] font-bold">{label}</span>}
              </Link>
              {/* Tooltip accesible cuando está colapsado */}
              {!expanded && (
                <span
                  role="tooltip"
                  aria-hidden
                  className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-noche-800 px-2.5 py-1.5 text-[11px] font-bold text-papel opacity-0 shadow-glow transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  {label}
                </span>
              )}
            </li>
          )
        })}
      </ul>

      {/* Contraer / expandir */}
      <div className="border-t border-white/10 p-1.5">
        <button
          type="button"
          onClick={() => {
            setExpanded((v) => {
              try { window.localStorage.setItem(STORAGE_KEY, v ? '0' : '1') } catch { /* noop */ }
              return !v
            })
          }}
          aria-expanded={expanded}
          aria-label={expanded ? 'Contraer el menú de íconos' : 'Expandir el menú de íconos'}
          title={expanded ? 'Contraer' : 'Expandir'}
          className={`flex h-11 w-full items-center gap-3 rounded-xl px-2 text-papel/70 outline-none transition hover:bg-white/5 hover:text-gold focus-visible:ring-2 focus-visible:ring-gold ${expanded ? '' : 'justify-center'}`}
        >
          {expanded ? <ChevronLeft size={20} aria-hidden /> : <ChevronRight size={20} aria-hidden />}
          {expanded && <span className="text-[12px] font-bold">Contraer</span>}
        </button>
      </div>
    </nav>
  )
}
