'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { ShieldCheck, Loader2, AlertCircle, Lock, User } from 'lucide-react'

export function AdminLogin() {
  const router = useRouter()
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)

  const configured = true // el servidor decide; 503 indica falta de env

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    setStatus('sending'); setMessage(null)
    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, clave }),
      })
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) {
        setStatus('error')
        setMessage(data.error ?? 'No se pudo iniciar sesión.')
        return
      }
      router.refresh()
    } catch {
      setStatus('error')
      setMessage('Error de conexión. Revisa tu internet e inténtalo de nuevo.')
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="card p-8">
        <div className="flex items-center gap-3">
          <Image src="/brand/isotipo.png" alt="" width={52} height={52} className="h-14 w-14 rounded-2xl" />
          <div>
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-naranja dark:text-gold">Área restringida</p>
            <h1 className="font-display text-2xl font-extrabold text-noche dark:text-white">Panel admin</h1>
          </div>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-noche/65 dark:text-papel/65">
          Acceso exclusivo para el equipo de Nexo Tiendas. Las credenciales viven en variables de entorno del servidor —
          nunca en el código ni en el navegador. El intento queda limitado a 5 por cada 5 minutos.
        </p>
        <form onSubmit={submit} noValidate className="mt-6 space-y-4" aria-label="Acceso administrador">
          <div>
            <label htmlFor="admin-usuario" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Usuario</label>
            <div className="relative">
              <User size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/35 dark:text-papel/40" />
              <input id="admin-usuario" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} className="input-base pl-11" maxLength={80} required />
            </div>
          </div>
          <div>
            <label htmlFor="admin-clave" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-noche/70 dark:text-papel/70">Clave</label>
            <div className="relative">
              <Lock size={17} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-noche/35 dark:text-papel/40" />
              <input id="admin-clave" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} className="input-base pl-11" maxLength={120} required />
            </div>
          </div>
          {message && (
            <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-600 dark:text-red-400">
              <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden /> {message}
            </p>
          )}
          <button type="submit" disabled={status === 'sending' || !configured} className="btn-gold w-full" aria-busy={status === 'sending'}>
            {status === 'sending' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ShieldCheck size={18} aria-hidden />}
            Entrar al panel
          </button>
        </form>
      </div>
    </div>
  )
}
