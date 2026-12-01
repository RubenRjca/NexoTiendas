-- ── v7 (aditiva): avisos de plataforma (campanita → pestaña "Nexo Tiendas") ──
-- Solo crea tabla/índice/policy nueva. No toca nada existente.
create table if not exists public.platform_announcements (
  id           uuid primary key default gen_random_uuid(),
  audience     text not null default 'all' check (audience in ('all', 'users', 'aliados')),
  title        text not null check (char_length(title) between 1 and 140),
  body         text not null default '' check (char_length(body) <= 320),
  link         text not null default '/' check (char_length(link) <= 300),
  published_at timestamptz not null default now(),
  expires_at   timestamptz
);
create index if not exists platform_announcements_pub_idx on public.platform_announcements (published_at desc);

alter table public.platform_announcements enable row level security;
drop policy if exists "avisos plataforma: lectura pública" on public.platform_announcements;
create policy "avisos plataforma: lectura pública" on public.platform_announcements
  for select using (expires_at is null or expires_at > now());
-- Sin policies de escritura para anon/authenticated: solo el servidor (service role) publica.

-- Semilla inicial (idempotente: solo si la tabla está vacía)
insert into public.platform_announcements (audience, title, body, link)
select * from (values
  ('all',    'Llega la nueva bandeja de notificaciones 🎉', 'Ahora la campanita reúne los avisos oficiales de Nexo Tiendas y las novedades de las tiendas que sigues: ofertas, cupones, empleos y sorteos.', '/'),
  ('aliados','Aliados: mantengan su ficha al día', 'Horario, fotos y ofertas actualizados = más visitas y más ventas. Publica promociones y sorteos para que tus seguidores se enteren al instante.', '/publicar'),
  ('users',  'Sigue a tus tiendas favoritas',      'Con el botón Seguir recibes avisos de ofertas, cupones y sorteos apenas se publiquen. Encuentra tus tiendas en Explorar y toca el ícono de campana.', '/')
) as v(audience, title, body, link)
where not exists (select 1 from public.platform_announcements);
