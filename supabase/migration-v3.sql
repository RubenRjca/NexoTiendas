-- ═══════════════════════════════════════════════════════════════
-- NEXO TIENDAS v3 — Blindaje anti-fraude, niveles de verificación,
-- reportes ciudadanos y suspensión automática.
-- Aditiva y no destructiva. Segura de aplicar sobre v1+v2.
-- ═══════════════════════════════════════════════════════════════

-- ── 1) Tiendas: estado operativo + nivel de confianza ───────────
alter table public.stores
  add column if not exists status text not null default 'active'
    check (status in ('active', 'pending_review', 'suspended')),
  add column if not exists verification_tier text not null default 'none'
    check (verification_tier in ('none', 'verified', 'physical')),
  add column if not exists suspended_at timestamptz,
  add column if not exists suspended_reason text;

-- Backfill: las verificadas actuales pasan a sello 'verified'
update public.stores set verification_tier = 'verified' where verified = true and verification_tier = 'none';
-- La panadería semilla demuestra el sello dorado (física auditada)
update public.stores set verification_tier = 'physical' where slug = 'panaderia-la-espiga-dorada';
-- Coherencia active ↔ status para filas antiguas
update public.stores set status = 'suspended' where active = false and status = 'active';

create index if not exists stores_status_idx on public.stores (status);
create index if not exists stores_verification_tier_idx on public.stores (verification_tier);

-- ── 2) Solicitudes ("Publicar mi tienda"): revisión obligatoria ──
alter table public.leads
  add column if not exists status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected'));
create index if not exists leads_status_created_idx on public.leads (status, created_at desc);

-- ── 3) Vacantes: permitir estado 'suspended' ────────────────────
alter table public.job_postings drop constraint if exists job_postings_status_check;
alter table public.job_postings
  add constraint job_postings_status_check check (status in ('active', 'closed', 'suspended'));

-- ── 4) Reportes de fraude ───────────────────────────────────────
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
-- Un mismo reportero (huella hasheada) no puede inflar el contador: 1 reporte por objetivo
create unique index if not exists fraud_reports_one_per_reporter
  on public.fraud_reports (target_type, coalesce(target_store_slug, ''), coalesce(target_job_id::text, ''), reporter_key);

alter table public.fraud_reports enable row level security;
-- Sin políticas públicas: nadie lee ni escribe desde la anon key.
-- El servidor (service role) inserta; la administración lee vía /api/admin/*.

-- ── 5) Alertas prioritarias para /admin ─────────────────────────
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
-- Sin políticas públicas.

-- ── 6) Suspensión automática a los 3 reportes distintos ─────────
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

-- ── 7) Reconciliación de verificación (verified ↔ tier) ─────────
update public.stores
  set verified = (verification_tier <> 'none')
  where verified is distinct from (verification_tier <> 'none');

-- ── Verificación post-migración (ejecutar y revisar) ────────────
-- select status, count(*) from public.stores group by status;
-- select verification_tier, count(*) from public.stores group by verification_tier;
-- select tablename from pg_tables where schemaname='public' and tablename in ('fraud_reports','fraud_alerts');
-- select relname, relrowsecurity from pg_class where relname in ('fraud_reports','fraud_alerts','stores','leads','job_postings');
