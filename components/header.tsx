'use client'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  Download, Shield, Menu, X, Home, Tag, Briefcase, Ticket, Heart, BellRing, Megaphone,
  Store, LayoutGrid, ShieldCheck, Settings,
} from 'lucide-react'
import { NotificationsBell } from '@/components/notifications-bell'
import { ThemeToggle } from './theme-toggle'

// Consolidación v6.5: TODAS las opciones viven en el menú ☰ (ya no hay barra lateral)
const MENU_GROUPS: { title: string; items: { href: string; label: string; Icon: typeof Home }[] }[] = [
  {
    title: 'Explorar',
    items: [
      { href: '/', label: 'Inicio / Explorar', Icon: Home },
      { href: '/ofertas', label: 'Ofertas y Premios', Icon: Tag },
      { href: '/trabajos', label: 'Trabajos', Icon: Briefcase },
      { href: '/?cupones=1#explorar', label: 'Cupones', Icon: Ticket },
    ],
  },
  {
    title: 'Mi cuenta',
    items: [
      { href: '/favoritos', label: 'Favoritos y Seguidos', Icon: Heart },
      { href: '/cuenta', label: 'Configuración / Cuenta', Icon: Settings },
      { href: '/cuenta', label: 'Alertas', Icon: BellRing },
      { href: '/difusion', label: 'Difusión', Icon: Megaphone },
    ],
  },
  {
    title: 'Negocios',
    items: [
      { href: '/publicar', label: 'Publicar mi tienda', Icon: Store },
      { href: '/widget', label: 'Widget de la red', Icon: LayoutGrid },
      { href: '/admin', label: 'Panel de administración', Icon: Shield },
    ],
  },
  {
    title: 'Legal',
    items: [
      { href: '/seguridad', label: 'Seguridad y Términos', Icon: ShieldCheck },
    ],
  },
]

export function Header() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [standalone, setStandalone] = useState(true)

  useEffect(() => {
    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        // @ts-expect-error propiedad propietaria de iOS
        window.navigator.standalone === true,
    )
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  // Escape y clic fuera cierran el menú de las tres rayitas
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onPointer = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null
      if (t && !t.closest('[data-mobile-menu-root]')) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onPointer)
    }
  }, [open])

  const triggerInstall = () => { setOpen(false); window.dispatchEvent(new Event('nexo:install')) }

  return (
    <header className="site-header sticky top-0 z-40 border-b border-noche/10 bg-papel/85 backdrop-blur-xl dark:border-white/10 dark:bg-noche/85">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:font-bold focus:text-noche">
        Saltar al contenido
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-3 min-[400px]:gap-2 min-[400px]:px-4 sm:h-[4.5rem] sm:px-6">
        {/* Marca */}
        <Link href="/" aria-label="Nexo Tiendas — inicio" className="flex min-w-0 shrink items-center gap-2 py-1 sm:gap-3">
          <Image
            src="/brand/isotipo.png"
            alt="Isotipo de Nexo Tiendas: cubo modular con fachada de tienda"
            width={44}
            height={44}
            priority
            className="h-9 w-9 shrink-0 rounded-xl sm:h-11 sm:w-11"
          />
          <span className="hidden min-w-0 font-display leading-none min-[380px]:block">
            <span className="block truncate bg-gradient-to-r from-violet-400 via-fuchsia-400 to-gold bg-clip-text text-base font-extrabold tracking-tight text-transparent min-[400px]:text-lg sm:text-xl">NEXO</span>
            <span className="block text-[9px] font-bold tracking-[0.3em] text-naranja dark:text-gold min-[400px]:text-[11px] sm:text-xs">TIENDAS</span>
          </span>
        </Link>

        {/* Acciones */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {!standalone && (
            <button
              type="button"
              onClick={triggerInstall}
              className="hidden h-11 items-center gap-2 rounded-xl bg-naranja px-3 font-display text-xs font-bold text-white transition hover:brightness-110 active:scale-[0.98] md:inline-flex"
            >
              <Download size={16} aria-hidden /> Instalar app
            </button>
          )}
          <NotificationsBell />
          <Link
            href="/admin"
            aria-label="Panel de administración"
            title="Panel de administración"
            className="hidden h-11 w-11 items-center justify-center rounded-xl text-noche/45 transition hover:text-naranja dark:text-papel/40 dark:hover:text-gold min-[420px]:flex"
          >
            <Shield size={18} aria-hidden />
          </Link>
          {/* Menú móvil */}
          <button
            type="button"
            data-mobile-menu-root
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold min-[420px]:h-11 min-[420px]:w-11"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls="nexo-menu-movil"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Menú ☰ consolidado: todas las opciones (antes estaban en la barra lateral) */}
      {open && (
        <div
          id="nexo-menu-movil"
          data-mobile-menu-root
          className="menu-drop z-40 border-t border-noche/10 bg-papel px-4 py-3 shadow-lg dark:border-white/10 dark:bg-noche sm:absolute sm:right-4 sm:top-full sm:w-[27rem] sm:rounded-2xl sm:border sm:border-noche/10 sm:shadow-2xl sm:dark:border-white/10"
        >
          <nav aria-label="Menú de Nexo Tiendas" className="grid max-h-[80vh] gap-3 overflow-y-auto sm:grid-cols-2">
            {MENU_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="px-2 pb-1 font-display text-[9px] font-extrabold uppercase tracking-[0.22em] text-noche/45 dark:text-papel/45">{group.title}</p>
                <ul className="flex flex-col">
                  {group.items.map(({ href, label, Icon }) => {
                    const active = pathname === href
                    return (
                      <li key={label}>
                        <Link
                          href={href}
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 font-display text-[13px] font-semibold transition ${
                            active
                              ? 'bg-noche text-gold dark:bg-gold dark:text-noche'
                              : 'text-noche/85 hover:bg-noche/5 hover:text-noche dark:text-papel/85 dark:hover:bg-white/5 dark:hover:text-white'
                          }`}
                        >
                          <Icon size={17} aria-hidden className="shrink-0 opacity-80" /> <span className="min-w-0 truncate">{label}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
            <div className="sm:col-span-2">
              {!standalone && (
                <button type="button" onClick={triggerInstall} className="btn-gold w-full">
                  <Download size={18} aria-hidden /> Instalar app
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
