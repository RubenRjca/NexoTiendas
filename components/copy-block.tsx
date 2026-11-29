'use client'
import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

export function CopyBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Respaldo para navegadores sin Clipboard API (contexto inseguro)
      const ta = document.createElement('textarea')
      ta.value = code
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-noche/15 bg-noche dark:border-white/15">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <p className="font-display text-[10px] font-bold uppercase tracking-widest text-papel/60">{label}</p>
        <button type="button" onClick={copy} aria-live="polite" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-gold transition hover:bg-white/5">
          {copied ? <><Check size={13} aria-hidden /> ¡Copiado!</> : <><Copy size={13} aria-hidden /> Copiar código</>}
        </button>
      </div>
      <pre className="max-h-72 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-papel/90"><code>{code}</code></pre>
    </div>
  )
}
