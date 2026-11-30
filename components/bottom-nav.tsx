'use client'
// ── Barra inferior fija en móvil (sensación de app nativa) ───────
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Tag, Heart, Briefcase, User } from 'lucide-react'

export function BottomNav() {
  const pathname = usePathname()

  const item = (active: boolean) =>
    `flex h-full flex-col items-center justify-center gap-0.5 text-[9px] font-semibold transition ${
      active ? 'text-naranja dark:text-gold' : 'text-noche/60 dark:text-papel/60'
    }`

  return (
    <nav
      aria-label="Navegación inferior"
      className="app-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-noche/10 bg-papel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-noche/95 lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5">
        <Link href="/" aria-current={pathname === '/' ? 'page' : undefined} aria-label="Inicio" className={item(pathname === '/')}>
          <Home size={20} aria-hidden /> Inicio
        </Link>
        <Link href="/ofertas" aria-current={pathname === '/ofertas' ? 'page' : undefined} aria-label="Ofertas y premios" className={item(pathname === '/ofertas')}>
          <Tag size={20} aria-hidden /> Ofertas
        </Link>
        <Link href="/favoritos" aria-current={pathname === '/favoritos' ? 'page' : undefined} aria-label="Favoritos" className={item(pathname === '/favoritos')}>
          <Heart size={20} aria-hidden /> Favoritos
        </Link>
        <Link href="/trabajos" aria-current={pathname === '/trabajos' ? 'page' : undefined} aria-label="Trabajos y vacantes" className={item(pathname === '/trabajos')}>
          <Briefcase size={20} aria-hidden /> Trabajos
        </Link>
        <Link href="/cuenta" aria-current={pathname === '/cuenta' ? 'page' : undefined} aria-label="Mi cuenta" className={item(pathname === '/cuenta')}>
          <User size={20} aria-hidden /> Cuenta
        </Link>
      </div>
    </nav>
  )
}
