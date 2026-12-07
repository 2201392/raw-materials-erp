create table accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_ar text not null,
  name_en text,
  account_type text not null,
  parent_id uuid references accounts(id),
  is_active boolean not null default true
);

create table journal_entries (
  id uuid primary key default gen_random_uuid(),
  entry_number text not null unique,
  entry_date date not null default current_date,
  description text,
  source_document_type text,
  source_document_id uuid,
  status document_status not null default 'draft',
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table journal_lines (
  id uuid primary key default gen_random_uuid(),
  journal_entry_id uuid not null references journal_entries(id) on delete cascade,
  account_id uuid not null references accounts(id),
  debit numeric(14,2) not null default 0 check (debit >= 0),
  credit numeric(14,2) not null default 0 check (credit >= 0),
  memo text
);

create table cashboxes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  account_id uuid references accounts(id),
  balance numeric(14,2) not null default 0,
  is_active boolean not null default true
);

create table bank_accounts (
  id uuid primary key default gen_random_uuid(),
  bank_name text not null,
  account_number text not null,
  account_id uuid references accounts(id),
  balance numeric(14,2) not null default 0,
  is_active boolean not null default true
);

create table cash_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_type text not null,
  cashbox_id uuid references cashboxes(id),
  bank_account_id uuid references bank_accounts(id),
  amount numeric(14,2) not null check (amount > 0),
  journal_entry_id uuid references journal_entries(id),
  created_at timestamptz not null default now()
);

create table receipts (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  customer_id uuid references customers(id),
  amount numeric(14,2) not null check (amount > 0),
  cashbox_id uuid references cashboxes(id),
  bank_account_id uuid references bank_accounts(id),
  sales_invoice_id uuid references sales_invoices(id),
  journal_entry_id uuid references journal_entries(id),
  received_at timestamptz not null default now(),
  created_by uuid references profiles(id)
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  payment_number text not null unique,
  supplier_id uuid references suppliers(id),
  amount numeric(14,2) not null check (amount > 0),
  cashbox_id uuid references cashboxes(id),
  bank_account_id uuid references bank_accounts(id),
  purchase_invoice_id uuid references purchase_invoices(id),
  journal_entry_id uuid references journal_entries(id),
  paid_at timestamptz not null default now(),
  created_by uuid references profiles(id)
);

create table expense_categories (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  account_id uuid references accounts(id)
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references expense_categories(id),
  amount numeric(14,2) not null check (amount > 0),
  description text,
  cashbox_id uuid references cashboxes(id),
  bank_account_id uuid references bank_accounts(id),
  journal_entry_id uuid references journal_entries(id),
  expense_date date not null default current_date,
  created_by uuid references profiles(id)
);

create table tax_types (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  rate numeric(5,2) not null,
  is_active boolean not null default true
);

create index idx_journal_lines_entry on journal_lines(journal_entry_id);
create index idx_journal_lines_account on journal_lines(account_id);
