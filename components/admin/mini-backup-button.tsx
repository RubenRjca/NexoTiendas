'use client'
// Botón Super-Admin: descarga el respaldo global de Mini Tienditas (.json o .csv)
import { useState } from 'react'
import { Download, FileJson, FileSpreadsheet, Loader2 } from 'lucide-react'

export function MiniBackupButton() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<'json' | 'csv' | null>(null)

  const download = (format: 'json' | 'csv') => {
    setBusy(format)
    const a = document.createElement('a')
    a.href = `/api/admin/mini-backup?format=${format}`
    a.rel = 'noopener'
    a.click()
    window.setTimeout(() => setBusy(null), 1500)
  }

  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="true" className="btn-ghost !px-4 !py-2 text-xs" title="Respaldo global Mini Tienditas">
        <Download size={15} aria-hidden /> Respaldo Mini
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-noche/15 bg-white shadow-xl dark:border-white/15 dark:bg-noche-800">
          <p className="border-b border-noche/10 px-4 py-2 text-[9px] font-bold uppercase tracking-widest text-noche/50 dark:border-white/10 dark:text-papel/50">Respaldo global · Mini Tienditas</p>
          {([
            { id: 'json' as const, label: 'Descargar .json', Icon: FileJson },
            { id: 'csv' as const, label: 'Descargar .csv', Icon: FileSpreadsheet },
          ]).map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => { void download(id); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[11px] font-bold text-noche transition hover:bg-noche/5 dark:text-papel dark:hover:bg-white/5">
              {busy === id ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Icon size={14} aria-hidden />} {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
