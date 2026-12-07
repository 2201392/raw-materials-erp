create table warehouses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  manager_user_id uuid references profiles(id),
  is_active boolean not null default true,
  is_demo_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table warehouse_users (
  warehouse_id uuid not null references warehouses(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  primary key (warehouse_id, user_id)
);

create table stock_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  batch_number text,
  expiry_date date,
  created_at timestamptz not null default now()
);

create table stock_balances (
  id uuid primary key default gen_random_uuid(),
  warehouse_id uuid not null references warehouses(id),
  product_id uuid not null references products(id),
  batch_id uuid references stock_batches(id),
  quantity_base_unit numeric(18,3) not null default 0 check (quantity_base_unit >= 0),
  average_cost numeric(14,4) not null default 0,
  updated_at timestamptz not null default now(),
  unique (warehouse_id, product_id, batch_id)
);

create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  movement_type text not null,
  warehouse_id uuid not null references warehouses(id),
  product_id uuid not null references products(id),
  batch_id uuid references stock_batches(id),
  quantity_base_unit numeric(18,3) not null,
  unit_cost numeric(14,4),
  reference_document_type text,
  reference_document_id uuid,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table stock_transfers (
  id uuid primary key default gen_random_uuid(),
  transfer_number text not null unique,
  from_warehouse_id uuid not null references warehouses(id),
  to_warehouse_id uuid not null references warehouses(id) check (to_warehouse_id <> from_warehouse_id),
  status document_status not null default 'draft',
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table stock_transfer_items (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references stock_transfers(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity_base_unit numeric(18,3) not null check (quantity_base_unit > 0)
);

create table stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  adjustment_number text not null unique,
  warehouse_id uuid not null references warehouses(id),
  reason text not null,
  status document_status not null default 'draft',
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table stock_adjustment_items (
  id uuid primary key default gen_random_uuid(),
  adjustment_id uuid not null references stock_adjustments(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity_delta_base_unit numeric(18,3) not null
);

create index idx_stock_movements_product on stock_movements(product_id, warehouse_id);
create index idx_stock_balances_lookup on stock_balances(warehouse_id, product_id);
