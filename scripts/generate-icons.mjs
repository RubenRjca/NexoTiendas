/**
 * Genera los íconos PWA y assets sociales de Nexo Tiendas
 * a partir de public/brand/isotipo.png (1024x1024 sobre fondo azul noche).
 * Uso: npm run icons
 */
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const NOCHE = '#0A1633'
const SRC_ISOTIPO = 'public/brand/isotipo.png'
const SRC_LOCKUP = 'public/brand/logo-square.png'

await mkdir('public/icons', { recursive: true })

// --- Íconos PWA estándar (el isotipo ya incluye fondo azul noche) ---
await sharp(SRC_ISOTIPO).resize(192, 192).png({ compressionLevel: 9 }).toFile('public/icons/icon-192.png')
await sharp(SRC_ISOTIPO).resize(512, 512).png({ compressionLevel: 9 }).toFile('public/icons/icon-512.png')
await sharp(SRC_ISOTIPO).resize(32, 32).png().toFile('public/icons/favicon-32.png')

// --- Icono maskable: isotipo al ~78% sobre fondo sólido (zona segura) ---
{
  const inner = await sharp(SRC_ISOTIPO).resize(400, 400).toBuffer()
  await sharp({ create: { width: 512, height: 512, channels: 3, background: NOCHE } })
    .composite([{ input: inner, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile('public/icons/maskable-512.png')
}

// --- Apple touch icon (180x180, fondo sólido) ---
{
  const inner = await sharp(SRC_ISOTIPO).resize(150, 150).toBuffer()
  await sharp({ create: { width: 180, height: 180, channels: 3, background: NOCHE } })
    .composite([{ input: inner, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile('public/icons/apple-touch-icon.png')
}

// --- Íconos para app/ de Next (icon.png + apple-icon.png) ---
await sharp(SRC_ISOTIPO).resize(512, 512).png({ compressionLevel: 9 }).toFile('app/icon.png')
{
  const inner = await sharp(SRC_ISOTIPO).resize(150, 150).toBuffer()
  await sharp({ create: { width: 180, height: 180, channels: 3, background: NOCHE } })
    .composite([{ input: inner, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile('app/apple-icon.png')
}

// --- Imagen Open Graph / Twitter Card (1200x630, logo centrado) ---
{
  const logo = await sharp(SRC_LOCKUP).resize(560, 560).toBuffer()
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: NOCHE } })
    .composite([{ input: logo, gravity: 'center' }])
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile('public/og-image.jpg')
}

console.log('✔ Íconos generados en public/icons, app/icon.png, app/apple-icon.png y public/og-image.jpg')
