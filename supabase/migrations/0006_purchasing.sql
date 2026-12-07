create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null unique,
  supplier_id uuid not null references suppliers(id),
  status document_status not null default 'draft',
  order_date date not null default current_date,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references purchase_orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity_base_unit numeric(18,3) not null check (quantity_base_unit > 0),
  unit_price numeric(14,4) not null
);

create table goods_receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  po_id uuid references purchase_orders(id),
  warehouse_id uuid not null references warehouses(id),
  supplier_id uuid not null references suppliers(id),
  status document_status not null default 'draft',
  received_at timestamptz not null default now(),
  created_by uuid references profiles(id)
);

create table goods_receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references goods_receipts(id) on delete cascade,
  product_id uuid not null references products(id),
  batch_id uuid references stock_batches(id),
  quantity_base_unit numeric(18,3) not null check (quantity_base_unit > 0),
  unit_cost numeric(14,4) not null
);

create table purchase_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  supplier_id uuid not null references suppliers(id),
  goods_receipt_id uuid references goods_receipts(id),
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

create table purchase_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references purchase_invoices(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity_base_unit numeric(18,3) not null,
  unit_price numeric(14,4) not null,
  tax_rate numeric(5,2) not null default 0,
  discount numeric(14,2) not null default 0
);

create table purchase_returns (
  id uuid primary key default gen_random_uuid(),
  return_number text not null unique,
  purchase_invoice_id uuid not null references purchase_invoices(id),
  status document_status not null default 'draft',
  return_date date not null default current_date,
  created_by uuid references profiles(id)
);

create table purchase_return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references purchase_returns(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity_base_unit numeric(18,3) not null check (quantity_base_unit > 0)
);
