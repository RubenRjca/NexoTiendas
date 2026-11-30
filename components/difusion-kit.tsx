'use client'
// ── Kit de Difusión (v3) ────────────────────────────────────────
// Descarga y comparte las miniaturas oficiales de Nexo Tiendas en
// Chats (16:9), Posts (1:1) y Estados/Historias (9:16) + enlace con ref.
import { useState } from 'react'
import { Check, Copy, Download, MessageCircle, Image as ImageIcon } from 'lucide-react'
import { whatsappLink } from '@/lib/constants'

const SITE = 'https://nexotiendas.vercel.app'

const FORMATS = [
  {
    id: '16x9',
    title: 'Chats y enlaces',
    ratio: '16:9 · 1200 × 630',
    file: '/images/share/nexo-share-16x9.jpg',
    fileName: 'NexoTiendas-chats-16x9.jpg',
    previewClass: 'aspect-[16/9]',
    caption: '📲 Ya uso Nexo Tiendas: el directorio digital del comercio local venezolano. Tiendas, servicios, oficios, ofertas y vacantes en un solo lugar. Descúbrelo aquí 👉 https://nexotiendas.vercel.app',
  },
  {
    id: '1x1',
    title: 'Posts de Instagram / Facebook',
    ratio: '1:1 · 1024 × 1024',
    file: '/images/share/nexo-share-1x1.jpg',
    fileName: 'NexoTiendas-post-1x1.jpg',
    previewClass: 'aspect-square max-w-sm',
    caption: '🏪 Todo el comercio local de Venezuela en un solo lugar: tiendas verificadas, ofertas y premios, vacantes y mucho más. Únete a la red 👉 https://nexotiendas.vercel.app',
  },
  {
    id: '9x16',
    title: 'Estados e Historias',
    ratio: '9:16 · 768 × 1376',
    file: '/images/share/nexo-share-9x16.jpg',
    fileName: 'NexoTiendas-historias-9x16.jpg',
    previewClass: 'aspect-[9/16] max-w-[240px]',
    caption: '📲 Visita NexoTiendas.app — tu directorio digital de comercios y servicios en un solo lugar. ¡Instálala gratis! 👉 https://nexotiendas.vercel.app',
  },
] as const

function ShareCard({ f }: { f: (typeof FORMATS)[number] }) {
  const [copied, setCopied] = useState<'caption' | 'link' | null>(null)
  const copy = async (what: 'caption' | 'link') => {
    const text = what === 'caption' ? f.caption : SITE
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(what)
    window.setTimeout(() => setCopied(null), 2000)
  }
  return (
    <figure className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <figcaption>
          <p className="font-display text-xs font-extrabold uppercase tracking-widest text-noche dark:text-white">{f.title}</p>
          <p className="mt-0.5 text-[10px] font-semibold text-noche/50 dark:text-papel/50">{f.ratio}</p>
        </figcaption>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-naranja dark:text-gold">
          <ImageIcon size={18} aria-hidden />
        </span>
      </div>
      <div className={`self-center overflow-hidden rounded-2xl border border-noche/10 bg-noche dark:border-white/10 ${f.previewClass}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.file} alt={`Miniatura oficial de Nexo Tiendas — ${f.title}`} className="h-full w-full object-cover" loading="lazy" />
      </div>
      <a href={f.file} download={f.fileName} className="btn-gold !py-2.5 text-xs">
        <Download size={15} aria-hidden /> Descargar imagen
      </a>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => copy('caption')} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-noche/15 px-2 py-2 text-[11px] font-bold text-noche/75 transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel/80 dark:hover:text-gold">
          {copied === 'caption' ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" aria-hidden /> : <Copy size={13} aria-hidden />} {copied === 'caption' ? '¡Copiado!' : 'Copiar texto'}
        </button>
        <button type="button" onClick={() => copy('link')} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-noche/15 px-2 py-2 text-[11px] font-bold text-noche/75 transition hover:border-gold hover:text-naranja dark:border-white/15 dark:text-papel/80 dark:hover:text-gold">
          {copied === 'link' ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" aria-hidden /> : <Copy size={13} aria-hidden />} {copied === 'link' ? '¡Copiado!' : 'Copiar enlace'}
        </button>
      </div>
      <p className="rounded-xl bg-noche/5 px-3 py-2 text-[10px] leading-relaxed text-noche/65 dark:bg-white/5 dark:text-papel/65">{f.caption}</p>
    </figure>
  )
}

export function DifusionKit() {
  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {FORMATS.map((f) => <ShareCard key={f.id} f={f} />)}
      </div>
      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-5 text-center sm:flex-row sm:text-left">
        <p className="text-sm font-semibold leading-relaxed text-noche/85 dark:text-papel/85">
          ¿Eres comercio aliado? Comparte tu ficha con <code className="rounded bg-noche/10 px-1.5 py-0.5 text-[11px] dark:bg-white/10">?ref=compartido</code> y tus clientes verán una bienvenida especial al llegar.
        </p>
        <a href={whatsappLink('Hola Nexo Tiendas, quiero ayuda para difundir mi negocio.')} target="_blank" rel="noopener noreferrer" className="btn-gold shrink-0 !py-2.5 text-xs">
          <MessageCircle size={15} aria-hidden /> Quiero difundir mi negocio
        </a>
      </div>
    </div>
  )
}
