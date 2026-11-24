-- Phase 1: catalogue + full commerce schema (additive). Payment-related tables
-- are created now but only written by server code in later phases.
create extension if not exists pgcrypto;

create type product_type   as enum ('excel_download','subscription');
create type product_status as enum ('draft','published','coming_soon','archived');

create table categories (
  id text primary key,
  label text not null,
  tagline text not null default '',
  sort_order int not null default 0
);

create table products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  short_description text not null default '',
  description text not null default '',
  category_id text references categories(id),
  product_type product_type not null default 'excel_download',
  status product_status not null default 'draft',
  file_format text not null default 'Excel (.xlsx)',
  supported_excel text not null default '',
  license_terms text not null default '',
  tax_note text not null default '',
  features jsonb not null default '[]',
  faqs jsonb not null default '[]',
  demo_video_url text,
  seo_title text,
  seo_description text,
  featured boolean not null default false,
  sort_order int not null default 0,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_idx on products(status, sort_order);

create table product_assets (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  kind text not null check (kind in ('cover','screenshot','video')),
  url text not null,
  alt text not null default '',
  sort_order int not null default 0,
  is_public boolean not null default true
);
create index product_assets_product_idx on product_assets(product_id, sort_order);

create table product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  version text not null,
  storage_key text not null unique,          -- private bucket key, never sent to clients
  original_filename text not null,
  checksum_sha256 text,
  size_bytes bigint,
  released_at timestamptz not null default now(),
  is_active boolean not null default false,
  buyers_get_updates boolean not null default true,
  unique (product_id, version)
);
create unique index product_files_one_active on product_files(product_id) where is_active;

create table prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  stripe_price_id text unique,
  currency char(3) not null default 'EUR',
  amount_cents int not null check (amount_cents >= 0),
  billing_interval text check (billing_interval in ('month','year')),  -- null = one-time
  tier text,
  tax_behavior text not null default 'unspecified' check (tax_behavior in ('inclusive','exclusive','unspecified')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index prices_product_idx on prices(product_id) where is_active;

create table customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique,         -- Supabase Auth user id
  stripe_customer_id text unique,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  stripe_checkout_session_id text not null unique,
  stripe_payment_intent_id text unique,
  amount_total int not null,
  tax_amount int not null default 0,
  currency char(3) not null,
  status text not null check (status in ('pending','paid','refunded','partially_refunded','disputed','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer_idx on orders(customer_id);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  price_id uuid not null references prices(id),
  quantity int not null default 1 check (quantity > 0),
  amount int not null
);
create index order_items_order_idx on order_items(order_id);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  stripe_subscription_id text not null unique,
  price_id uuid not null references prices(id),
  status text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_customer_idx on subscriptions(customer_id);

create table entitlements (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  product_id uuid not null references products(id),
  tier text,
  order_id uuid references orders(id),
  subscription_id uuid references subscriptions(id),
  status text not null default 'active' check (status in ('active','revoked','expired')),
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  revoked_at timestamptz,
  check (order_id is not null or subscription_id is not null)
);
create unique index entitlements_order_product on entitlements(order_id, product_id) where order_id is not null;
create index entitlements_customer_idx on entitlements(customer_id, status);

create table download_events (
  id uuid primary key default gen_random_uuid(),
  entitlement_id uuid not null references entitlements(id),
  file_id uuid not null references product_files(id),
  created_at timestamptz not null default now()
);

create table stripe_webhook_events (
  id text primary key,                        -- Stripe event id => idempotency
  type text not null,
  processed boolean not null default false,
  attempts int not null default 0,
  last_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz
);

create table admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_email text not null,
  action text not null,
  target text not null,
  summary jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on products for each row execute function touch_updated_at();
create trigger customers_touch before update on customers for each row execute function touch_updated_at();
create trigger orders_touch before update on orders for each row execute function touch_updated_at();
create trigger subscriptions_touch before update on subscriptions for each row execute function touch_updated_at();

-- ---------- Row level security ----------
-- Default deny everywhere; all writes go through server code using the service role.
alter table categories            enable row level security;
alter table products              enable row level security;
alter table product_assets        enable row level security;
alter table product_files         enable row level security;
alter table prices                enable row level security;
alter table customers             enable row level security;
alter table orders                enable row level security;
alter table order_items           enable row level security;
alter table subscriptions         enable row level security;
alter table entitlements          enable row level security;
alter table download_events       enable row level security;
alter table stripe_webhook_events enable row level security;
alter table admin_audit_log       enable row level security;

-- Public marketing data (anon + authenticated may read; never write).
create policy categories_read on categories for select using (true);
create policy products_read on products for select using (status in ('published','coming_soon'));
create policy assets_read on product_assets for select using (
  is_public and exists (select 1 from products p where p.id = product_id and p.status in ('published','coming_soon')));
create policy prices_read on prices for select using (
  is_active and exists (select 1 from products p where p.id = product_id and p.status = 'published'));

-- Customers see only their own account metadata. product_files has NO client policy
-- (storage keys must never reach the browser); webhook/audit tables likewise.
create policy customers_own on customers for select using (auth_user_id = auth.uid());
create policy orders_own on orders for select using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));
create policy order_items_own on order_items for select using (
  order_id in (select o.id from orders o join customers c on c.id = o.customer_id where c.auth_user_id = auth.uid()));
create policy subs_own on subscriptions for select using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));
create policy entitlements_own on entitlements for select using (
  customer_id in (select id from customers where auth_user_id = auth.uid()));

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('product-media','product-media', true)
  on conflict (id) do nothing;                 -- public marketing images
insert into storage.buckets (id, name, public) values ('product-files','product-files', false)
  on conflict (id) do nothing;                 -- private paid workbooks: no policies => service role only
