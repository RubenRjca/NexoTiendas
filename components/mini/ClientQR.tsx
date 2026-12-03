'use client'
// ── QR personal del cliente (apunta a su paginita con ?c=código) ──
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, Check, Share2, Link2 } from 'lucide-react'
import { miniClientLink } from '@/lib/mini/shared'
import { SITE_URL } from '@/lib/constants'

export function ClientQR({ slug, code, size = 172 }: { slug: string; code: string; size?: number }) {
  const link = miniClientLink(SITE_URL, slug, code)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch { /* portapapeles no disponible */ }
  }
  const share = async () => {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title: 'Mi Mini Tiendita', text: `Mi código de cliente: ${code}`, url: link }) } catch { /* cancelado */ }
    } else { await copy() }
  }
  return (
    <div className="flex flex-col items-center">
      <div className="rounded-2xl bg-white p-3 shadow-lg ring-1 ring-black/10">
        <QRCodeSVG value={link} size={size} bgColor="#ffffff" fgColor="#141824" level="M" includeMargin={false} />
      </div>
      <p className="mt-2 select-all rounded-xl border border-white/15 bg-white/10 px-4 py-1.5 font-display text-xl font-extrabold tracking-[0.35em] text-gold" aria-label={`Código ${code}`}>{code}</p>
      <p className="mt-1 max-w-52 text-center text-[8px] font-semibold uppercase tracking-widest text-papel/45">Escanea para abrir mi cuenta · respaldo alfanumérico</p>
      <div className="mt-2 flex items-center gap-1.5">
        <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-[10px] font-bold text-papel/80 transition hover:text-white">
          {copied ? <Check size={12} className="text-emerald-400" aria-hidden /> : <Copy size={12} aria-hidden />} {copied ? '¡Copiado!' : 'Copiar enlace'}
        </button>
        <button type="button" onClick={share} className="flex items-center gap-1.5 rounded-lg border border-gold/40 px-2.5 py-1.5 text-[10px] font-bold text-gold transition hover:bg-gold/10">
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? <Share2 size={12} aria-hidden /> : <Link2 size={12} aria-hidden />} Compartir
        </button>
      </div>
    </div>
  )
}
