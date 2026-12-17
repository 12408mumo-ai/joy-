-- RAFNA Investments website catalogue schema
-- Target: Supabase PostgreSQL
--
-- WARNING: this is an unverified draft proposal, not the confirmed schema for
-- the shared Supabase project or the separate admin application. DO NOT execute
-- it against that project until an operator has checked the actual schema and
-- coordinated the migration with the admin application. It may create duplicate
-- tables or policies if the live project already uses a different contract.
--
-- This proposal covers the data the current website was originally expected to manage:
-- categories, published products, product options/specifications, product images,
-- and the website's three stock-availability states. It does not create order or
-- contact-submission tables: those flows currently open WhatsApp drafts and do
-- not store customer information or confirm orders in the database.
--
-- This file is documentation/proposal only and is not a deployment migration.
-- The public website adapter remains disabled until the admin app's schema and
-- the live project's RLS/Storage configuration are independently verified.

begin;

create table if not exists public.categories (
  id text primary key,
  name text not null,
  description text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_id_slug check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint categories_name_length check (char_length(btrim(name)) >= 2)
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category_id text not null references public.categories(id)
    on update cascade on delete restrict,
  price numeric(12, 2) not null check (price > 0),
  description text not null,
  image_url text not null,
  -- Up to five additional images; the main image is stored separately above.
  gallery_image_urls text[] not null default array[]::text[],
  sizes text[] not null default array[]::text[],
  types text[] not null default array[]::text[],
  variants text[] not null default array[]::text[],
  keywords text[] not null default array[]::text[],
  -- Array of objects shaped like [{"label": "Comfort", "value": "Firm"}].
  specs jsonb not null default '[]'::jsonb,
  stock_status text not null default 'in-stock',
  featured boolean not null default false,
  published boolean not null default true,
  added_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_id_slug check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint products_name_length check (char_length(btrim(name)) >= 2),
  constraint products_description_length check (char_length(btrim(description)) >= 10),
  constraint products_image_url_not_empty check (char_length(btrim(image_url)) > 0),
  constraint products_gallery_max_five check (cardinality(gallery_image_urls) <= 5),
  constraint products_specs_array check (jsonb_typeof(specs) = 'array'),
  constraint products_stock_status check (
    stock_status in ('in-stock', 'out-of-stock', 'on-request')
  )
);

-- Supabase Auth users granted admin access are maintained by a trusted operator.
-- Do not expose a service_role key or allow users to add themselves here.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- SECURITY DEFINER lets RLS policies check the private admin allow-list without
-- granting public or authenticated users direct access to admin_users.
create or replace function public.is_rafna_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.admin_users as admins
    where admins.user_id = auth.uid()
  );
$function$;

revoke all on function public.is_rafna_admin() from public;
grant execute on function public.is_rafna_admin() to anon, authenticated;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.admin_users enable row level security;

-- Categories are public content. Only an authenticated, allow-listed admin can
-- create, change or delete them.
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read
on public.categories
for select to anon, authenticated
using (true);

drop policy if exists categories_admin_manage on public.categories;
create policy categories_admin_manage
on public.categories
for all to authenticated
using (public.is_rafna_admin())
with check (public.is_rafna_admin());

-- Visitors can read published products only. Admins can also read unpublished
-- drafts and manage the entire catalogue.
drop policy if exists products_public_read_published on public.products;
create policy products_public_read_published
on public.products
for select to anon, authenticated
using (published = true);

drop policy if exists products_admin_manage on public.products;
create policy products_admin_manage
on public.products
for all to authenticated
using (public.is_rafna_admin())
with check (public.is_rafna_admin());

-- RLS is the security boundary; these grants only make the permitted operations
-- available through the Supabase API. Non-admin writes are rejected by RLS.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
revoke all on public.admin_users from anon, authenticated;
grant all on public.categories, public.products, public.admin_users to service_role;

-- Indexes for homepage, shop filters/sorting and array-based product queries.
create index if not exists products_published_added_at_idx
  on public.products (added_at desc)
  where published = true;

create index if not exists products_published_featured_added_at_idx
  on public.products (featured, added_at desc)
  where published = true;

create index if not exists products_published_category_price_idx
  on public.products (category_id, price)
  where published = true;

create index if not exists products_sizes_gin_idx
  on public.products using gin (sizes);

create index if not exists products_types_gin_idx
  on public.products using gin (types);

create index if not exists products_keywords_gin_idx
  on public.products using gin (keywords);

comment on table public.categories is
  'Public RAFNA product categories; writes are restricted to allow-listed Supabase admins.';
comment on table public.products is
  'RAFNA catalogue. Prices are displayed by the website in Kenyan shillings; stock_status matches the public availability badges.';
comment on column public.products.stock_status is
  'Allowed values: in-stock, out-of-stock, on-request. The current website tracks availability status, not counted units.';
comment on column public.products.gallery_image_urls is
  'Up to five additional Supabase Storage URLs or image paths, excluding image_url.';
comment on table public.admin_users is
  'Private allow-list linking Supabase Auth user IDs to RAFNA catalogue administrators.';

commit;

-- After creating an administrator in Supabase Auth, add their Auth user UUID
-- from Authentication > Users. Run this separately with the real UUID:
-- insert into public.admin_users (user_id)
-- values ('REPLACE-WITH-AUTH-USER-UUID'::uuid)
-- on conflict (user_id) do nothing;
