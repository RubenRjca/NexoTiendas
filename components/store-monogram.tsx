'use client'
import Image from 'next/image'
import { useState } from 'react'
import { monogram } from '@/features/stores/search'

/** Monograma de la tienda: usa logoUrl si existe y carga bien; si no, iniciales sobre el color de marca. */
export function StoreMonogram({ name, color, logoUrl, size = 64 }: { name: string; color: string; logoUrl?: string | null; size?: number }) {
  const [imgError, setImgError] = useState(false)
  const dimension = { width: size, height: size }

  if (logoUrl && !imgError) {
    return (
      <Image
        {...dimension}
        src={logoUrl}
        alt={`Logo de ${name}`}
        onError={() => setImgError(true)}
        className="shrink-0 rounded-2xl object-cover"
        style={dimension}
        unoptimized={logoUrl.endsWith('.svg')}
      />
    )
  }
  return (
    <div
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-2xl font-display font-extrabold text-white shadow-inner"
      style={{ width: size, height: size, background: `linear-gradient(140deg, ${color} 0%, ${color}CC 55%, rgba(10,22,51,0.9) 160%)`, fontSize: size * 0.36 }}
    >
      {monogram(name)}
    </div>
  )
}
