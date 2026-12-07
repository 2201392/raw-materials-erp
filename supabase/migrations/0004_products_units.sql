create table units (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_ar text not null,
  name_en text not null
);

create table product_categories (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text,
  parent_id uuid references product_categories(id)
);

create table products (
  id uuid primary key default gen_random_uuid(),
  product_code text not null unique,
  name text not null,
  category_id uuid references product_categories(id),
  description text,
  base_unit_id uuid not null references units(id),
  purchase_price numeric(14,4),
  default_sales_price numeric(14,4),
  minimum_stock numeric(14,3) not null default 0,
  is_batch_tracked boolean not null default false,
  is_expiry_tracked boolean not null default false,
  is_active boolean not null default true,
  is_demo_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table unit_conversions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  unit_id uuid not null references units(id),
  conversion_factor_to_base numeric(18,6) not null check (conversion_factor_to_base > 0),
  unique (product_id, unit_id)
);

create index idx_products_category on products(category_id);
