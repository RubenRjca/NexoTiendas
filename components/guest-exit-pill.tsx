'use client'
// ── Píldora "Salir de modo invitado" (solo Vista App Instalada, solo invitado) ──
import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { useDeviceExperience } from '@/components/use-device-experience'
import { isGuestMode, exitGuestMode, GUEST_EVENT } from '@/lib/guest-mode'

export function GuestExitPill() {
  const experience = useDeviceExperience()
  const pathname = usePathname()
  const router = useRouter()
  const [guest, setGuest] = useState(false)

  useEffect(() => {
    const sync = () => setGuest(isGuestMode())
    sync()
    window.addEventListener(GUEST_EVENT, sync)
    // Si alguien entró desde otra pestaña/flujo, re-sincroniza al enfocar
    window.addEventListener('focus', sync)
    return () => {
      window.removeEventListener(GUEST_EVENT, sync)
      window.removeEventListener('focus', sync)
    }
  }, [])

  if (experience !== 'app_installed' || !guest) return null

  return (
    <button
      type="button"
      onClick={() => {
        exitGuestMode() // borra sessionStorage (+ restos heredados) y avisa a la UI
        if (pathname !== '/') router.push('/') // de vuelta a la pantalla de acceso de la app
      }}
      aria-label="Salir de modo invitado y volver a la pantalla de acceso"
      title="Salir de modo invitado"
      className="fixed bottom-[4.75rem] right-3 z-50 flex items-center gap-1.5 rounded-full border border-gold/40 bg-noche/90 px-3.5 py-2 font-display text-[11px] font-extrabold text-gold shadow-lg backdrop-blur-xl transition hover:bg-noche focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:bg-noche/90"
    >
      <LogOut size={13} aria-hidden /> Salir de modo invitado
    </button>
  )
}
