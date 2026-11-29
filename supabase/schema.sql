-- ═══════════════════════════════════════════════════════════════
-- NEXO TIENDAS — Esquema Supabase (proyecto NUEVO y dedicado)
-- Ejecuta este script COMPLETO en: Supabase Dashboard → SQL Editor.
-- Incluye: tablas, índices, Row Level Security y datos semilla.
-- ═══════════════════════════════════════════════════════════════

-- ── Tabla de tiendas / servicios ───────────────────────────────
create table if not exists public.stores (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text not null check (char_length(name) between 3 and 120),
  offer       text not null default '',
  description text not null default '' check (char_length(description) <= 600),
  category    text not null default 'otros'
              check (category in ('ropa','comida','servicios','tecnologia','mercado','salud','repuestos','otros')),
  state       text not null,
  city        text not null,
  zone        text not null default '',
  address     text not null default '',
  phone       text not null default '',
  whatsapp    text not null default '',
  url         text,
  plan        text not null default 'basico' check (plan in ('basico','destacado','vip')),
  priority    integer not null default 0 check (priority between 0 and 999),
  active      boolean not null default true,
  rating      numeric(2,1) not null default 5.0 check (rating between 0 and 5),
  reviews     integer not null default 0 check (reviews >= 0),
  since       integer not null default extract(year from now()),
  hours       text not null default '',
  verified    boolean not null default false,
  tags        text[] not null default '{}',
  logo_color  text not null default '#A855F7',
  logo_url    text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists stores_plan_idx     on public.stores (plan);
create index if not exists stores_active_idx   on public.stores (active);
create index if not exists stores_state_idx    on public.stores (state);
create index if not exists stores_category_idx on public.stores (category);

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists stores_touch on public.stores;
create trigger stores_touch before update on public.stores
for each row execute function public.touch_updated_at();

-- ── RLS: lectura pública solo de activas; escritura solo service role ──
alter table public.stores enable row level security;

drop policy if exists "stores lectura pública de activas" on public.stores;
create policy "stores lectura pública de activas"
  on public.stores for select
  using (active = true);

-- Nota: la service_role key (solo servidor) salta RLS por diseño en Supabase.
-- NO crear policies de insert/update/delete para anon/authenticated.

-- ── Tabla de solicitudes "Publicar mi tienda" ──────────────────
create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 3 and 120),
  business_type text not null default '',
  state         text not null,
  city          text not null,
  phone         text not null,
  website       text,
  plan          text not null default 'basico' check (plan in ('basico','destacado','vip')),
  message       text,
  created_at    timestamptz not null default now()
);

alter table public.leads enable row level security;
-- Sin policies públicas: nadie puede leer leads desde la anon key.
-- El servidor inserta con service_role; tú los ves en el Dashboard.

-- ── Favoritos por usuario (sincronización opcional) ────────────
create table if not exists public.favorites (
  user_id    uuid not null references auth.users (id) on delete cascade,
  slug       text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);

alter table public.favorites enable row level security;

drop policy if exists "favorites propios: leer" on public.favorites;
create policy "favorites propios: leer" on public.favorites
  for select using (auth.uid() = user_id);

drop policy if exists "favorites propios: insertar" on public.favorites;
create policy "favorites propios: insertar" on public.favorites
  for insert with check (auth.uid() = user_id);

drop policy if exists "favorites propios: borrar" on public.favorites;
create policy "favorites propios: borrar" on public.favorites
  for delete using (auth.uid() = user_id);

-- ── Datos semilla (las mismas 14 tiendas que la app) ───────────
insert into public.stores
  (slug, name, offer, description, category, state, city, zone, address, phone, whatsapp, url, plan, priority, rating, reviews, since, hours, verified, tags, logo_color)
values
  ('viste-bien','Viste Bien','Aquí compras moda femenina y calzado','Boutique de moda femenina en Chacao: vestidos, blusas, jeans, calzado y accesorios. Tallas S–3XL, cambios y apartados con pago móvil.','ropa','Distrito Capital','Caracas','Chacao','Av. Francisco de Miranda, CC. Ciudad Tamanaco, Nivel PB','+58 412-555-0101','584125550101','https://www.example.com/viste-bien','vip',100,4.9,1287,2016,'Lun–Sáb 9:30–19:30 · Dom 11:00–17:00',true,array['moda mujer','vestidos','blusas','calzado','jeans','accesorios'],'#A855F7'),
  ('panaderia-la-espiga-dorada','Panadería La Espiga Dorada','Aquí compras pan artesanal y café','Panadería artesanal maracayera desde 2009: pan de leña, golfeados, café de altura y quesos del país. Despachos a domicilio en Maracay y El Limón.','comida','Aragua','Maracay','Centro','Calle Michelena entre Páez y Bolívar','+58 414-555-0102','584145550102','https://www.example.com/espiga-dorada','vip',95,4.8,954,2009,'Lun–Dom 6:00–20:00',true,array['panadería','pan de leña','café','golfeados','repostería'],'#E67E22'),
  ('rapidito-encomiendas','Rapidito Encomiendas','Servicio de envíos y encomiendas nacionales','Encomiendas y carga fraccionada a toda Venezuela en 24–72h. Recolección a domicilio en Caracas y guías digitales.','servicios','Distrito Capital','Caracas','El Marqués','Av. Francisco de Miranda, CC. Los Ruices, Local 12','+58 424-555-0103','584245550103','https://www.example.com/rapidito','vip',90,4.7,2011,2013,'Lun–Sáb 8:00–18:00',true,array['encomiendas','envíos','paquetería','recolección a domicilio'],'#2563EB'),
  ('sabores-de-mi-tierra','Sabores de mi Tierra','Aquí compras comida criolla y postres artesanales','Cocina venezolana en Valencia: pabellón, arepas gourmet, hallacas por encargo y postres caseros. Almuerzos ejecutivos y catering.','comida','Carabobo','Valencia','Naguanagua','CC. Metrópolis, Local 34','+58 416-555-0104','584165550104','https://www.example.com/sabores-de-mi-tierra','destacado',70,4.8,763,2018,'Lun–Dom 8:00–22:00',true,array['comida criolla','arepas','pabellón','postres','catering'],'#F39C12'),
  ('tecnofix-valencia','TecnoFix Valencia','Servicio técnico de celulares y laptops','Cambio de pantallas, baterías, puertos de carga y recuperación de equipos. Diagnóstico gratis y garantía de 90 días.','tecnologia','Carabobo','Valencia','Centro','Calle Colombia, Edif. Omega, PB','+58 412-555-0105','584125550105','https://www.example.com/tecnofix','destacado',65,4.6,1489,2015,'Lun–Sáb 9:00–18:00 · Dom 10:00–14:00',true,array['reparación celular','pantallas','baterías','laptops','servicio técnico'],'#06B6D4'),
  ('belleza-divina','Belleza Divina Estética','Servicio de estética, uñas y cabello','Estética integral en Los Palos Grandes: manicura, tintes, cejas, depilación y paquetes de novias. Citas por WhatsApp.','salud','Distrito Capital','Caracas','Los Palos Grandes','Av. Francisco de Miranda, Edif. Caracas Palace, Of. 5B','+58 414-555-0106','584145550106','https://www.example.com/belleza-divina','destacado',60,4.9,640,2019,'Lun–Sáb 9:00–19:00',false,array['uñas','cabello','cejas','depilación','estética'],'#EC4899'),
  ('veterinaria-san-marcos','Clínica Veterinaria San Marcos','Servicio veterinario 24 horas','Urgencias 24/7 en Barcelona: consulta, cirugía, vacunas, laboratorio y hospitalización. Farmacia propia.','salud','Anzoátegui','Barcelona','Centro','Av. La Paz entre Delicias y 5 de Julio','+58 424-555-0107','584245550107','https://www.example.com/vet-sanmarcos','destacado',58,4.7,512,2011,'Lun–Dom · 24 horas',true,array['veterinaria','urgencias','cirugía','vacunas','mascotas'],'#10B981'),
  ('abasto-dona-carmen','Abasto Doña Carmen','Aquí compras víveres y artículos de primera necesidad','Bodegón de barrio en Barquisimeto: víveres, huevos, quesos, embutidos y combos familiares. Delivery en bicicleta.','mercado','Lara','Barquisimeto','Centro','Carrera 19 entre calles 25 y 26','+58 251-555-0108','582515550108','https://www.example.com/abasto-carmen','basico',10,4.4,238,2004,'Lun–Sáb 7:00–19:00 · Dom 8:00–14:00',false,array['víveres','bodegón','combos familiares','delivery'],'#84CC16'),
  ('repuestos-el-chamo','Repuestos El Chamo','Aquí compras repuestos de motos y carros','Repuestos originales y alternativos: frenos, suspensión, carburadores, aceite y filtros. Despacho nacional.','repuestos','Zulia','Maracaibo','Centro','Calle 95 (Dr. Portillo) con Av. 4','+58 261-555-0109','582615550109','https://www.example.com/repuestos-el-chamo','basico',8,4.5,389,2007,'Lun–Sáb 8:00–18:00',false,array['repuestos','motos','frenos','suspensión','carburadores'],'#F97316'),
  ('richard-perez-electricista','Richard Pérez — Electricista Certificado','Servicio de electricidad residencial y comercial','Instalaciones, tableros, alumbrado y mantenimiento preventivo en Mérida. 12 años de oficio, factura legal y garantía.','servicios','Mérida','Mérida','Centro','Sector La Parroquia, calle 24','+58 274-555-0110','582745550110','https://www.example.com/richard-electricista','basico',6,4.8,167,2013,'Lun–Sáb 8:00–17:30',true,array['electricista','instalaciones','tableros','mantenimiento'],'#EAB308'),
  ('libreria-el-pensamiento','Librería El Pensamiento','Aquí compras libros, útiles y papelería','9.000 títulos en catálogo: literatura venezolana, textos universitarios y útiles escolares. Entregas en San Cristóbal.','otros','Táchira','San Cristóbal','Barrio Obrero','Av. 19 de Abril con carrera 6','+58 276-555-0111','582765550111','https://www.example.com/libreria-pensamiento','basico',5,4.6,203,1998,'Lun–Vie 8:00–18:00 · Sáb 9:00–13:00',false,array['libros','útiles escolares','papelería','literatura'],'#8B5CF6'),
  ('campo-y-hogar','Campo & Hogar Agrotienda','Aquí compras agroquímicos y artículos de campo','Fertilizantes, semillas, herramientas y alimento para animales en Puerto La Cruz. Entregas en la zona norte de Anzoátegui.','mercado','Anzoátegui','Puerto La Cruz','Centro','Av. Intercomunal Jorge Rodríguez, Sector Los Pijiguaos, Local 7','+58 281-555-0112','582815550112','https://www.example.com/campo-hogar','basico',4,4.3,121,2012,'Lun–Sáb 7:30–18:00',false,array['agropecuaria','fertilizantes','semillas','herramientas'],'#22C55E'),
  ('outlet-calzado-y-mas','Outlet Calzado y Más','Aquí compras calzado y ropa de marcas en oferta','Descuentos de hasta 60%: zapatos deportivos, formales y casuales, ropa infantil y bolsos. Apartados contra pago móvil.','ropa','Anzoátegui','Lechería','Diego Bautista Urbaneja','Av. Diego Bautista Urbaneja, CC. Plaza Mayor, Local 21','+58 281-555-0113','582815550113','https://www.example.com/outlet-calzado','basico',3,4.2,287,2017,'Lun–Dom 10:00–20:00',false,array['outlet','calzado','ofertas','ropa infantil','bolsos'],'#F43F5E'),
  ('limpieza-express-del-hogar','Limpieza Express del Hogar','Servicio de limpieza profesional del hogar y oficinas','Limpieza profunda, post-construcción y mantenimiento periódico en Valencia y San Diego. Personal uniformado y asegurado.','servicios','Carabobo','Valencia','San Diego','Av. Principal de San Diego, Quinta Las Palmas','+58 412-555-0114','584125550114','https://www.example.com/limpieza-express','basico',2,4.5,145,2020,'Lun–Sáb 7:00–17:00',false,array['limpieza','doméstica','oficinas','limpieza profunda'],'#0EA5E9')
on conflict (slug) do nothing;
