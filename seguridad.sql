-- Prueba de seguridad de la migración 0001. Se ejecuta en un Postgres local con stubs de Supabase.
\set ON_ERROR_STOP off
\pset pager off
create schema t; grant usage on schema t to public;
create table t.resultados(n serial, prueba text, ok boolean);
grant all on t.resultados to public; grant all on sequence t.resultados_n_seq to public;
create function t.check(prueba text, ok boolean) returns void language sql security definer as
$$ insert into t.resultados(prueba, ok) values (prueba, ok) $$;
grant execute on function t.check(text, boolean) to public;

-- Datos de arranque (como superusuario)
insert into auth.users(id) values ('00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000b2');
insert into public.staff(user_id) values ('00000000-0000-0000-0000-0000000000a1');
insert into public.categories(id, slug, name) values
  ('11111111-1111-1111-1111-111111111111','perfumeria','Perfumería'),
  ('22222222-2222-2222-2222-222222222222','oculta','Oculta');
update public.categories set active=false where slug='oculta';
insert into public.products(id, slug, name, category_id, price_cop, stock, active) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','activo','Activo','11111111-1111-1111-1111-111111111111',50000,3,true),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','borrador','Borrador','11111111-1111-1111-1111-111111111111',60000,3,false);
insert into public.product_images(product_id, path) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','p/a.jpg'),('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','p/b.jpg');

-- ===== ANÓNIMO =====
set role anon;
select t.check('anon ve solo productos activos', (select count(*) from public.products) = 1);
select t.check('anon ve solo categorías activas', (select count(*) from public.categories) = 1);
select t.check('anon ve solo fotos de productos activos', (select count(*) from public.product_images) = 1);
select t.check('anon NO ve staff', (select count(*) from public.staff) = 0);
do $$ begin insert into public.products(slug,name,category_id,price_cop) values ('x','x','11111111-1111-1111-1111-111111111111',10);
  perform t.check('anon NO inserta productos', false);
exception when others then perform t.check('anon NO inserta productos', true); end $$;
update public.products set price_cop = 1;
reset role;
select t.check('anon NO actualiza (0 filas)', (select price_cop from public.products where slug='activo') = 50000);

-- ===== USUARIO NORMAL (sin staff) =====
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000b2',false);
select t.check('no-staff NO ve borradores', (select count(*) from public.products) = 1);
do $$ begin insert into public.staff(user_id) values ('00000000-0000-0000-0000-0000000000b2');
  perform t.check('no-staff NO puede ascenderse', false);
exception when others then perform t.check('no-staff NO puede ascenderse', true); end $$;
do $$ begin insert into public.categories(slug,name) values ('hack','Hack');
  perform t.check('no-staff NO crea categorías', false);
exception when others then perform t.check('no-staff NO crea categorías', true); end $$;
do $$ begin insert into storage.objects(bucket_id,name) values ('product-images','x.jpg');
  perform t.check('no-staff NO sube fotos', false);
exception when others then perform t.check('no-staff NO sube fotos', true); end $$;
update public.products set price_cop = 1; delete from public.products;
reset role;
select t.check('no-staff NO modifica/borra productos', (select count(*) from public.products)=2 and (select price_cop from public.products where slug='activo')=50000);

-- ===== PERSONAL =====
set role authenticated; select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-0000000000a1',false);
select t.check('staff ve borradores y categorías ocultas', (select count(*) from public.products)=2 and (select count(*) from public.categories)=2);
select t.check('staff ve su fila', (select count(*) from public.staff)=1);
do $$ begin insert into public.products(slug,name,category_id,price_cop,offer_price_cop,stock,active) values ('nuevo','Nuevo','11111111-1111-1111-1111-111111111111',100000,80000,5,true);
  perform t.check('staff crea producto con oferta válida', true);
exception when others then perform t.check('staff crea producto con oferta válida', false); end $$;
do $$ begin insert into storage.objects(bucket_id,name) values ('product-images','ok.jpg');
  perform t.check('staff sube fotos', true);
exception when others then perform t.check('staff sube fotos', false); end $$;
do $$ begin update public.products set offer_price_cop = 100000 where slug='nuevo';
  perform t.check('rechaza oferta >= precio', false);
exception when check_violation then perform t.check('rechaza oferta >= precio', true); end $$;
do $$ begin update public.products set offer_ends_at = now(), offer_starts_at = now() + interval '1 day' where slug='nuevo';
  perform t.check('rechaza ventana invertida', false);
exception when check_violation then perform t.check('rechaza ventana invertida', true); end $$;
do $$ begin insert into public.products(slug,name,category_id,price_cop,offer_starts_at) values ('f','f','11111111-1111-1111-1111-111111111111',10,now());
  perform t.check('rechaza fechas de oferta sin precio de oferta', false);
exception when check_violation then perform t.check('rechaza fechas de oferta sin precio de oferta', true); end $$;
do $$ begin insert into public.products(slug,name,category_id,price_cop) values ('neg','n','11111111-1111-1111-1111-111111111111',-5);
  perform t.check('rechaza precio negativo', false);
exception when check_violation then perform t.check('rechaza precio negativo', true); end $$;
do $$ begin insert into public.products(slug,name,category_id,price_cop,stock) values ('neg2','n','11111111-1111-1111-1111-111111111111',5,-1);
  perform t.check('rechaza stock negativo', false);
exception when check_violation then perform t.check('rechaza stock negativo', true); end $$;
do $$ begin insert into public.products(slug,name,category_id,price_cop) values ('Slug Malo','n','11111111-1111-1111-1111-111111111111',5);
  perform t.check('rechaza slug inválido', false);
exception when check_violation then perform t.check('rechaza slug inválido', true); end $$;
do $$ begin delete from public.categories where slug='perfumeria';
  perform t.check('no borra categoría con productos', false);
exception when foreign_key_violation then perform t.check('no borra categoría con productos', true); end $$;
do $$ begin insert into public.staff(user_id) values ('00000000-0000-0000-0000-0000000000b2');
  perform t.check('ni el staff puede crear más staff desde la app', false);
exception when others then perform t.check('ni el staff puede crear más staff desde la app', true); end $$;
reset role;

select case when ok then 'OK   ' else 'FALLA' end as estado, prueba from t.resultados order by n;
select count(*) filter (where not ok) as fallas, count(*) as total from t.resultados;
