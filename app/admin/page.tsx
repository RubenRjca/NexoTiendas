import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { verifyAdminToken, ADMIN_COOKIE } from '@/lib/admin-auth'
import { listStores } from '@/lib/store-repository'
import { AdminLogin } from '@/components/admin/admin-login'
import { AdminDashboard } from '@/components/admin/admin-dashboard'

export const metadata: Metadata = {
  title: 'Panel de administración',
  robots: { index: false, follow: false },
  alternates: { canonical: '/admin' },
}

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const token = cookies().get(ADMIN_COOKIE)?.value
  const session = verifyAdminToken(token)

  if (!session.ok) {
    return <AdminLogin />
  }

  const { backend, stores } = await listStores()
  return <AdminDashboard backend={backend} initialStores={stores} adminUser={session.sub ?? 'admin'} />
}
