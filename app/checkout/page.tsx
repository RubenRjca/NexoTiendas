import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CheckoutClient } from '@/features/checkout/checkout-client'

export const metadata: Metadata = {
  title: 'Activar plan — Cobro en USD y cripto',
  description: 'Suscribe o actualiza tu plan de Nexo Tiendas ($15, $35 u $80 USD/mes): paga con cripto/USDT vía NOWPayments, Airtm, Uglycash, Pago Móvil o enlace externo, y activamos tu plan al validar.',
  alternates: { canonical: '/checkout' },
  robots: { index: false, follow: true },
}

export default function CheckoutPage({ searchParams }: { searchParams?: { plan?: string; store?: string } }) {
  const plan = typeof searchParams?.plan === 'string' ? searchParams.plan : undefined
  const store = typeof searchParams?.store === 'string' ? searchParams.store : undefined
  return (
    <Suspense fallback={null}>
      <CheckoutClient initialPlan={plan} initialStore={store} />
    </Suspense>
  )
}
