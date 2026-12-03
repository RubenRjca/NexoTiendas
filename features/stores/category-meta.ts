// ── Metadatos visuales de categorías (compartidos) ───────────────
// Única fuente para íconos, etiquetas y degradados de cada rubro.
import {
  Shirt, UtensilsCrossed, Wrench, Smartphone, ShoppingBasket, HeartPulse, Cog, Shapes,
} from 'lucide-react'
import type { CategoryId } from '@/types'

export const CATEGORY_ICONS: Record<CategoryId, typeof Shirt> = {
  ropa: Shirt,
  comida: UtensilsCrossed,
  servicios: Wrench,
  tecnologia: Smartphone,
  mercado: ShoppingBasket,
  salud: HeartPulse,
  repuestos: Cog,
  otros: Shapes,
}
export const CATEGORY_LABELS: Record<CategoryId, string> = {
  ropa: 'Ropa y Calzado',
  comida: 'Comida y Bebidas',
  servicios: 'Servicios y Oficios',
  tecnologia: 'Tecnología',
  mercado: 'Mercado y Hogar',
  salud: 'Salud y Belleza',
  repuestos: 'Repuestos',
  otros: 'Otros',
}
export const CATEGORY_TINTS: Record<CategoryId, string> = {
  ropa: 'from-fuchsia-500/20 to-violet-500/20 text-fuchsia-600 dark:text-fuchsia-300',
  comida: 'from-orange-500/20 to-amber-500/20 text-orange-600 dark:text-amber-300',
  servicios: 'from-sky-500/20 to-blue-500/20 text-sky-600 dark:text-sky-300',
  tecnologia: 'from-cyan-500/20 to-teal-500/20 text-cyan-600 dark:text-cyan-300',
  mercado: 'from-lime-500/20 to-green-500/20 text-lime-700 dark:text-lime-300',
  salud: 'from-pink-500/20 to-rose-500/20 text-pink-600 dark:text-pink-300',
  repuestos: 'from-amber-500/20 to-yellow-500/20 text-amber-700 dark:text-amber-300',
  otros: 'from-slate-500/20 to-slate-400/20 text-slate-600 dark:text-slate-300',
}
