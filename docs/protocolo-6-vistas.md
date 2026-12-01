# Protocolo oficial de las 6 Vistas — Nexo Tiendas

Nomenclatura oficial del proyecto para todo trabajo de UI/PWA. Cada vista tiene una
clave interna `data-experience` en `<html>`, fijada antes del primer paint por un
script de arranque (`components/use-device-experience.ts`) — **la detección es 100%
automática en el cliente**; no existen botones ni selectores manuales de modo.

| Vista oficial | Clave `data-experience` | Regla de detección | Notas |
|---|---|---|---|
| **Vista TV** | `web_tv` | ≥1680px o User-Agent Smart TV (Tizen, WebOS, Bravia, Viera, etc.) | Tipografía +17%, tarjetas grandes, padding anti-overscan, foco dorado `#F1C40F` de 4px para control remoto |
| **Vista Laptop** | `web_desktop` (sub-caso 1024–1679px sin puntero fino) | 1024–1679px | Rejilla 3–4 columnas, menú ☰ consolidado |
| **Vista PC** | `web_desktop` | ≥1024px y puntero fino (mouse) | Igual que Laptop; incluida en `web_desktop` |
| **Vista Tablet** | `web_tablet` | 640–1023px | 2–3 columnas, layout intermedio |
| **Vista Navegador Celular** | `web_mobile` | <640px y NO standalone/fullscreen | Web móvil normal: **sin barras fijas tipo app** (sin barra inferior, encabezado no fijo) |
| **Vista App Instalada** | `app_installed` | `display-mode: standalone` / `fullscreen` o `navigator.standalone === true` | PWA: sin barra lateral (v6.5); dashboard personal con sesión o pantalla de acceso prioritaria (usuario/aliado/admin), rejilla 2×N |

## Regla de oro (anti-regresiones)

Cuando una instrucción pida trabajar una vista específica (p. ej. *“en Vista Navegador
Celular…”* o *“en Vista App Instalada…”*), se modifica **exclusivamente** esa vista y
se mantienen intactas las demás. Toda excepción debe venir explícita en la solicitud.

Mecanismos que garantizan el aislamiento:

1. La clave `data-experience` se fija en `<html>` pre-paint; el CSS del proyecto
   cuelga de `html[data-experience='…']`.
2. Los componentes que solo existen en una vista lo condicionan vía
   `useDeviceExperience()` (o ni siquiera se renderizan fuera de ella).
3. Verificar siempre `tsc` + `lint` + `build` y, si es posible, revisar al menos esa
   vista antes de desplegar.

## Notas por vista (estado actual)

- **Todas las vistas**: la barra lateral de íconos fue **eliminada por completo**
  (v6.5); todas sus opciones están consolidadas en el menú ☰ (tres rayitas).
- **Vista Navegador Celular**: página web normal — sin `BottomNav` fijo, encabezado
  estático (no sticky). CTA de instalación permitido (es web).
- **Vista App Instalada**: dashboard personal con sesión o pantalla de entrada
  prioritaria (Acceso: usuario / comerciante / administrador; Iniciar sesión /
  Crear cuenta / Continuar con Google); JAMÁS hero/landing web.
- **Vista TV**: controles grandes, foco dorado prominente, sin hover-dependencias.
- **Vista Laptop / PC**: rejilla amplia de catálogo con menú ☰ consolidado.
- **Vista Tablet**: sin barras tipo app forzadas; instalación disponible.

Cualquier cambio en otra vista sin instrucción explícita = regresión.
