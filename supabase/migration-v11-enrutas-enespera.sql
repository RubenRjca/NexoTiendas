-- ════════════════════════════════════════════════════════════════
-- v11 — Encargos en espera de stock + Rutas Programadas por el vendedor
-- Aditiva, no rompe v8/v9/v10.
-- ════════════════════════════════════════════════════════════════

-- 1) Encargos anticipados (cliente pide un agotado): nuevo estado
alter table public.mini_orders drop constraint if exists mini_orders_state_check;
alter table public.mini_orders add constraint mini_orders_state_check
  check (state in ('por_confirmar', 'pendiente_entrega', 'entregado', 'cancelado', 'en_espera_stock'));
comment on column public.mini_orders.state is 'por_confirmar · pendiente_entrega · entregado · cancelado · en_espera_stock (encargo comprometido con el cliente; al reponer stock se asigna por orden cronológico de llegada)';

-- Índice para asignación cronológica de encargos por tienda
create index if not exists mini_orders_store_state_created_idx on public.mini_orders (store_id, state, created_at);

-- 2) Rutas Programadas editables por el vendedor (texto libre, ej. "Mañana jueves: recorrido por El Centro y La Manga")
alter table public.mini_stores add column if not exists routes_text text not null default '';
alter table public.mini_stores drop constraint if exists mini_stores_routes_text_check;
alter table public.mini_stores add constraint mini_stores_routes_text_check check (char_length(routes_text) <= 300);
comment on column public.mini_stores.routes_text is 'Bloque "Rutas Programadas" visible en la paginita pública (texto libre editable por el vendedor)';
