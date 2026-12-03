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

-- ═══════════════════════════════════════════════════════════════
-- NEXO TIENDAS v2 — Migración aditiva (no destructiva)
-- Verificación de tiendas, origen de afiliación, redes sociales,
-- galería con límite por plan, seguidores, anuncios, notificaciones,
-- vacantes con caducidad y suscripciones Web Push.
-- ═══════════════════════════════════════════════════════════════

-- ── Tiendas: validación, origen y redes ───────────────────────
alter table public.stores
  add column if not exists verified_at timestamptz,
  add column if not exists origin_type text not null default 'app_direct'
    check (origin_type in ('web_client', 'app_direct')),
  add column if not exists instagram text,
  add column if not exists tiktok text,
  add column if not exists facebook text;

-- Coherencia: las tiendas ya verificadas reciben fecha de verificación
update public.stores set verified_at = created_at where verified = true and verified_at is null;

-- ── Leads: origen de afiliación ───────────────────────────────
alter table public.leads
  add column if not exists origin_type text not null default 'app_direct'
    check (origin_type in ('web_client', 'app_direct'));

-- ── Galería de fotos destacadas (límite estricto por plan) ────
create table if not exists public.store_photos (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.stores (id) on delete cascade,
  url         text not null check (char_length(url) between 1 and 500 and (url ~* '^https?://' or url ~ '^/[A-Za-z0-9_./-]*$')),
  alt         text not null default '' check (char_length(alt) <= 160),
  sort_order  integer not null default 0 check (sort_order between 0 and 99),
  created_at  timestamptz not null default now()
);
create index if not exists store_photos_store_id_idx on public.store_photos (store_id);

-- Respaldo a nivel BD del límite por plan (la API lo valida primero)
create or replace function public.enforce_photo_plan_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  max_photos integer;
  current_count integer;
  store_plan text;
begin
  select plan into store_plan from public.stores where id = new.store_id;
  if store_plan is null then
    raise exception 'Tienda inexistente';
  end if;
  max_photos := case store_plan when 'vip' then 12 when 'destacado' then 5 else 2 end;
  select count(*) into current_count from public.store_photos where store_id = new.store_id;
  if current_count >= max_photos then
    raise exception 'Límite de fotos del plan % (% fotos) alcanzado', store_plan, max_photos;
  end if;
  return new;
end $$;

drop trigger if exists store_photos_plan_limit on public.store_photos;
create trigger store_photos_plan_limit before insert on public.store_photos
for each row execute function public.enforce_photo_plan_limit();

alter table public.store_photos enable row level security;
drop policy if exists "store_photos lectura pública" on public.store_photos;
create policy "store_photos lectura pública" on public.store_photos for select using (true);

-- ── Seguidores de negocios ─────────────────────────────────────
create table if not exists public.store_followers (
  user_id    uuid not null references auth.users (id) on delete cascade,
  store_slug text not null references public.stores (slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, store_slug)
);
create index if not exists store_followers_slug_idx on public.store_followers (store_slug);

alter table public.store_followers enable row level security;
drop policy if exists "seguidores propios: leer" on public.store_followers;
create policy "seguidores propios: leer" on public.store_followers
  for select using (auth.uid() = user_id);
drop policy if exists "seguidores propios: insertar" on public.store_followers;
create policy "seguidores propios: insertar" on public.store_followers
  for insert with check (auth.uid() = user_id);
drop policy if exists "seguidores propios: borrar" on public.store_followers;
create policy "seguidores propios: borrar" on public.store_followers
  for delete using (auth.uid() = user_id);

-- Contador público agregado (sin exponer user_id)
create or replace view public.store_follower_counts as
  select store_slug, count(*)::integer as followers
  from public.store_followers group by store_slug;

-- ── Anuncios: promociones / sorteos de premios ─────────────────
create table if not exists public.store_announcements (
  id           uuid primary key default gen_random_uuid(),
  store_slug   text not null references public.stores (slug) on delete cascade,
  type         text not null check (type in ('promo', 'prize')),
  title        text not null check (char_length(title) between 6 and 120),
  description  text not null check (char_length(description) between 12 and 500),
  image_url    text check (image_url is null or (char_length(image_url) <= 400 and (image_url ~* '^https?://' or image_url ~ '^/[A-Za-z0-9_./-]*$'))),
  published_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  created_at   timestamptz not null default now(),
  constraint announcements_vigente check (expires_at > published_at)
);
create index if not exists store_announcements_expires_idx on public.store_announcements (expires_at);
create index if not exists store_announcements_store_idx   on public.store_announcements (store_slug);

alter table public.store_announcements enable row level security;
drop policy if exists "announcements vigentes: lectura pública" on public.store_announcements;
create policy "announcements vigentes: lectura pública" on public.store_announcements
  for select using (expires_at > now());
-- Sin policies de escritura: solo el servidor (service role) publica/borra.

-- ── Notificaciones in-app por usuario ─────────────────────────
create table if not exists public.user_notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null default 'announcement' check (kind in ('announcement', 'system')),
  title       text not null check (char_length(title) between 1 and 140),
  body        text not null default '' check (char_length(body) <= 300),
  link        text not null default '/' check (char_length(link) <= 300),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists user_notifications_user_idx   on public.user_notifications (user_id, created_at desc);
create index if not exists user_notifications_unread_idx on public.user_notifications (user_id) where read_at is null;

alter table public.user_notifications enable row level security;
drop policy if exists "notificaciones propias: leer" on public.user_notifications;
create policy "notificaciones propias: leer" on public.user_notifications
  for select using (auth.uid() = user_id);
drop policy if exists "notificaciones propias: actualizar" on public.user_notifications;
create policy "notificaciones propias: actualizar" on public.user_notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Sin policy de insert/delete para anon/authenticated: solo el servidor crea.

-- ── Vacantes con caducidad obligatoria ─────────────────────────
create table if not exists public.job_postings (
  id           uuid primary key default gen_random_uuid(),
  store_slug   text not null references public.stores (slug) on delete cascade,
  title        text not null check (char_length(title) between 6 and 120),
  description  text not null check (char_length(description) between 20 and 600),
  jornada      text not null check (jornada in ('tiempo_completo', 'tiempo_parcial', 'por_jornada', 'pasantia')),
  category     text not null default 'general' check (char_length(category) <= 60),
  state        text not null check (char_length(state) <= 60),
  city         text not null check (char_length(city) <= 80),
  salary       text check (salary is null or char_length(salary) <= 80),
  status       text not null default 'active' check (status in ('active', 'closed')),
  published_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  closed_at    timestamptz,
  created_at   timestamptz not null default now(),
  constraint jobs_vigente check (expires_at > published_at)
);
create index if not exists job_postings_active_idx on public.job_postings (status, expires_at);
create index if not exists job_postings_state_idx  on public.job_postings (state, city);
create index if not exists job_postings_store_idx  on public.job_postings (store_slug);

alter table public.job_postings enable row level security;
drop policy if exists "vacantes vigentes: lectura pública" on public.job_postings;
create policy "vacantes vigentes: lectura pública" on public.job_postings
  for select using (status = 'active' and expires_at > now());
-- Sin policies de escritura: solo el servidor (service role) publica/cierra.

-- ── Suscripciones Web Push (opcional, por usuario) ────────────
create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  endpoint   text unique not null check (char_length(endpoint) <= 500 and endpoint ~* '^https://'),
  p256dh     text not null check (char_length(p256dh) <= 200),
  auth       text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push propias: leer" on public.push_subscriptions;
create policy "push propias: leer" on public.push_subscriptions
  for select using (auth.uid() = user_id);
drop policy if exists "push propias: insertar" on public.push_subscriptions;
create policy "push propias: insertar" on public.push_subscriptions
  for insert with check (auth.uid() = user_id);
drop policy if exists "push propias: borrar" on public.push_subscriptions;
create policy "push propias: borrar" on public.push_subscriptions
  for delete using (auth.uid() = user_id);


-- ═══════════════════════════════════════════════════════════════
-- NEXO TIENDAS v3 — Blindaje anti-fraude (ver supabase/migration-v3.sql)
-- ═══════════════════════════════════════════════════════════════

-- ── Tiendas: estado operativo + nivel de confianza ───────────
alter table public.stores
  add column if not exists status text not null default 'active'
    check (status in ('active', 'pending_review', 'suspended')),
  add column if not exists verification_tier text not null default 'none'
    check (verification_tier in ('none', 'verified', 'physical')),
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text;

update public.stores set verification_tier = 'verified' where verified = true and verification_tier = 'none';
update public.stores set verification_tier = 'physical' where slug = 'panaderia-la-espiga-dorada';
update public.stores set status = 'suspended' where active = false and status = 'active';

create index if not exists stores_status_idx on public.stores (status);
create index if not exists stores_verification_tier_idx on public.stores (verification_tier);

-- ── Solicitudes: revisión obligatoria ─────────────────────────
alter table public.leads
  add column if not exists status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected'));
create index if not exists leads_status_created_idx on public.leads (status, created_at desc);

-- ── Vacantes: estado suspended ────────────────────────────────
alter table public.job_postings drop constraint if exists job_postings_status_check;
alter table public.job_postings
  add constraint job_postings_status_check check (status in ('active', 'closed', 'suspended'));

-- ── Reportes de fraude (sin políticas públicas) ───────────────
create table if not exists public.fraud_reports (
  id                uuid primary key default gen_random_uuid(),
  target_type       text not null check (target_type in ('store', 'job')),
  target_store_slug text references public.stores (slug) on delete cascade,
  target_job_id     uuid references public.job_postings (id) on delete cascade,
  reason            text not null check (reason in ('pago_adelantado', 'ficticia_suplantacion', 'vacante_falsa', 'otro')),
  comment           text check (comment is null or char_length(comment) <= 400),
  reporter_key      text not null check (char_length(reporter_key) between 8 and 64),
  resolved          boolean not null default false,
  created_at        timestamptz not null default now(),
  constraint fraud_reports_target_chk check (
    (target_type = 'store' and target_store_slug is not null and target_job_id is null) or
    (target_type = 'job'   and target_job_id is not null and target_store_slug is null)
  )
);
create index if not exists fraud_reports_store_idx on public.fraud_reports (target_store_slug) where target_store_slug is not null;
create index if not exists fraud_reports_job_idx  on public.fraud_reports (target_job_id)  where target_job_id is not null;
create unique index if not exists fraud_reports_one_per_reporter
  on public.fraud_reports (target_type, coalesce(target_store_slug, ''), coalesce(target_job_id::text, ''), reporter_key);
alter table public.fraud_reports enable row level security;

-- ── Alertas para /admin (sin políticas públicas) ──────────────
create table if not exists public.fraud_alerts (
  id                uuid primary key default gen_random_uuid(),
  severity          text not null default 'high' check (severity in ('high', 'medium')),
  title             text not null check (char_length(title) <= 160),
  detail            text not null default '' check (char_length(detail) <= 1000),
  target_type       text not null check (target_type in ('store', 'job')),
  target_store_slug text,
  target_job_id     uuid,
  resolved          boolean not null default false,
  created_at        timestamptz not null default now()
);
create index if not exists fraud_alerts_unresolved_idx on public.fraud_alerts (resolved, created_at desc);
alter table public.fraud_alerts enable row level security;

-- ── Suspensión automática a los 3 reportes distintos ──────────
create or replace function public.enforce_fraud_suspension() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_distintos integer;
  v_slug text;
  v_jid uuid;
begin
  if new.target_type = 'store' then
    select count(distinct reporter_key) into v_distintos
      from public.fraud_reports
      where target_type = 'store' and target_store_slug = new.target_store_slug and resolved = false;
    if v_distintos >= 3 then
      v_slug := new.target_store_slug;
      update public.stores s
        set status = 'suspended', active = false, suspended_at = now(), suspended_reason = 'fraud_reports'
        where s.slug = v_slug and s.status <> 'suspended';
      if found then
        insert into public.fraud_alerts (severity, title, detail, target_type, target_store_slug)
        select 'high',
               'Tienda suspendida automáticamente por reportes de fraude',
               format('La tienda "%s" acumuló 3 o más reportes distintos sin resolver y fue ocultada del catálogo público. Requiere revisión manual en /admin.', v_slug),
               'store', v_slug
        where not exists (
          select 1 from public.fraud_alerts a
          where a.target_type = 'store' and a.target_store_slug = v_slug and a.resolved = false
        );
      end if;
    end if;
  else
    select count(distinct reporter_key) into v_distintos
      from public.fraud_reports
      where target_type = 'job' and target_job_id = new.target_job_id and resolved = false;
    if v_distintos >= 3 then
      v_jid := new.target_job_id;
      update public.job_postings j
        set status = 'suspended'
        where j.id = v_jid and j.status <> 'suspended';
      if found then
        insert into public.fraud_alerts (severity, title, detail, target_type, target_job_id)
        select 'high',
               'Vacante suspendida automáticamente por reportes de fraude',
               format('La vacante %s acumuló 3 o más reportes distintos sin resolver y fue retirada de /trabajos. Requiere revisión manual en /admin.', v_jid),
               'job', v_jid
        where not exists (
          select 1 from public.fraud_alerts a
          where a.target_type = 'job' and a.target_job_id = v_jid and a.resolved = false
        );
      end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists fraud_reports_autosuspend on public.fraud_reports;
create trigger fraud_reports_autosuspend
after insert on public.fraud_reports
for each row execute function public.enforce_fraud_suspension();

-- ════════════════════════════════════════════════════════════════
--  v4 — Hispanoamérica + geolocalización + cupones + cobros (snapshot)
--  Espejo de supabase/migration-v4.sql (aditiva)
-- ════════════════════════════════════════════════════════════════
alter table public.stores
  add column if not exists country_code text not null default 'VE'
    check (country_code ~ '^[A-Z]{2}$'),
  add column if not exists currency text not null default 'VES',
  add column if not exists lat numeric(9, 6),
  add column if not exists lng numeric(9, 6);
create index if not exists stores_country_idx on public.stores (country_code);
create index if not exists stores_coords_idx on public.stores (lat, lng) where lat is not null and lng is not null;

alter table public.leads
  add column if not exists country_code text not null default 'VE';

create table if not exists public.store_coupons (
  id             uuid primary key default gen_random_uuid(),
  store_slug     text not null references public.stores (slug) on delete cascade,
  type           text not null check (type in ('discount_percent', 'free_product', 'free_service')),
  title          text not null,
  conditions     text,
  percent        integer,
  stock_mode     text not null default 'unlimited' check (stock_mode in ('unlimited', 'limited')),
  stock_total    integer,
  claimed_count  integer not null default 0,
  redeemed_count integer not null default 0,
  active         boolean not null default true,
  expires_at     timestamptz not null,
  created_at     timestamptz not null default now(),
  constraint coupons_limited_stock_chk check (stock_mode <> 'limited' or stock_total is not null)
);
create index if not exists store_coupons_store_idx on public.store_coupons (store_slug);
create index if not exists store_coupons_live_idx on public.store_coupons (active, expires_at) where active;
alter table public.store_coupons enable row level security;
create policy "public read active coupons" on public.store_coupons
  for select to anon, authenticated using (active = true and expires_at > now());

create table if not exists public.coupon_redemptions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references public.store_coupons (id) on delete cascade,
  code        text not null unique,
  status      text not null default 'claimed' check (status in ('claimed', 'redeemed', 'expired')),
  redeemed_at timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.coupon_redemptions enable row level security;

create or replace function public.claim_coupon(p_coupon_id uuid, p_code text)
returns public.store_coupons
language plpgsql security definer set search_path = public as $$
declare v_coupon public.store_coupons%rowtype;
begin
  select * into v_coupon from public.store_coupons where id = p_coupon_id for update;
  if not found then raise exception 'coupon_not_found'; end if;
  if not v_coupon.active then raise exception 'coupon_inactive'; end if;
  if v_coupon.expires_at <= now() then raise exception 'coupon_expired'; end if;
  if v_coupon.stock_mode = 'limited' and v_coupon.claimed_count >= coalesce(v_coupon.stock_total, 0) then
    raise exception 'coupon_depleted';
  end if;
  update public.store_coupons
     set claimed_count = claimed_count + 1,
         active = case when stock_mode = 'limited' and claimed_count + 1 >= coalesce(stock_total, 2147483647) then false else active end
   where id = p_coupon_id
  returning * into v_coupon;
  insert into public.coupon_redemptions (coupon_id, code) values (p_coupon_id, p_code);
  return v_coupon;
end $$;

create table if not exists public.payment_submissions (
  id             uuid primary key default gen_random_uuid(),
  store_slug     text references public.stores (slug) on delete set null,
  business_name  text,
  plan           text not null check (plan in ('basico', 'destacado', 'vip')),
  amount_usd     numeric(10, 2) not null,
  method         text not null check (method in ('nowpayments', 'usdt', 'binance_pay', 'airtm', 'uglycash', 'pago_movil', 'card_link', 'otro')),
  reference      text not null,
  payer_contact  text,
  note           text,
  status         text not null default 'pending_review'
                 check (status in ('pending_review', 'approved', 'rejected', 'confirmed')),
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz,
  constraint payment_submissions_target_chk check (store_slug is not null or business_name is not null)
);
alter table public.payment_submissions enable row level security;

create or replace function public.increment_coupon_redeemed(p_coupon_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.store_coupons set redeemed_count = redeemed_count + 1 where id = p_coupon_id;
$$;


-- ════════════════════════════════════════════════════════════
-- Nexo Tiendas v6 — Horario estructurado + modalidad de atención
-- 100% ADITIVO: no borra datos ni columnas. Idempotente.
-- ════════════════════════════════════════════════════════════

-- 1) Columnas nuevas en stores
alter table public.stores add column if not exists opening_hours jsonb;
alter table public.stores add column if not exists service_modes text[];
update public.stores set service_modes = array['physical']::text[] where service_modes is null;
alter table public.stores alter column service_modes set default array['physical']::text[];
alter table public.stores alter column service_modes set not null;

-- 2) Restricciones suaves (solo integridad de forma)
alter table public.stores drop constraint if exists stores_service_modes_check;
alter table public.stores add constraint stores_service_modes_check check (
  cardinality(service_modes) >= 1 and service_modes <@ array['physical','delivery','online']::text[]
);
alter table public.stores drop constraint if exists stores_opening_hours_check;
alter table public.stores add constraint stores_opening_hours_check check (
  opening_hours is null or jsonb_typeof(opening_hours) = 'array'
);

-- 3) Horarios realistas para las tiendas semilla (solo si están vacíos)
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"09:30","c":"19:30"},{"d":[0],"o":"11:00","c":"17:00"}]'::jsonb, service_modes = array['physical']::text[] where slug = 'viste-bien' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[0,1,2,3,4,5,6],"o":"06:00","c":"20:00"}]'::jsonb, service_modes = array['physical','delivery']::text[] where slug = 'panaderia-la-espiga-dorada' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"08:00","c":"18:00"}]'::jsonb, service_modes = array['physical','delivery']::text[] where slug = 'rapidito-encomiendas' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[0,1,2,3,4,5,6],"o":"08:00","c":"22:00"}]'::jsonb, service_modes = array['physical','delivery']::text[] where slug = 'sabores-de-mi-tierra' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"09:00","c":"18:00"},{"d":[0],"o":"10:00","c":"14:00"}]'::jsonb, service_modes = array['physical','delivery','online']::text[] where slug = 'tecnofix-valencia' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"09:00","c":"19:00"}]'::jsonb, service_modes = array['physical']::text[] where slug = 'belleza-divina' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[0,1,2,3,4,5,6],"o":"00:00","c":"23:59"}]'::jsonb, service_modes = array['physical','delivery']::text[] where slug = 'veterinaria-san-marcos' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"07:00","c":"19:00"},{"d":[0],"o":"08:00","c":"14:00"}]'::jsonb, service_modes = array['physical','delivery']::text[] where slug = 'abasto-dona-carmen' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"08:00","c":"18:00"}]'::jsonb, service_modes = array['physical','delivery']::text[] where slug = 'repuestos-el-chamo' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"08:00","c":"17:30"}]'::jsonb, service_modes = array['delivery','online']::text[] where slug = 'richard-perez-electricista' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5],"o":"08:00","c":"18:00"},{"d":[6],"o":"09:00","c":"13:00"}]'::jsonb, service_modes = array['physical','online']::text[] where slug = 'libreria-el-pensamiento' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"07:30","c":"18:00"}]'::jsonb, service_modes = array['physical']::text[] where slug = 'campo-y-hogar' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[0,1,2,3,4,5,6],"o":"10:00","c":"20:00"}]'::jsonb, service_modes = array['physical','online']::text[] where slug = 'outlet-calzado-y-mas' and opening_hours is null;
update public.stores set opening_hours = '[{"d":[1,2,3,4,5,6],"o":"07:00","c":"17:00"}]'::jsonb, service_modes = array['delivery','online']::text[] where slug = 'limpieza-express-del-hogar' and opening_hours is null;

-- 4) Comentarios de documentación
comment on column public.stores.opening_hours is 'v6: bloques [{d:[0-6] (0=domingo), o:HH:MM, c:HH:MM}] en hora local de la tienda';
comment on column public.stores.service_modes is 'v6: modalidades physical | delivery | online';
