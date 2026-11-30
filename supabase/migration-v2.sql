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
