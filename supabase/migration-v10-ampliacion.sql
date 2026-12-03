-- ════════════════════════════════════════════════════════════════
-- v10 — Ampliación: prórrogas, clasificación/inventario y fallas
-- Aditiva, sin tocar v8/v9. Aplicada en producción vía conector.
-- ════════════════════════════════════════════════════════════════

-- 1) Prórrogas auditadas por cliente (mini_activity gana client_id)
alter table public.mini_activity add column if not exists client_id uuid null;
create index if not exists mini_activity_client_idx on public.mini_activity (client_id, kind, created_at desc);

-- 2) Clasificación de producto (protocolo por tipo/volumen) + inventario de ruta
alter table public.mini_products add column if not exists product_kind text not null default 'consumo';
alter table public.mini_products drop constraint if exists mini_products_product_kind_check;
alter table public.mini_products add constraint mini_products_product_kind_check
  check (product_kind in ('rotacion_rapida', 'consumo', 'alto_valor_hogar'));
alter table public.mini_products add column if not exists stock_qty integer null check (stock_qty is null or stock_qty >= 0);
comment on column public.mini_products.stock_qty is 'null = inventario no controlado (siempre disponible); 0 = agotado en ruta';

-- 3) Reportes de falla globales (RLS restrictiva: INSERT controlado, lectura solo service-role)
create table if not exists public.error_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  role text not null default 'visitante' check (role in ('visitante', 'cliente', 'cliente_mini', 'vendedor', 'comercio')),
  name text not null default '' check (char_length(name) <= 120),
  identifier text not null default '' check (char_length(identifier) <= 200),
  link text not null default '' check (char_length(link) <= 300),
  path text not null default '' check (char_length(path) <= 300),
  device text not null default '' check (char_length(device) <= 300),
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'nuevo' check (status in ('nuevo', 'revisado', 'resuelto')),
  admin_note text not null default '' check (char_length(admin_note) <= 500),
  updated_at timestamptz not null default now()
);
alter table public.error_reports enable row level security;
drop policy if exists error_reports_insert_controlado on public.error_reports;
create policy error_reports_insert_controlado on public.error_reports
  for insert to anon, authenticated
  with check (char_length(message) between 3 and 2000);
-- SIN políticas de SELECT/UPDATE para anon/authenticated: solo el Super-Admin
-- (API /api/admin/error-reports con service-role) puede leer/gestionar.
create index if not exists error_reports_status_idx on public.error_reports (status, created_at desc);
