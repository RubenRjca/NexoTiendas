import type { Metadata } from 'next'
import { TrabajosClient } from './trabajos-client'

export const metadata: Metadata = {
  title: 'Trabajos y Vacantes',
  description: 'Bolsa de trabajo de la red Nexo Tiendas: vacantes vigentes publicadas por tiendas y servicios activos en Venezuela. Filtra por estado, ciudad y jornada.',
  alternates: { canonical: '/trabajos' },
}

export default function TrabajosPage() {
  return <TrabajosClient />
}
