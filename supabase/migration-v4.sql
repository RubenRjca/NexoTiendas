-- ════════════════════════════════════════════════════════════════
--  NEXO TIENDAS · Migración v4 — Hispanoamérica + Geo + Cupones + Cobros
--  Aditiva: NO borra ni altera datos existentes. Aplicar con service role.
-- ════════════════════════════════════════════════════════════════

-- ── 1) Geolocalización y moneda ────────────────────────────────
alter table public.stores
  add column if not exists country_code text not null default 'VE'
    check (country_code ~ '^[A-Z]{2}$'),
  add column if not exists currency text not null default 'VES'
    check (char_length(currency) between 3 and 8),
  add column if not exists lat numeric(9, 6),
  add column if not exists lng numeric(9, 6);
create index if not exists stores_country_idx on public.stores (country_code);
create index if not exists stores_coords_idx on public.stores (lat, lng) where lat is not null and lng is not null;
update public.stores set currency = 'VES' where country_code = 'VE' and currency is null;

alter table public.leads
  add column if not exists country_code text not null default 'VE'
    check (country_code ~ '^[A-Z]{2}$');
create index if not exists leads_country_idx on public.leads (country_code);

-- ── 2) Cupones digitales canjeables en comercio ────────────────
create table if not exists public.store_coupons (
  id             uuid primary key default gen_random_uuid(),
  store_slug     text not null references public.stores (slug) on delete cascade,
  type           text not null check (type in ('discount_percent', 'free_product', 'free_service')),
  title          text not null check (char_length(title) between 4 and 120),
  conditions     text check (conditions is null or char_length(conditions) <= 280),
  /** Solo para discount_percent: 1–90 */
  percent        integer check (percent is null or (percent between 1 and 90)),
  stock_mode     text not null default 'unlimited' check (stock_mode in ('unlimited', 'limited')),
  stock_total    integer check (stock_total is null or (stock_total between 1 and 100000)),
  claimed_count  integer not null default 0 check (claimed_count >= 0),
  redeemed_count integer not null default 0 check (redeemed_count >= 0),
  active         boolean not null default true,
  expires_at     timestamptz not null,
  created_at     timestamptz not null default now(),
  constraint coupons_limited_stock_chk check (stock_mode <> 'limited' or stock_total is not null)
);
create index if not exists store_coupons_store_idx on public.store_coupons (store_slug);
create index if not exists store_coupons_live_idx on public.store_coupons (active, expires_at) where active;
alter table public.store_coupons enable row level security;
-- Lectura pública ÚNICAMENTE de cupones vigentes (para filtro "Con cupones activos" y ficha).
-- Sin políticas de escritura: altas/edición solo con service role (servidor).
drop policy if exists "public read active coupons" on public.store_coupons;
create policy "public read active coupons" on public.store_coupons
  for select to anon, authenticated
  using (active = true and expires_at > now());

create table if not exists public.coupon_redemptions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references public.store_coupons (id) on delete cascade,
  code        text not null unique check (code ~ '^NX-[A-Z0-9]{6,12}$'),
  status      text not null default 'claimed' check (status in ('claimed', 'redeemed', 'expired')),
  redeemed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id);
create index if not exists coupon_redemptions_code_idx on public.coupon_redemptions (code);
alter table public.coupon_redemptions enable row level security;
-- Sin políticas públicas: canje solo vía API (service role) con código único.

-- Canje atómico de cupo: descuenta claimed_count con bloqueo de fila;
-- si el límite se alcanza, el cupón se desactiva solo. Retorna el cupón.
create or replace function public.claim_coupon(p_coupon_id uuid, p_code text)
returns public.store_coupons
language plpgsql security definer set search_path = public as $$
declare
  v_coupon public.store_coupons%rowtype;
begin
  select * into v_coupon from public.store_coupons where id = p_coupon_id for update;
  if not found then
    raise exception 'coupon_not_found';
  end if;
  if not v_coupon.active then
    raise exception 'coupon_inactive';
  end if;
  if v_coupon.expires_at <= now() then
    raise exception 'coupon_expired';
  end if;
  if v_coupon.stock_mode = 'limited' and v_coupon.claimed_count >= coalesce(v_coupon.stock_total, 0) then
    raise exception 'coupon_depleted';
  end if;

  update public.store_coupons
     set claimed_count = claimed_count + 1,
         active = case
                    when stock_mode = 'limited' and claimed_count + 1 >= coalesce(stock_total, 2147483647) then false
                    else active
                  end
   where id = p_coupon_id
  returning * into v_coupon;

  insert into public.coupon_redemptions (coupon_id, code) values (p_coupon_id, p_code);
  return v_coupon;
end $$;

-- ── 3) Cobros de planes (USD/cripto) — envíos manuales + NOWPayments ──
create table if not exists public.payment_submissions (
  id             uuid primary key default gen_random_uuid(),
  store_slug     text references public.stores (slug) on delete set null,
  business_name  text check (business_name is null or char_length(business_name) between 3 and 120),
  plan           text not null check (plan in ('basico', 'destacado', 'vip')),
  amount_usd     numeric(10, 2) not null check (amount_usd > 0 and amount_usd <= 100000),
  method         text not null check (method in ('nowpayments', 'usdt', 'binance_pay', 'airtm', 'uglycash', 'pago_movil', 'card_link', 'otro')),
  reference      text not null check (char_length(reference) between 4 and 120),
  payer_contact  text check (payer_contact is null or char_length(payer_contact) <= 120),
  note           text check (note is null or char_length(note) <= 400),
  status         text not null default 'pending_review'
                 check (status in ('pending_review', 'approved', 'rejected', 'confirmed')),
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz,
  constraint payment_submissions_target_chk check (store_slug is not null or business_name is not null)
);
create index if not exists payment_submissions_status_idx on public.payment_submissions (status, created_at desc);
create index if not exists payment_submissions_slug_idx on public.payment_submissions (store_slug) where store_slug is not null;
alter table public.payment_submissions enable row level security;
-- Sin políticas públicas: submit vía API (server) con service role; aprobación solo en /admin.

-- ── 4) Coherencia: país por defecto para tiendas existentes ────
update public.stores set country_code = 'VE' where country_code is null;

create or replace function public.increment_coupon_redeemed(p_coupon_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.store_coupons set redeemed_count = redeemed_count + 1 where id = p_coupon_id;
$$;

