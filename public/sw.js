/* ═════════════════════════════════════════════════════════════
   Nexo Tiendas — Service Worker (PWA offline-first controlado)
   ─────────────────────────────────────────────────────────────
   Estrategia:
   - Navegación (HTML): network-first con respaldo a /offline.
   - Estáticos propios (/_next/static, /icons, /brand): cache-first
     inmutable (Next versiona /_next/static por contenido).
   - Todo lo demás (API, imágenes externas): pasa directo a la red.
   Solo cachea GET de nuestro origen. Nunca cachea credenciales.
   ═════════════════════════════════════════════════════════════ */
const CACHE = 'nexo-tiendas-v2'
const PRECACHE = ['/', '/offline', '/manifest.webmanifest', '/icons/icon-192.png', '/brand/isotipo.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Estáticos versionados / assets: cache-first
  if (url.pathname.startsWith('/_next/static') || url.pathname.startsWith('/icons') || url.pathname.startsWith('/brand') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, clone))
          }
          return response
        })
      }),
    )
    return
  }

  // Navegación: network-first → respaldo offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone()
            caches.open(CACHE).then((cache) => cache.put(request, clone))
          }
          return response
        })
        .catch(() =>
          caches.match(request).then((cached) => cached ?? caches.match('/offline')),
        ),
    )
    return
  }
})

/* ── Web Push (opcional; requiere claves VAPID en el servidor) ── */
self.addEventListener('push', (event) => {
  let data = { title: 'Nexo Tiendas', body: 'Tienes un aviso de tu negocio seguido.', url: '/ofertas' }
  try {
    if (event.data) data = { ...data, ...event.data.json() }
  } catch (_) { /* carga útil no-JSON: se muestra el aviso genérico */ }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'nexo-aviso',
      data: { url: data.url || '/ofertas' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification?.data?.url || '/ofertas'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsArr) => {
      for (const client of clientsArr) {
        const clientUrl = new URL(client.url)
        if (clientUrl.pathname === url && 'focus' in client) return client.focus()
      }
      if (self.clients.openWindow) return self.clients.openWindow(url)
      return undefined
    }),
  )
})
