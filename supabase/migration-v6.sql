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
