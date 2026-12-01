// ── Modo invitado (Vista App Instalada) ────────────────────────
// El estado de "explorar como invitado" vive ÚNICAMENTE en sessionStorage
// (o en memoria). Nunca en localStorage ni cookies: al cerrar la app,
// el modo invitado termina solo y vuelve la pantalla principal de acceso.
const KEY = 'nexo:guest-continue'
export const GUEST_EVENT = 'nexo:guest-changed'

/** true si el modo invitado está activo en ESTA sesión de la app. */
export function isGuestMode(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Activa el modo invitado (queda solo en sessionStorage) y notifica a los listeners. */
export function enterGuestMode(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(KEY, '1')
    // Limpieza de restos del comportamiento anterior (localStorage)
    window.localStorage.removeItem(KEY)
  } catch {
    /* sessionStorage bloqueado: el estado vive solo en memoria hasta cerrar la app */
  }
  window.dispatchEvent(new Event(GUEST_EVENT))
}

/** Sale del modo invitado: borra sessionStorage (+ restos heredados) y notifica. */
export function exitGuestMode(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(KEY)
    window.localStorage.removeItem(KEY)
  } catch {
    /* sin acceso a storage; la UI igual se resincroniza vía evento */
  }
  window.dispatchEvent(new Event(GUEST_EVENT))
}
