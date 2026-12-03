/** @type {import('next').NextConfig} */

// ---------------------------------------------------------------
// Cabeceras de seguridad HTTP para TODA la aplicación.
// CSP coherente con los recursos reales usados por Nexo Tiendas:
// - scripts/estilos: propios (self) + 'unsafe-inline' porque Next.js
//   hidrata con <script> inline y Tailwind emite estilos inline.
// - imágenes: propias + https externa (logos de tiendas enlazados) + data:/blob:.
// - conexiones: propias + Supabase (auth/datos) si se configura.
// - frame-ancestors 'none' + X-Frame-Options DENY: nadie puede
//   incrustar la app en un iframe (anti clickjacking).
// ---------------------------------------------------------------
const ContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "upgrade-insecure-requests",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: ContentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(self), payment=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
]

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    // Los logos de tiendas externas pueden venir de cualquier host HTTPS
    // (dados de alta desde /admin). Se sirven optimizados por next/image.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
