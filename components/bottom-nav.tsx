'use client'
// ── Barra inferior fija en móvil (sensación de app nativa) ───────
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Search, Heart, User } from 'lucide-react'

export function BottomNav() {
  const pathname = usePathname()

  const goBuscar = () => {
    if (pathname !== '/') {
      window.location.href = '/#explorar'
      return
    }
    document.getElementById('explorar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => document.getElementById('buscador-principal')?.focus({ preventScroll: true }), 350)
  }

  const item = (active: boolean) =>
    `flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
      active ? 'text-naranja dark:text-gold' : 'text-noche/60 dark:text-papel/60'
    }`

  return (
    <nav
      aria-label="Navegación inferior"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-noche/10 bg-papel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-noche/95 lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        <Link href="/" aria-current={pathname === '/' ? 'page' : undefined} className={item(pathname === '/')}>
          <Home size={22} aria-hidden /> Inicio
        </Link>
        <button type="button" onClick={goBuscar} className={item(false)} aria-label="Ir al buscador">
          <Search size={22} aria-hidden /> Buscar
        </button>
        <Link href="/favoritos" aria-current={pathname === '/favoritos' ? 'page' : undefined} className={item(pathname === '/favoritos')}>
          <Heart size={22} aria-hidden /> Favoritos
        </Link>
        <Link href="/cuenta" aria-current={pathname === '/cuenta' ? 'page' : undefined} className={item(pathname === '/cuenta')}>
          <User size={22} aria-hidden /> Cuenta
        </Link>
      </div>
    </nav>
  )
}
