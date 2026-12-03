import type { Metadata } from 'next'
import { Megaphone } from 'lucide-react'
import { DifusionKit } from '@/components/difusion-kit'

export const metadata: Metadata = {
  title: 'Kit de Difusión — Comparte Nexo Tiendas',
  description: 'Descarga e comparte las miniaturas oficiales de Nexo Tiendas para Chats (16:9), Posts (1:1) y Estados e Historias (9:16) junto con el enlace oficial de la plataforma.',
  alternates: { canonical: '/difusion' },
  openGraph: {
    images: [{ url: '/images/share/nexo-share-16x9.jpg', width: 1200, height: 630, alt: 'Nexo Tiendas — Kit de difusión' }],
  },
}

export default function DifusionPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.25em] text-naranja dark:text-gold"><Megaphone size={14} aria-hidden /> Difusión</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-noche dark:text-white">Kit de Difusión Nexo Tiendas</h1>
      <p className="mt-1 max-w-2xl text-sm text-noche/70 dark:text-papel/75">
        Tres formatos listos para publicar, cada uno con su flujo según el destino: <strong>16:9</strong> para chats y enlaces (WhatsApp, Telegram, copiar con vista previa), <strong>1:1</strong> para el feed (descarga + Facebook) y <strong>9:16</strong> para Estados e Historias. O usa el botón general <strong>Compartir</strong> y deja que tu dispositivo elija.
      </p>
      <div className="mt-8">
        <DifusionKit />
      </div>
    </div>
  )
}
