create table sales_orders (
  id uuid primary key default gen_random_uuid(),
  so_number text not null unique,
  customer_id uuid not null references customers(id),
  status document_status not null default 'draft',
  order_date date not null default current_date,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table sales_order_items (
  id uuid primary key default gen_random_uuid(),
  so_id uuid not null references sales_orders(id) on delete cascade,
  product_id uuid not null references products(id),
  warehouse_id uuid not null references warehouses(id),
  quantity_base_unit numeric(18,3) not null check (quantity_base_unit > 0),
  unit_price numeric(14,4) not null
);

create table sales_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid not null references customers(id),
  sales_order_id uuid references sales_orders(id),
  status document_status not null default 'draft',
  invoice_date date not null default current_date,
  subtotal numeric(14,2) not null default 0,
  tax_total numeric(14,2) not null default 0,
  discount_total numeric(14,2) not null default 0,
  grand_total numeric(14,2) not null default 0,
  paid_total numeric(14,2) not null default 0,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table sales_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references sales_invoices(id) on delete cascade,
  product_id uuid not null references products(id),
  warehouse_id uuid not null references warehouses(id),
  quantity_base_unit numeric(18,3) not null,
  unit_price numeric(14,4) not null,
  tax_rate numeric(5,2) not null default 0,
  discount numeric(14,2) not null default 0
);
