'use client'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Download, User, Shield, Menu, X } from 'lucide-react'
import { NotificationsBell } from '@/components/notifications-bell'
import { ThemeToggle } from './theme-toggle'

const NAV_LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/ofertas', label: 'Ofertas y Premios' },
  { href: '/trabajos', label: 'Trabajos' },
  { href: '/publicar', label: 'Publicar mi tienda' },
  { href: '/widget', label: 'Widget de la red' },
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

  const triggerInstall = () => window.dispatchEvent(new Event('nexo:install'))

  return (
    <header className="sticky top-0 z-40 border-b border-noche/10 bg-papel/85 backdrop-blur-xl dark:border-white/10 dark:bg-noche/85">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-gold focus:px-4 focus:py-2 focus:font-bold focus:text-noche">
        Saltar al contenido
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:h-[4.5rem] sm:px-6">
        {/* Marca */}
        <Link href="/" aria-label="Nexo Tiendas — inicio" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <Image
            src="/brand/isotipo.png"
            alt="Isotipo de Nexo Tiendas: cubo modular con fachada de tienda"
            width={44}
            height={44}
            priority
            className="h-10 w-10 rounded-xl sm:h-11 sm:w-11"
          />
          <span className="font-display leading-none">
            <span className="block bg-gradient-to-r from-violet-400 via-fuchsia-400 to-gold bg-clip-text text-lg font-extrabold tracking-tight text-transparent sm:text-xl">NEXO</span>
            <span className="block text-[11px] font-bold tracking-[0.32em] text-naranja dark:text-gold sm:text-xs">TIENDAS</span>
          </span>
        </Link>

        {/* Navegación escritorio */}
        <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-lg px-4 py-2 font-display text-sm font-semibold transition ${
                  active
                    ? 'bg-noche text-gold dark:bg-gold dark:text-noche'
                    : 'text-noche/80 hover:bg-noche/5 hover:text-noche dark:text-papel/85 dark:hover:bg-white/5 dark:hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        {/* Acciones */}
        <div className="flex items-center gap-1.5 sm:gap-2">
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
            href="/cuenta"
            aria-label="Mi cuenta"
            title="Mi cuenta"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-noche/15 text-noche transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel dark:hover:text-gold"
          >
            <User size={20} aria-hidden />
          </Link>
          <Link
            href="/admin"
            aria-label="Panel de administración"
            title="Panel de administración"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-noche/45 transition hover:text-naranja dark:text-papel/40 dark:hover:text-gold"
          >
            <Shield size={18} aria-hidden />
          </Link>
          {/* Menú móvil */}
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-noche/15 text-noche dark:border-white/15 dark:text-papel lg:hidden"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>

      {/* Menú móvil desplegable */}
      {open && (
        <div className="border-t border-noche/10 bg-papel px-4 py-3 dark:border-white/10 dark:bg-noche lg:hidden">
          <nav aria-label="Menú móvil" className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-4 py-3 font-display font-semibold text-noche transition hover:bg-noche/5 dark:text-papel dark:hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}
            {!standalone && (
              <button type="button" onClick={triggerInstall} className="btn-gold mt-2">
                <Download size={18} aria-hidden /> Instalar app
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
