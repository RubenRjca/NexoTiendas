-- ════════════════════════════════════════════════════════════════
--  v9 (aditiva): Mini Tienditas — pedidos desde la paginita + QR
--  mini_orders: + state (por_confirmar / pendiente_entrega / entregado /
--  cancelado), + origin (vendedor / cliente), + note.
--  mini_stores: + whatsapp (contacto para pedidos por chat).
--  Las órdenes existentes quedan como 'entregado' (ya entregadas y fiadas).
-- ════════════════════════════════════════════════════════════════
alter table public.mini_orders
  add column if not exists state text not null default 'entregado'
    check (state in ('por_confirmar', 'pendiente_entrega', 'entregado', 'cancelado')),
  add column if not exists origin text not null default 'vendedor'
    check (origin in ('vendedor', 'cliente')),
  add column if not exists note text not null default '' check (char_length(note) <= 200);

create index if not exists mini_orders_store_state_idx on public.mini_orders (store_id, state, created_at desc);

alter table public.mini_stores
  add column if not exists whatsapp text not null default '' check (char_length(whatsapp) <= 20);
