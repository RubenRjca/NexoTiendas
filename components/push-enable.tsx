'use client'
// ── Activar notificaciones Push (PWA) ─────────────────────────────
// Pide permiso, suscribe con la clave VAPID pública y guarda la suscripción
// en el servidor (por usuario). Si VAPID no está configurada, se oculta.
import { useEffect, useState } from 'react'
import { BellRing, CheckCircle2, Loader2, Info } from 'lucide-react'
import { getSupabaseBrowser, isSupabaseConfigured } from '@/lib/supabase'

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i)
  return out
}

export function PushEnable() {
  const [supported, setSupported] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    setSupported('serviceWorker' in navigator && 'PushManager' in window && Boolean(VAPID_PUBLIC) && isSupabaseConfigured)
  }, [])

  if (!supported) {
    return (
      <p className="flex items-start gap-2 rounded-xl border border-noche/10 bg-noche/5 px-4 py-3 text-[11px] leading-relaxed text-noche/65 dark:border-white/10 dark:bg-white/5 dark:text-papel/65">
        <Info size={14} className="mt-0.5 shrink-0" aria-hidden /> Las alertas push se activan automáticamente cuando el equipo de Nexo configure las claves VAPID en el servidor. Las notificaciones dentro de la app (campanita) siempre están disponibles con tu cuenta.
      </p>
    )
  }

  const subscribe = async () => {
    setBusy(true); setMessage(null)
    try {
      const sb = getSupabaseBrowser()
      const { data } = (await sb?.auth.getSession()) ?? { data: { session: null } }
      const token = data?.session?.access_token
      if (!token) throw new Error('Inicia sesión para activar las alertas.')

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') throw new Error('Permiso de notificaciones denegado.')

      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC as string) as BufferSource,
      })
      const json = subscription.toJSON()
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ endpoint: subscription.endpoint, p256dh: json.keys?.p256dh, auth: json.keys?.auth }),
      })
      if (!res.ok) throw new Error('No se pudo guardar la suscripción en el servidor.')
      setSubscribed(true)
      setMessage('¡Alertas activadas! Te avisaremos cuando tus negocios seguidos publiquen.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No se pudieron activar las alertas.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" onClick={subscribe} disabled={busy || subscribed} className="btn-ghost">
        {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : subscribed ? <CheckCircle2 size={17} className="text-emerald-500" aria-hidden /> : <BellRing size={17} aria-hidden />}
        {subscribed ? 'Alertas push activadas' : 'Activar alertas push'}
      </button>
      {message && <p role="status" className="text-[11px] font-semibold text-noche/65 dark:text-papel/65">{message}</p>}
    </div>
  )
}
