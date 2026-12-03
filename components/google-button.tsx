'use client'
// ── Botón "Continuar con Google" (estructura lista, API pendiente) ──
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { signInWithGoogle } from '@/lib/google-auth'

export function GoogleButton({ redirectTo = '/', className = '' }: { redirectTo?: string; className?: string }) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const go = async () => {
    if (busy) return
    setBusy(true); setNotice(null)
    const error = await signInWithGoogle(redirectTo)
    if (error) {
      setNotice(error)
      setBusy(false)
    }
    // Si no hay error, Supabase navega a Google; no hace falta más.
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={go}
        disabled={busy}
        aria-busy={busy}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-noche/15 bg-white px-4 font-display text-sm font-bold text-noche shadow-sm transition hover:border-gold hover:bg-gold/5 disabled:opacity-70 dark:border-white/15 dark:bg-white/10 dark:text-white"
      >
        {busy ? (
          <Loader2 size={18} className="animate-spin" aria-hidden />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29A11.86 11.86 0 0 0 .01 12c0 1.92.46 3.74 1.28 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
          </svg>
        )}
        Continuar con Google
      </button>
      {notice && (
        <p role="status" className="mt-1.5 text-center text-[10px] leading-snug text-noche/60 dark:text-papel/60">{notice}</p>
      )}
    </div>
  )
}
