import type { Metadata } from 'next'
import { MiniDashboard } from '@/components/mini/MiniDashboard'

export const metadata: Metadata = {
  title: 'Mini Tienditas Nexovia — Panel del vendedor',
  description: 'Gestiona tu mini tienda de fiado y ruta: clientes, órdenes, cobros de hoy y respaldos.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/mini' },
}

export default function MiniPage() {
  return <MiniDashboard />
}
