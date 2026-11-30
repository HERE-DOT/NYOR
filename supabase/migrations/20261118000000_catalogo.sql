-- NYOR · Migración 0001 · Catálogo (categorías, productos, fotos) + acceso del personal
-- Proyecto Supabase EXCLUSIVO de NYOR. Ejecutar completo en: Supabase → SQL Editor.
-- Seguridad: RLS activado en todas las tablas; el público solo LEE lo activo; solo el personal
-- (tabla staff) escribe. No existen columnas de costos ni márgenes en esta fase.

-- ───────────── Personal con acceso al panel ─────────────
create table public.staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;

-- SECURITY DEFINER para poder consultar staff dentro de las políticas sin abrir la tabla.
create function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()))
$$;
revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

-- Cada persona solo ve su propia fila. NO hay políticas de insert/update/delete:
-- nadie puede ascenderse a administrador desde la app (solo desde el SQL Editor).
create policy staff_select_propio on public.staff
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ───────────── updated_at automático ─────────────
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

-- ───────────── Categorías ─────────────
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  name       text not null check (length(btrim(name)) between 1 and 60),
  sort_order integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.categories enable row level security;
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

create policy categories_select on public.categories
  for select to anon, authenticated
  using (active or public.is_staff());
create policy categories_insert on public.categories
  for insert to authenticated with check (public.is_staff());
create policy categories_update on public.categories
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy categories_delete on public.categories
  for delete to authenticated using (public.is_staff());

-- ───────────── Productos ─────────────
-- Precios en pesos colombianos ENTEROS (bigint). La oferta solo aplica dentro de su ventana de fechas.
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 120),
  name             text not null check (length(btrim(name)) between 1 and 120),
  brand            text check (brand is null or length(btrim(brand)) between 1 and 60),
  description      text check (description is null or length(description) <= 4000),
  category_id      uuid not null references public.categories (id) on delete restrict,
  price_cop        bigint not null check (price_cop > 0 and price_cop <= 100000000),
  offer_price_cop  bigint,
  offer_starts_at  timestamptz,
  offer_ends_at    timestamptz,
  stock            integer not null default 0 check (stock >= 0 and stock <= 100000),
  active           boolean not null default false,
  featured         boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint products_oferta_valida
    check (offer_price_cop is null or (offer_price_cop > 0 and offer_price_cop < price_cop)),
  constraint products_ventana_valida
    check (offer_starts_at is null or offer_ends_at is null or offer_ends_at > offer_starts_at),
  constraint products_fechas_sin_oferta
    check (offer_price_cop is not null or (offer_starts_at is null and offer_ends_at is null))
);
create index products_category_idx on public.products (category_id);
create index products_active_created_idx on public.products (active, created_at desc);
create index products_offer_idx on public.products (offer_price_cop) where offer_price_cop is not null;
alter table public.products enable row level security;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create policy products_select on public.products
  for select to anon, authenticated
  using (active or public.is_staff());
create policy products_insert on public.products
  for insert to authenticated with check (public.is_staff());
create policy products_update on public.products
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy products_delete on public.products
  for delete to authenticated using (public.is_staff());

-- ───────────── Fotos de producto ─────────────
create table public.product_images (
  id         uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path       text not null unique check (length(path) between 1 and 300),
  position   integer not null default 0,
  alt        text check (alt is null or length(alt) <= 200),
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, position);
alter table public.product_images enable row level security;

create policy product_images_select on public.product_images
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id and (p.active or public.is_staff())
    )
  );
create policy product_images_insert on public.product_images
  for insert to authenticated with check (public.is_staff());
create policy product_images_update on public.product_images
  for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy product_images_delete on public.product_images
  for delete to authenticated using (public.is_staff());

-- ───────────── Almacenamiento de fotos ─────────────
-- Bucket público de LECTURA (las fotos de un catálogo son públicas); escribir solo el personal.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy product_images_storage_select on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and public.is_staff());
create policy product_images_storage_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_staff());
create policy product_images_storage_update on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_staff())
  with check (bucket_id = 'product-images' and public.is_staff());
create policy product_images_storage_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_staff());
