// ── Datos de respaldo (modo invitado / sin conexión a Supabase) ──
// Espejan las semillas del proyecto Supabase. Las fechas se calculan
// relativas a "ahora" para que demo y producción nunca muestren vencidos.
import type { StoreAnnouncement, JobPosting } from '@/types'

const iso = (daysFromNow: number, hoursFromNow = 0) =>
  new Date(Date.now() + daysFromNow * 86_400_000 + hoursFromNow * 3_600_000).toISOString()
const ago = (daysAgo: number) => iso(-daysAgo)

export const DEMO_ANNOUNCEMENTS: StoreAnnouncement[] = [
  { id: 'demo-a1', storeSlug: 'viste-bien', storeName: 'Viste Bien', storeVerified: true, storePlan: 'vip', type: 'promo', title: '20% OFF en vestidos de fiesta', description: 'Toda la semana vestidos de fiesta con 20% de descuento y apartados con pago móvil. Tallas S a 3XL.', imageUrl: '/gallery/viste-bien-3.jpg', publishedAt: ago(1), expiresAt: iso(13) },
  { id: 'demo-a2', storeSlug: 'panaderia-la-espiga-dorada', storeName: 'Panadería La Espiga Dorada', storeVerified: true, storePlan: 'vip', type: 'prize', title: 'Sorteo: desayuno completo gratis por un mes', description: 'Síguenos en la app y comparte esta publicación. Sorteamos un desayuno completo diario durante un mes.', imageUrl: '/gallery/espiga-2.jpg', publishedAt: ago(2), expiresAt: iso(20) },
  { id: 'demo-a3', storeSlug: 'sabores-de-mi-tierra', storeName: 'Sabores de mi Tierra', storeVerified: true, storePlan: 'destacado', type: 'promo', title: 'Almuerzo ejecutivo + refresco a precio especial', description: 'De lunes a viernes 11:30–15:00: pabellón, arepa o pasta del día con 10% OFF para quienes nos visitan desde la app.', imageUrl: null, publishedAt: ago(3), expiresAt: iso(10) },
  { id: 'demo-a4', storeSlug: 'tecnofix-valencia', storeName: 'TecnoFix Valencia', storeVerified: true, storePlan: 'destacado', type: 'prize', title: 'Dinámica: cambio de pantalla con 50% OFF', description: 'Comenta qué equipo quieres reparar y gana 50% de descuento en el cambio de pantalla (3 cupos).', imageUrl: '/gallery/tecnofix-1.jpg', publishedAt: ago(1), expiresAt: iso(6) },
]

export const DEMO_JOBS: JobPosting[] = [
  { id: 'demo-j1', storeSlug: 'sabores-de-mi-tierra', storeName: 'Sabores de mi Tierra', storeVerified: true, storeWhatsapp: '584165550104', title: 'Cocinero/a de cocina venezolana', description: 'Experiencia en comida criolla para almuerzos ejecutivos y catering. Disponibilidad inmediata, conocimiento de pabellón y arepas gourmet.', jornada: 'tiempo_completo', category: 'cocina', state: 'Carabobo', city: 'Valencia', salary: 'A convenir', publishedAt: ago(1), expiresAt: iso(14), status: 'active' },
  { id: 'demo-j2', storeSlug: 'tecnofix-valencia', storeName: 'TecnoFix Valencia', storeVerified: true, storeWhatsapp: '584125550105', title: 'Técnico reparador de celulares', description: 'Experiencia en cambio de pantallas, microsoldadura básica y diagnóstico Android. Garantía de 90 días por trabajo. Lunes a sábado.', jornada: 'tiempo_completo', category: 'tecnología', state: 'Carabobo', city: 'Valencia', salary: 'Desde 250 USD + comisiones', publishedAt: ago(2), expiresAt: iso(21), status: 'active' },
  { id: 'demo-j3', storeSlug: 'veterinaria-san-marcos', storeName: 'Clínica Veterinaria San Marcos', storeVerified: true, storeWhatsapp: '584245550107', title: 'Auxiliar veterinario/a', description: 'Auxiliar para consulta general y urgencias 24/7: apoyo en cirugía, toma de muestras y atención al cliente. Experiencia mínima de 1 año.', jornada: 'tiempo_completo', category: 'salud', state: 'Anzoátegui', city: 'Barcelona', salary: 'A convenir', publishedAt: ago(3), expiresAt: iso(9), status: 'active' },
  { id: 'demo-j4', storeSlug: 'viste-bien', storeName: 'Viste Bien', storeVerified: true, storeWhatsapp: '584125550101', title: 'Asesor/a de ventas y atención al cliente', description: 'Boutique de moda femenina en Caracas: atención personalizada, manejo de inventario y ventas cruzadas. Lunes a sábado, horario diurno.', jornada: 'tiempo_parcial', category: 'ventas', state: 'Distrito Capital', city: 'Caracas', salary: 'Comisión + bono por metas', publishedAt: ago(1), expiresAt: iso(7), status: 'active' },
]
