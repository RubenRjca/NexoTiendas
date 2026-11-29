'use client'
import { useEffect } from 'react'
import { RefreshCw, TriangleAlert } from 'lucide-react'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Error no controlado en la app:', error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-5 px-6 py-16 text-center" role="alert">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10"><TriangleAlert size={28} className="text-red-500" aria-hidden /></span>
      <div>
        <h1 className="font-display text-2xl font-extrabold text-noche dark:text-white">Algo se tropezó</h1>
        <p className="mt-2 text-sm leading-relaxed text-noche/70 dark:text-papel/75">Un error temporal interrumpió la página. Puedes reintentar sin perder tus favoritos ni tu historial.</p>
      </div>
      <button type="button" onClick={reset} className="btn-gold"><RefreshCw size={17} aria-hidden /> Reintentar</button>
    </div>
  )
}
