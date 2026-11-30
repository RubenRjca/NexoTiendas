// ── Envío de Web Push (opcional) ───────────────────────────────
// Solo se activa si NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY están
// configuradas en el entorno del servidor. Sin claves: no hace nada (silencioso).
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const vapidPrivate = process.env.VAPID_PRIVATE_KEY
const vapidSubject = process.env.VAPID_SUBJECT ?? 'mailto:hola@nexotiendas.com.ve'

export const isWebPushConfigured = Boolean(vapidPublic && vapidPrivate)

function serviceClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

/** Notifica a los seguidores de una tienda. Combina DB in-app + Web Push. Nunca lanza. */
export async function notifyStoreFollowers(input: {
  storeSlug: string
  storeName: string
  kind: 'promo' | 'prize'
  title: string
  body: string
  link: string
}): Promise<{ notified: number; pushed: number }> {
  const sb = serviceClient()
  if (!sb) return { notified: 0, pushed: 0 }
  let notified = 0
  let pushed = 0
  try {
    const { data: followers, error: fErr } = await sb
      .from('store_followers')
      .select('user_id')
      .eq('store_slug', input.storeSlug)
    if (fErr || !followers?.length) return { notified: 0, pushed: 0 }
    const userIds = [...new Set(followers.map((f) => String(f.user_id)))]

    // Notificación in-app (la lee la campanita)
    const { error: nErr } = await sb.from('user_notifications').insert(
      userIds.map((user_id) => ({
        user_id,
        kind: 'announcement',
        title: input.title.slice(0, 140),
        body: input.body.slice(0, 300),
        link: input.link.slice(0, 300),
      })),
    )
    if (!nErr) notified = userIds.length

    // Web Push opcional
    if (isWebPushConfigured) {
      const { data: subs } = await sb
        .from('push_subscriptions')
        .select('id, endpoint, p256dh, auth')
        .in('user_id', userIds)
      if (subs?.length) {
        const webpush = (await import('web-push')).default
        webpush.setVapidDetails(vapidSubject, vapidPublic as string, vapidPrivate as string)
        const payload = JSON.stringify({ title: input.title, body: input.body, url: input.link })
        const stale: string[] = []
        await Promise.allSettled(
          subs.map(async (s) => {
            try {
              await webpush.sendNotification(
                { endpoint: String(s.endpoint), keys: { p256dh: String(s.p256dh), auth: String(s.auth) } },
                payload,
              )
              pushed += 1
            } catch (err: unknown) {
              const status = (err as { statusCode?: number })?.statusCode
              if (status === 404 || status === 410) stale.push(String(s.id))
            }
          }),
        )
        if (stale.length) await sb.from('push_subscriptions').delete().in('id', stale)
      }
    }
  } catch (err) {
    console.error('No se pudieron notificar los seguidores:', err)
  }
  return { notified, pushed }
}
