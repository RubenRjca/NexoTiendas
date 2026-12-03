import type { Metadata } from 'next'
import { OfertasClient } from './ofertas-client'

export const metadata: Metadata = {
  title: 'Ofertas y Premios',
  description: 'Promociones, descuentos y dinámicas de sorteos de las tiendas verificadas y activas de Nexo Tiendas en toda Venezuela.',
  alternates: { canonical: '/ofertas' },
}

export default function OfertasPage() {
  return <OfertasClient />
}
