create table customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  name text not null,
  contact_person text,
  phone text,
  address text,
  tax_registration_number text,
  opening_balance numeric(14,2) not null default 0,
  credit_limit numeric(14,2),
  payment_terms text,
  status party_status not null default 'active',
  is_demo_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table customer_contacts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  name text not null, phone text, email text, role_title text
);

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  supplier_code text not null unique,
  name text not null,
  contact_person text,
  phone text,
  address text,
  tax_registration_number text,
  opening_balance numeric(14,2) not null default 0,
  payment_terms text,
  status party_status not null default 'active',
  is_demo_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table supplier_contacts (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id) on delete cascade,
  name text not null, phone text, email text, role_title text
);

create index idx_customers_status on customers(status);
create index idx_suppliers_status on suppliers(status);
