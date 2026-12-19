-- ============================================================================
-- AD HOUSE (African Designs House) — Initial Relational Schema & RLS Policies
-- Phase 1 Architecture Migration (Do NOT run until Supabase project is ready)
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared trigger to maintain updated_at timestamps
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. profiles (links to auth.users; owner provisioned manually — no public signup)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'customer' check (role in ('owner', 'customer')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Helper function for RLS owner checks
create or replace function public.is_store_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'owner'
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. categories
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_active_order on public.categories (is_active, display_order);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. collections (e.g., NDAM — Wear Your Victory.)
-- ----------------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  slogan text,
  description text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_collections_updated_at
  before update on public.collections
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. products
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  collection_id uuid references public.collections (id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  pricing_type text not null default 'price_on_request'
    check (pricing_type in ('fixed', 'price_on_request', 'quotation')),
  base_price numeric(12, 2) check (base_price is null or base_price >= 0),
  currency text not null default 'GMD',
  inventory_mode text not null default 'manual'
    check (inventory_mode in ('manual', 'quantity')),
  manual_available boolean not null default true,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_fixed_price_present check (
    (pricing_type = 'fixed' and base_price is not null)
    or (pricing_type in ('price_on_request', 'quotation'))
  )
);

create index if not exists idx_products_published on public.products (is_published, is_featured);
create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_collection on public.products (collection_id);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. product_images
-- ----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt_text text not null,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images (product_id, sort_order);

-- ----------------------------------------------------------------------------
-- 6. product_variants (size / colour combinations)
-- ----------------------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text unique,
  size text,
  color text,
  price_override numeric(12, 2) check (price_override is null or price_override >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size, color)
);

create index if not exists idx_product_variants_product on public.product_variants (product_id);

create trigger trg_product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. inventory (supports quantity-based tracking safely per product/variant)
-- ----------------------------------------------------------------------------
create table if not exists public.inventory (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  quantity_on_hand integer not null default 0 check (quantity_on_hand >= 0),
  quantity_reserved integer not null default 0 check (quantity_reserved >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now(),
  constraint chk_reserved_le_on_hand check (quantity_reserved <= quantity_on_hand),
  unique (product_id, variant_id)
);

create index if not exists idx_inventory_product on public.inventory (product_id);

create trigger trg_inventory_updated_at
  before update on public.inventory
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. customers (private; owner-only access)
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone_whatsapp text not null,
  delivery_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_phone on public.customers (phone_whatsapp);

create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 9. orders (private; website orders submitted via secure Edge Function / RPC)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_reference text not null unique,
  customer_id uuid references public.customers (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text,
  fulfillment_method text not null check (fulfillment_method in ('delivery', 'collection')),
  customer_notes text,
  channel text not null check (channel in ('website', 'whatsapp')),
  status text not null default 'new' check (
    status in (
      'new',
      'contacted',
      'confirmed',
      'processing',
      'ready_for_collection',
      'delivered',
      'cancelled'
    )
  ),
  currency text not null default 'GMD',
  subtotal_amount numeric(12, 2) check (subtotal_amount is null or subtotal_amount >= 0),
  requires_quotation boolean not null default false,
  stock_deducted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status_created on public.orders (status, created_at desc);
create index if not exists idx_orders_channel on public.orders (channel);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 10. order_items
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  selected_size text,
  selected_color text,
  quantity integer not null check (quantity > 0),
  pricing_type text not null check (pricing_type in ('fixed', 'price_on_request', 'quotation')),
  unit_price numeric(12, 2) check (unit_price is null or unit_price >= 0),
  line_total numeric(12, 2) check (line_total is null or line_total >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order on public.order_items (order_id);

-- ----------------------------------------------------------------------------
-- 11. store_settings (single row)
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null,
  short_name text not null,
  main_slogan text not null,
  whatsapp_number text not null,
  instagram_handle text not null,
  tiktok_handle text not null,
  primary_market text not null,
  brand_story text not null,
  updated_at timestamptz not null default now()
);

create trigger trg_store_settings_updated_at
  before update on public.store_settings
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- Row Level Security (RLS) Baseline
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.store_settings enable row level security;

-- profiles: users can read own profile; only owner manages roles
create policy "profiles_select_own_or_owner"
  on public.profiles for select
  using (auth.uid() = id or public.is_store_owner());

-- Public catalogue read policies (active/published only)
create policy "categories_public_read"
  on public.categories for select
  using (is_active = true or public.is_store_owner());

create policy "categories_owner_write"
  on public.categories for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "collections_public_read"
  on public.collections for select
  using (is_active = true or public.is_store_owner());

create policy "collections_owner_write"
  on public.collections for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "products_public_read_published"
  on public.products for select
  using (is_published = true or public.is_store_owner());

create policy "products_owner_write"
  on public.products for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "product_images_public_read"
  on public.product_images for select
  using (
    public.is_store_owner()
    or exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.is_published = true
    )
  );

create policy "product_images_owner_write"
  on public.product_images for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "product_variants_public_read"
  on public.product_variants for select
  using (
    public.is_store_owner()
    or exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
        and p.is_published = true
    )
  );

create policy "product_variants_owner_write"
  on public.product_variants for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

-- inventory: owner full control; public reads availability only via future view/RPC
create policy "inventory_owner_all"
  on public.inventory for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

-- customers, orders, order_items: strictly private to owner (no direct public writes)
-- Website order submissions will execute via a secured Edge Function / RPC in Phase 3 & 5.
create policy "customers_owner_all"
  on public.customers for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "orders_owner_all"
  on public.orders for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

create policy "order_items_owner_all"
  on public.order_items for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

-- store_settings: public read, owner write
create policy "store_settings_public_read"
  on public.store_settings for select
  using (true);

create policy "store_settings_owner_write"
  on public.store_settings for all
  using (public.is_store_owner())
  with check (public.is_store_owner());

-- Note: Seed NDAM collection & official store_settings in Phase 5 after reviewing owner details.
-- Realtime publication for orders will be enabled in Phase 5 (alter publication supabase_realtime add table public.orders;).
