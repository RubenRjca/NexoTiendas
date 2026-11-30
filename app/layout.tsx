import type { Metadata, Viewport } from 'next'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/montserrat/700.css'
import '@fontsource/montserrat/800.css'
import '@fontsource/montserrat/900.css'
import '@fontsource/open-sans/400.css'
import '@fontsource/open-sans/600.css'
import '@fontsource/open-sans/700.css'
import './globals.css'

import { ThemeProvider, THEME_BOOTSTRAP_SCRIPT } from '@/components/theme-provider'
import { EXPERIENCE_BOOTSTRAP_SCRIPT } from '@/components/use-device-experience'
import { INSTALL_CAPTURE_SCRIPT } from '@/lib/install-prompt'
import { RetractableNav } from '@/components/retractable-nav'
import { FavoritesProvider } from '@/components/favorites-context'
import { ServiceWorkerRegister } from '@/components/service-worker-register'
import { Header } from '@/components/header'
import { Footer } from '@/components/footer'
import { BottomNav } from '@/components/bottom-nav'
import { InstallPrompt } from '@/components/install-prompt'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/constants'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — La red del comercio local hispanohablante`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'Nexo Tiendas', 'tiendas Venezuela', 'tiendas Colombia', 'tiendas México', 'tiendas Argentina', 'tiendas España', 'tiendas Chile', 'tiendas Perú', 'directorio comercios', 'PWA',
    'compras online Hispanoamérica', 'servicios', 'oficios', 'emprendimientos',
    'mercado', 'reparación', 'encomiendas', 'comercio local',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: { canonical: '/' },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'es_VE',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Tu conexión directa con el comercio local`,
    description: SITE_DESCRIPTION,
    images: [{ url: '/images/share/nexo-share-16x9.jpg', width: 1200, height: 630, alt: 'Nexo Tiendas — cubo modular con fachada de tienda e isotipos de comercio conectados en red, degradado violeta y dorado' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Tu conexión directa con el comercio local`,
    description: SITE_DESCRIPTION,
    images: ['/images/share/nexo-share-16x9.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'shopping',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ECF0F1' },
    { media: '(prefers-color-scheme: dark)', color: '#0A1633' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <head>
        {/* Aplica el tema antes del primer paint (sin parpadeo). Solo lee localStorage/matchMedia. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        {/* v6: fija data-experience (app_installed / web_mobile / web_tablet / web_desktop / web_tv) antes del primer paint */}
        <script dangerouslySetInnerHTML={{ __html: EXPERIENCE_BOOTSTRAP_SCRIPT }} />
        {/* v6.3: captura beforeinstallprompt antes del primer paint y lo persiste en window */}
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE_SCRIPT }} />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Nexo Tiendas" />
      </head>
      <body className="min-h-screen bg-papel font-sans text-noche antialiased dark:bg-noche dark:text-papel">
        <ThemeProvider>
          <FavoritesProvider>
            <ServiceWorkerRegister />
            <RetractableNav />
            <div className="nexo-rail-shift">
              <Header />
              <main id="contenido" className="relative">{children}</main>
              <Footer />
            </div>
            <BottomNav />
            <InstallPrompt />
          </FavoritesProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
