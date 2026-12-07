create table sales_returns (
  id uuid primary key default gen_random_uuid(),
  return_number text not null unique,
  sales_invoice_id uuid not null references sales_invoices(id),
  status document_status not null default 'draft',
  return_date date not null default current_date,
  created_by uuid references profiles(id)
);

create table sales_return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references sales_returns(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity_base_unit numeric(18,3) not null check (quantity_base_unit > 0)
);
