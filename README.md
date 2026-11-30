<p align="center">
  <img src="public/brand/logo-horizontal.png" alt="Nexo Tiendas — cubo modular con fachada de tienda" width="560" />
</p>

# Nexo Tiendas

**La super-app / directorio central PWA del comercio local venezolano.**
Tiendas, servicios, oficios y emprendimientos de todo el país en un solo lugar ligero e instalable:
**sin que el comprador tenga que descargar 20 aplicaciones**.

- Para **compradores**: busca por tienda, producto, oficio, ciudad o zona → `/?q=…#explorar`
- Para **negocios**: publica tu vitrina, aparece en portada y en tu categoría → `/publicar`
- Para **el efecto red**: cada web de la red lleva el badge de Nexo Tiendas → `/widget`
- Para **el equipo**: panel protegido de tiendas, planes y prioridad → `/admin`

## Vistas oficiales

El proyecto usa un protocolo fijo de **6 vistas** (Vista TV, Vista Laptop, Vista PC, Vista Tablet, Vista Navegador Celular y Vista App Instalada) con detección automática en cliente. Ver **[docs/protocolo-6-vistas.md](docs/protocolo-6-vistas.md)** — regla de oro: trabajar una vista implica modificar exclusivamente esa vista.

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 14 (App Router) + React 18 + TypeScript estricto |
| Estilos | Tailwind CSS 3 (tema día/noche con clase `dark` en `<html>`) |
| PWA | `manifest.webmanifest` + Service Worker propio (`public/sw.js`) + `beforeinstallprompt` |
| Fuentes | Montserrat (títulos) + Open Sans (texto) — **auto-alojadas** vía `@fontsource` (sin Google Fonts CDN) |
| Auth usuarios | Supabase Auth (opcional, se activa con env) — favoritos locales siempre funcionan |
| Persistencia admin | Supabase Postgres vía Service Role (solo servidor) con fallback en memoria |
| Iconos | lucide-react |
| Imágenes | Assets de marca propios en `public/brand/` (ver `docs/guia-visual-marca.png`) |

## Inicio rápido

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de producción
npm run start      # sirve el build en :3000
npm run typecheck  # TypeScript sin emitir
npm run icons      # regenera íconos PWA y og-image desde public/brand/
```

Requisitos: Node.js ≥ 18.18 (probado en Node 22).

## Variables de entorno

Copia `.env.example` a `.env.local`. **Sin variables, la app funciona en modo invitado completo** (búsqueda, favoritos, historial, publicación con leads por log). Lo que se activa al configurar:

| Variable | Activa |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Registro/inicio de sesión real en `/cuenta` + sync de favoritos |
| `SUPABASE_SERVICE_ROLE_KEY` (+ `SUPABASE_URL`) | `/admin` con persistencia real + guardado de leads en tabla `leads` |
| `ADMIN_USERNAME` + `ADMIN_PASSWORD` + `ADMIN_SESSION_SECRET` | Panel `/admin` (si falta, responde 503 y nadie entra) |
| `NEXT_PUBLIC_CONTACT_WHATSAPP` / `NEXT_PUBLIC_CONTACT_EMAIL` / `NEXT_PUBLIC_SITE_URL` | Datos de contacto y SEO/OG |

> ⚠️ La **Service Role Key** es secreta: jamás como `NEXT_PUBLIC_*`, jamás en Git (`.gitignore` ya excluye `.env*`).

## Puesta en producción (resumen)

1. **GitHub**: este código vive en `RubenRjca/NexoTiendas`. Flujo: PR de rama → `main`.
2. **Supabase (proyecto NUEVO y dedicado, no reutilices otros)**: crea proyecto → SQL Editor → ejecuta `supabase/schema.sql` completo (tablas `stores`, `leads`, `favorites`, RLS y 14 tiendas semilla).
3. **Vercel (proyecto NUEVO, no toques `nexoviastore` ni `nexoviapps`)**: `Add New… → Project` → importa `RubenRjca/NexoTiendas` → framework **Next.js** (auto) → agrega las variables de `.env.example` → Deploy. Listo.
4. (Opcional) Conecta tu dominio y actualiza `NEXT_PUBLIC_SITE_URL`.

## Estructura

```
app/                    rutas (App Router): /, /tienda/[slug], /publicar, /cuenta,
                        /favoritos, /historial, /widget, /admin, /privacidad, /offline
app/api/                /api/lead, /api/admin/session, /api/admin/stores(+[id])
components/             Header, Footer, BottomNav, InstallPrompt, StoreCard, …
features/stores/        seed-data.ts (14 tiendas realistas) + search.ts (ranking: plan → prioridad → rating)
features/publicar/      formulario con validación en tiempo real
features/account/       sincronización opcional de favoritos con Supabase
lib/                    constants (planes, categorías, 24 estados/ciudades), validation,
                        rate-limit, admin-auth (HMAC), store-repository (Supabase|memoria), supabase
types/                  modelos compartidos (Store, Plan, CategoryId…)
public/                 manifest, sw.js, íconos PWA, marca, robots.txt, sitemap.xml, og-image.jpg
supabase/schema.sql     esquema + RLS + seeds (proyecto dedicado)
docs/                   guía visual de marca adjunta
```

## Seguridad (resumen)

- **Cabeceras** en `next.config.mjs`: CSP (self + Supabase), `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, `poweredByHeader: false`.
- **Entradas**: saneamiento y validación de **tipo, longitud, formato y caracteres** en cliente y en cada ruta API (`lib/validation.ts`); teléfonos VE validados; URLs solo `http/https` (nunca `javascript:`).
- **XSS**: React escapa por defecto; el único `dangerouslySetInnerHTML` son el script anti-parpadeo de tema y JSON-LD generados por nosotros (datos estáticos). Sin `eval`, sin HTML crudo de usuarios.
- **Rate limiting** en memoria: leads (5/min IP), login admin (5/5min IP), escrituras admin (30–60/min).
- **Admin**: cookie `httpOnly` firmada HMAC-SHA256, `sameSite=lax`, `secure` en producción, TTL 8h; comparación de credenciales en **tiempo constante**; sin credenciales en el cliente; `/admin` fuera del índice (robots + `noindex`).
- **Secretos**: solo `.env*` (excluido de Git); `.env.example` documentado y sin valores reales.
- **Datos**: favoritos/historial solo en el dispositivo; contraseñas gestionadas por Supabase Auth (TLS + hash irreversible); RLS activo en Supabase (lectura pública solo de tiendas activas; `leads` y `favorites` sin acceso anónimo).
- **Sin inyección**: queries por SDK parametrizado (Supabase), cero SQL concatenado.

## Funcionalidades

- Buscador instantáneo por tienda, producto, oficio, ciudad/zona con ranking **VIP → Destacado → Básico**
- Filtros: Estado → Ciudad (24 estados venezolanos) + Zona + 8 categorías con mosaicos de íconos
- Carrusel "Recomendados por la red" (badges VIP/Destacado), fichas con CTA "Entrar a la Tienda" + WhatsApp
- Favoritos e historial **sin registro** (localStorage) y sincronización en la nube con cuenta
- PWA instalable (Android/Chrome, iOS con instrucciones manuales), offline (`/offline`), push-less
- Modo día/noche: automático (sistema + franja 19:00–06:00) con override manual persistente
- Panel `/admin`: alta/edición/desactivación (soft delete), planes, prioridad de portada, estadísticas
- Widget embebible para tiendas de la red (`/widget`), formulario "Publicar mi tienda" con planes Básico/Destacado/VIP y CTA directo a WhatsApp
- SEO: metadata completa, Open Graph, Twitter Cards, `sitemap.xml`, `robots.txt`, JSON-LD (`WebSite` + `LocalBusiness`)

## Datos de ejemplo

14 tiendas y servicios precargados (Viste Bien, Panadería La Espiga Dorada, Rapidito Encomiendas, SME locales…) en distintas ciudades y planes. Las URLs usan `example.com` (dominio reservado de documentación): cámbialas desde `/admin` o en Supabase por las URLs reales. Los teléfonos son ficticios (rango 555-01xx).

---

*Nexo Tiendas — la red del comercio local venezolano.*
