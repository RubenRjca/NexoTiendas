-- ════════════════════════════════════════════════════════════════
--  v8 (aditiva): MINI TIENDITAS NEXOVIA — fiado y rutas semanales
--  Tablas: mini_stores, mini_products, mini_clients, mini_orders,
--          mini_payments, bcv_rates, mini_activity (auditoría)
--  NO toca ninguna tabla existente. RLS estricto: cada vendedor solo
--  ve/edita lo suyo. La consulta pública por código va vía API con
--  service role y solo expone un resumen sin teléfonos ni GPS.
-- ════════════════════════════════════════════════════════════════

-- ── Negocio (una Mini Tiendita por cuenta, v1) ───────────────────
create table if not exists public.mini_stores (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users (id) on delete cascade,
  slug          text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  name          text not null check (char_length(name) between 2 and 120),
  tagline       text not null default '' check (char_length(tagline) <= 160),
  description   text not null default '' check (char_length(description) <= 320),
  status        text not null default 'active' check (status in ('active', 'en_ruta', 'paused')),
  zones         text not null default '' check (char_length(zones) <= 300),
  route_days    text not null default '' check (char_length(route_days) <= 200),
  banner_color  text not null default '#f4b03e' check (char_length(banner_color) <= 20),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists mini_stores_owner_idx on public.mini_stores (owner_id);
create index if not exists mini_stores_status_idx on public.mini_stores (status);

-- ── Catálogo simple ──────────────────────────────────────────────
create table if not exists public.mini_products (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.mini_stores (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  price_usd   numeric(10,2) not null check (price_usd >= 0),
  unit        text not null default '' check (char_length(unit) <= 40),
  active      boolean not null default true,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists mini_products_store_idx on public.mini_products (store_id, position);

-- ── Clientes (fiado por casa) ────────────────────────────────────
create table if not exists public.mini_clients (
  id               uuid primary key default gen_random_uuid(),
  store_id         uuid not null references public.mini_stores (id) on delete cascade,
  code             text not null unique check (code ~ '^[A-Z0-9]{4,10}$'),
  name             text not null check (char_length(name) between 2 and 120),
  alias            text not null default '' check (char_length(alias) <= 60),
  phone            text not null default '' check (char_length(phone) <= 20),
  gps_lat          double precision,
  gps_lng          double precision,
  address_ref      text not null default '' check (char_length(address_ref) <= 200),
  zone             text not null default '' check (char_length(zone) <= 80),
  credit_limit_usd numeric(10,2) check (credit_limit_usd is null or credit_limit_usd >= 0),
  next_due         date,
  created_at       timestamptz not null default now()
);
create index if not exists mini_clients_store_idx on public.mini_clients (store_id);
create index if not exists mini_clients_code_idx on public.mini_clients (code);
create index if not exists mini_clients_store_zone_idx on public.mini_clients (store_id, zone);

-- ── Órdenes / entregas fiadas (ledger, append-only) ─────────────
create table if not exists public.mini_orders (
  id            uuid primary key default gen_random_uuid(),
  store_id      uuid not null references public.mini_stores (id) on delete cascade,
  client_id     uuid not null references public.mini_clients (id) on delete cascade,
  items         jsonb not null default '[]',
  items_summary text not null default '' check (char_length(items_summary) <= 300),
  total_usd     numeric(10,2) not null check (total_usd >= 0),
  bcv_rate      numeric(14,4) not null,
  freq          text not null default 'semanal' check (freq in ('semanal', 'quincenal', 'mensual', 'fecha_exacta')),
  due_date      date not null,
  voided        boolean not null default false,
  void_reason   text not null default '' check (char_length(void_reason) <= 200),
  voided_at     timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists mini_orders_client_idx on public.mini_orders (client_id, created_at desc);
create index if not exists mini_orders_store_due_idx on public.mini_orders (store_id, due_date);

-- ── Pagos y abonos (ledger, append-only) ────────────────────────
create table if not exists public.mini_payments (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.mini_stores (id) on delete cascade,
  client_id   uuid not null references public.mini_clients (id) on delete cascade,
  amount_usd  numeric(10,2) not null check (amount_usd > 0),
  bcv_rate    numeric(14,4) not null,
  kind        text not null default 'abono' check (kind in ('abono', 'completo')),
  note        text not null default '' check (char_length(note) <= 160),
  voided      boolean not null default false,
  void_reason text not null default '' check (char_length(void_reason) <= 200),
  voided_at   timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists mini_payments_client_idx on public.mini_payments (client_id, created_at desc);

-- ── Tasa BCV (cache diario; la fila más reciente manda) ──────────
create table if not exists public.bcv_rates (
  id            uuid primary key default gen_random_uuid(),
  rate          numeric(14,4) not null check (rate > 0),
  source        text not null default 'dolarapi' check (char_length(source) <= 40),
  official_date text not null default '' check (char_length(official_date) <= 20),
  fetched_at    timestamptz not null default now()
);
create index if not exists bcv_rates_fetched_idx on public.bcv_rates (fetched_at desc);

-- ── Auditoría append-only (anulaciones, respaldos, altas) ────────
create table if not exists public.mini_activity (
  id          uuid primary key default gen_random_uuid(),
  store_id    uuid not null references public.mini_stores (id) on delete cascade,
  kind        text not null check (kind in ('store', 'product', 'client', 'order', 'payment', 'void', 'backup', 'bcv')),
  summary     text not null default '' check (char_length(summary) <= 200),
  created_at  timestamptz not null default now()
);
create index if not exists mini_activity_store_idx on public.mini_activity (store_id, created_at desc);

-- ── RLS ───────────────────────────────────────────────────────────
alter table public.mini_stores   enable row level security;
alter table public.mini_products enable row level security;
alter table public.mini_clients  enable row level security;
alter table public.mini_orders   enable row level security;
alter table public.mini_payments enable row level security;
alter table public.bcv_rates     enable row level security;
alter table public.mini_activity enable row level security;

-- mini_stores: paginita pública lee; solo el dueño crea/edita la suya
drop policy if exists "mini_stores: lectura pública" on public.mini_stores;
create policy "mini_stores: lectura pública" on public.mini_stores
  for select using (true);
drop policy if exists "mini_stores: alta propia" on public.mini_stores;
create policy "mini_stores: alta propia" on public.mini_stores
  for insert with check (owner_id = auth.uid());
drop policy if exists "mini_stores: edición propia" on public.mini_stores;
create policy "mini_stores: edición propia" on public.mini_stores
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- mini_products: lectura pública de activos; dueño administra todo
drop policy if exists "mini_products: lectura pública activos" on public.mini_products;
create policy "mini_products: lectura pública activos" on public.mini_products
  for select using (
    active
    or exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid())
  );
drop policy if exists "mini_products: dueño administra" on public.mini_products;
create policy "mini_products: dueño administra" on public.mini_products
  for all
  using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));

-- mini_clients: SOLO el dueño (la consulta pública pasa por API/service role)
drop policy if exists "mini_clients: dueño lee" on public.mini_clients;
create policy "mini_clients: dueño lee" on public.mini_clients
  for select using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_clients: dueño escribe" on public.mini_clients;
create policy "mini_clients: dueño escribe" on public.mini_clients
  for insert with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_clients: dueño actualiza" on public.mini_clients;
create policy "mini_clients: dueño actualiza" on public.mini_clients
  for update using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_clients: dueño borra" on public.mini_clients;
create policy "mini_clients: dueño borra" on public.mini_clients
  for delete using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));

-- mini_orders: solo el dueño
drop policy if exists "mini_orders: dueño lee" on public.mini_orders;
create policy "mini_orders: dueño lee" on public.mini_orders
  for select using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_orders: dueño escribe" on public.mini_orders;
create policy "mini_orders: dueño escribe" on public.mini_orders
  for insert with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_orders: dueño actualiza" on public.mini_orders;
create policy "mini_orders: dueño actualiza" on public.mini_orders
  for update using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));

-- mini_payments: solo el dueño
drop policy if exists "mini_payments: dueño lee" on public.mini_payments;
create policy "mini_payments: dueño lee" on public.mini_payments
  for select using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_payments: dueño escribe" on public.mini_payments;
create policy "mini_payments: dueño escribe" on public.mini_payments
  for insert with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_payments: dueño actualiza" on public.mini_payments;
create policy "mini_payments: dueño actualiza" on public.mini_payments
  for update using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));

-- bcv_rates: lectura pública (la tasa es pública); escritura solo service role
drop policy if exists "bcv_rates: lectura pública" on public.bcv_rates;
create policy "bcv_rates: lectura pública" on public.bcv_rates
  for select using (true);

-- mini_activity: solo el dueño
drop policy if exists "mini_activity: dueño lee" on public.mini_activity;
create policy "mini_activity: dueño lee" on public.mini_activity
  for select using (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
drop policy if exists "mini_activity: dueño escribe" on public.mini_activity;
create policy "mini_activity: dueño escribe" on public.mini_activity
  for insert with check (exists (select 1 from public.mini_stores s where s.id = store_id and s.owner_id = auth.uid()));
