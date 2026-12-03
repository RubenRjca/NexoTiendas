'use client'
// ── Kit de Difusión (v5) ────────────────────────────────────────
// Cada imagen con su flujo adaptado al formato y al destino:
//  16:9 (Chats) → WhatsApp / Telegram / copiar enlace con vista previa
//  1:1  (Feed)  → descarga + Facebook sharer
//   9:16 (Estados/Historias) → descarga + copiar texto (los navegadores
//          no permiten adjuntar imagen a una historia por URL)
// + Botón general "Compartir" (Web Share API nativa o panel de respaldo).
// Ningún texto de difusión menciona instalación cuando estás dentro
// de la app instalada.
import { useEffect, useState } from 'react'
import {
  Check, Copy, Download, MessageCircle, Send, Image as ImageIcon, Share2, Mail, ThumbsUp, Info, X,
} from 'lucide-react'
import { whatsappLink, SITE_URL, SITE_NAME } from '@/lib/constants'
import { useStandalone } from '@/components/use-standalone'

const SHARE_TEXT = 'Nexo Tiendas — la red del comercio local hispanohablante: tiendas, servicios, oficios, ofertas y vacantes en un solo lugar. Descúbrela aquí:'

interface ShareFormat {
  id: string
  title: string
  channel: string
  ratio: string
  file: string
  fileName: string
  previewClass: string
  shareText: string
}
const FORMATS: ShareFormat[] = [
  {
    id: '16x9',
    title: 'Chats y enlaces',
    channel: 'WhatsApp · Telegram · copiar enlace',
    ratio: '16:9 · 1200 × 630',
    file: '/images/share/nexo-share-16x9.jpg',
    fileName: 'NexoTiendas-chats-16x9.jpg',
    previewClass: 'aspect-[16/9]',
    shareText: '📲 Nexo Tiendas: el directorio digital del comercio local hispanohablante. Tiendas, servicios, oficios, ofertas y vacantes en un solo lugar.',
  },
  {
    id: '1x1',
    title: 'Posts y publicaciones',
    channel: 'Feed de Instagram / Facebook',
    ratio: '1:1 · 1024 × 1024',
    file: '/images/share/nexo-share-1x1.jpg',
    fileName: 'NexoTiendas-post-1x1.jpg',
    previewClass: 'aspect-square w-full max-w-[240px]',
    shareText: '🏪 Todo el comercio local de Hispanoamérica en un solo lugar: tiendas verificadas, ofertas y premios, vacantes y mucho más. Únete a la red.',
  },
  {
    id: '9x16',
    title: 'Estados e Historias',
    channel: 'WhatsApp Estados · Instagram / TikTok',
    ratio: '9:16 · 768 × 1376',
    file: '/images/share/nexo-share-9x16.jpg',
    fileName: 'NexoTiendas-historias-9x16.jpg',
    previewClass: 'aspect-[9/16] h-full max-h-[240px]',
    shareText: '📲 Nexo Tiendas: tiendas, servicios y oficios del comercio local en un solo lugar.',
  },
]

const captionOf = (f: ShareFormat) => `${f.shareText} 👉 ${SITE_URL}`
const waShare = (f: ShareFormat) => `https://wa.me/?text=${encodeURIComponent(captionOf(f))}`
const tgShare = (f: ShareFormat) => `https://t.me/share/url?url=${encodeURIComponent(SITE_URL)}&text=${encodeURIComponent(f.shareText)}`
const fbShare = () => `https://www.facebook.com/sharer.php?u=${encodeURIComponent(SITE_URL)}`
const mailShare = (f: ShareFormat) => `mailto:?subject=${encodeURIComponent(SITE_NAME)}&body=${encodeURIComponent(captionOf(f))}`

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    document.body.removeChild(ta)
    return ok
  }
}

function useCopied() {
  const [copied, setCopied] = useState<string | null>(null)
  const fire = (key: string) => {
    setCopied(key)
    window.setTimeout(() => setCopied(null), 2000)
  }
  return { copied, fire }
}

const secondaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-noche/15 px-2 py-2.5 text-[10px] font-extrabold uppercase tracking-wide text-noche/75 transition hover:border-gold hover:text-naranja sm:text-[11px] sm:normal-case sm:tracking-normal dark:border-white/15 dark:text-papel/80 dark:hover:text-gold'

function IconToggle({ active }: { active: boolean }) {
  return active
    ? <Check size={13} className="text-emerald-600 dark:text-emerald-400" aria-hidden />
    : <Copy size={13} aria-hidden />
}

function ShareCard({ f }: { f: ShareFormat }) {
  const { copied, fire } = useCopied()
  const caption = captionOf(f)
  const standalone = useStandalone()

  return (
    <figure className="card flex h-full flex-col gap-3 p-4">
      {/* Encabezado de la tarjeta */}
      <div className="flex items-center justify-between gap-3">
        <figcaption className="min-w-0">
          <p className="font-display text-xs font-extrabold uppercase tracking-widest text-noche dark:text-white">{f.title}</p>
          <p className="mt-0.5 truncate text-[10px] font-semibold text-noche/50 dark:text-papel/50">{f.channel}</p>
        </figcaption>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-naranja dark:text-gold">
            <ImageIcon size={18} aria-hidden />
          </span>
          <span className="text-[9px] font-bold text-noche/45 dark:text-papel/45">{f.ratio}</span>
        </div>
      </div>

      {/* Vista previa */}
      <div className="flex h-40 items-center justify-center overflow-hidden rounded-2xl border border-noche/10 bg-noche dark:border-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.file} alt={`Miniatura oficial de Nexo Tiendas — ${f.title}`} className="h-full w-auto max-w-full object-contain" loading="lazy" />
      </div>

      {/* Descarga + acciones según formato */}
      <a href={f.file} download={f.fileName} className="btn-gold h-11 w-full !py-0 text-xs">
        <Download size={15} aria-hidden /> Descargar imagen
      </a>

      {f.id === '16x9' && (
        <div className="grid grid-cols-2 gap-2">
          <a href={waShare(f)} target="_blank" rel="noopener noreferrer" className={`${secondaryBtn} border-emerald-600/30 text-emerald-700 hover:border-emerald-600 hover:text-emerald-800 dark:text-emerald-400`}>
            <MessageCircle size={14} aria-hidden /> WhatsApp
          </a>
          <a href={tgShare(f)} target="_blank" rel="noopener noreferrer" className={`${secondaryBtn} border-sky-500/30 text-sky-700 hover:border-sky-500 hover:text-sky-800 dark:text-sky-400`}>
            <Send size={14} aria-hidden /> Telegram
          </a>
          <button type="button" onClick={async () => { if (await copyText(SITE_URL)) fire('link') }} className={secondaryBtn}>
            <IconToggle active={copied === 'link'} /> {copied === 'link' ? '¡Copiado!' : 'Copiar enlace con vista previa'}
          </button>
          <button type="button" onClick={async () => { if (await copyText(caption)) fire('caption') }} className={secondaryBtn}>
            <IconToggle active={copied === 'caption'} /> {copied === 'caption' ? '¡Copiado!' : 'Copiar texto + enlace'}
          </button>
        </div>
      )}

      {f.id === '1x1' && (
        <div className="grid grid-cols-2 gap-2">
          <a href={fbShare()} target="_blank" rel="noopener noreferrer" className={`${secondaryBtn} border-blue-600/30 text-blue-700 hover:border-blue-600 hover:text-blue-800 dark:text-blue-400`}>
            <ThumbsUp size={14} aria-hidden /> Facebook
          </a>
          <button type="button" onClick={async () => { if (await copyText(SITE_URL)) fire('link') }} className={secondaryBtn}>
            <IconToggle active={copied === 'link'} /> {copied === 'link' ? '¡Copiado!' : 'Copiar enlace'}
          </button>
          <button type="button" onClick={async () => { if (await copyText(caption)) fire('caption') }} className={`${secondaryBtn} col-span-2`}>
            <IconToggle active={copied === 'caption'} /> {copied === 'caption' ? '¡Copiado!' : 'Copiar texto + enlace'}
          </button>
          <p className="col-span-2 flex items-start gap-1.5 text-[9px] leading-snug text-noche/50 dark:text-papel/50">
            <Info size={11} aria-hidden className="mt-0.5 shrink-0" /> Facebook muestra la miniatura 16:9 de la página al compartir el enlace; para publicar la cuadrada en tu feed, descarga la imagen y súbela al publicar.
          </p>
        </div>
      )}

      {f.id === '9x16' && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={async () => { if (await copyText(caption)) fire('caption') }} className={`${secondaryBtn} col-span-2`}>
            <IconToggle active={copied === 'caption'} /> {copied === 'caption' ? '¡Texto copiado!' : 'Copiar texto para tu Estado/Historia'}
          </button>
          <button type="button" onClick={async () => { if (await copyText(SITE_URL)) fire('link') }} className={`${secondaryBtn} col-span-2`}>
            <IconToggle active={copied === 'link'} /> {copied === 'link' ? '¡Copiado!' : 'Copiar solo el enlace'}
          </button>
          <p className="col-span-2 flex items-start gap-1.5 rounded-xl bg-sky-500/10 px-2 py-1.5 text-[9px] leading-snug text-sky-800 dark:text-sky-300">
            <Info size={11} aria-hidden className="mt-0.5 shrink-0" /> Los navegadores no permiten adjuntar la imagen a un Estado/Historia por URL. Descarga la 9:16 y pégala en WhatsApp Estados o Historias de Instagram/TikTok: el texto ya lleva tu enlace.
          </p>
        </div>
      )}

      {/* Texto copiable */}
      <p className="mt-auto min-h-[3.5rem] rounded-xl bg-noche/5 px-3 py-2 text-[9px] leading-relaxed text-noche/65 dark:bg-white/5 dark:text-papel/65">{caption}</p>
    </figure>
  )
}

/** Botón general de compartir: menú nativo del dispositivo o panel de respaldo. */
function GeneralShareButton() {
  const [fallbackOpen, setFallbackOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 2500)
    return () => window.clearTimeout(t)
  }, [copied])

  const share = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: SITE_NAME, text: SHARE_TEXT, url: SITE_URL })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return // canceló el usuario
      }
    }
    setFallbackOpen((v) => !v)
  }

  const fallbackLink =
    'flex items-center gap-3 rounded-xl border border-white/15 px-4 py-3 text-xs font-bold text-white transition hover:border-gold hover:text-gold'

  return (
    <div>
      <button
        type="button"
        onClick={share}
        aria-expanded={fallbackOpen}
        className="btn-gold h-12 w-full text-sm sm:w-auto sm:px-8"
      >
        <Share2 size={18} aria-hidden /> Compartir Nexo Tiendas
      </button>
      {fallbackOpen && (
        <div className="mt-3 w-full rounded-2xl border border-white/10 bg-noche-800 p-3 sm:max-w-md" role="group" aria-label="Opciones para compartir">
          <div className="flex items-center justify-between gap-2 px-1 pb-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-papel/60">Compartir por…</p>
            <button type="button" onClick={() => setFallbackOpen(false)} aria-label="Cerrar opciones" className="rounded-lg p-1.5 text-papel/60 hover:text-white">
              <X size={15} aria-hidden />
            </button>
          </div>
          <div className="grid gap-2">
            <a className={fallbackLink} href={`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${SITE_URL}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden /> WhatsApp</a>
            <a className={fallbackLink} href={`https://t.me/share/url?url=${encodeURIComponent(SITE_URL)}&text=${encodeURIComponent(SHARE_TEXT)}`} target="_blank" rel="noopener noreferrer"><Send size={16} aria-hidden /> Telegram</a>
            <a className={fallbackLink} href={fbShare()} target="_blank" rel="noopener noreferrer"><ThumbsUp size={16} aria-hidden /> Facebook</a>
            <a className={fallbackLink} href={mailShare({ ...FORMATS[0], shareText: SHARE_TEXT })}><Mail size={16} aria-hidden /> Correo</a>
            <button
              type="button"
              className={fallbackLink}
              onClick={async () => { if (await copyText(SITE_URL)) { setCopied(true); window.setTimeout(() => setCopied(false), 2000) } }}
            >
              {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? '¡Enlace copiado!' : 'Copiar enlace'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function DifusionKit() {
  const standalone = useStandalone()
  return (
    <div>
      {/* Botón general de compartir */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-noche p-5 text-center sm:flex-row sm:text-left">
        <div className="min-w-0">
          <p className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-gold">Botón general</p>
          <p className="mt-1 text-sm font-semibold leading-snug text-white">
            {standalone ? '¿Te gusta la app? Compártela con tu gente.' : 'Un toque y Nexo Tiendas llega a tus contactos.'}
          </p>
          <p className="mt-0.5 text-[11px] text-papel/60">Abre el menú de compartir de tu dispositivo (o nuestras opciones si tu navegador no lo soporta).</p>
        </div>
        <div className="flex w-full shrink-0 flex-col items-center gap-2 sm:w-auto">
          <GeneralShareButton />
        </div>
      </div>

      {/* Tarjetas por formato */}
      <div className="mt-4 grid items-stretch gap-4 md:grid-cols-3">
        {FORMATS.map((f) => <ShareCard key={f.id} f={f} />)}
      </div>

      {/* CTA comercios aliados */}
      <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-5 text-center sm:flex-row sm:text-left">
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
