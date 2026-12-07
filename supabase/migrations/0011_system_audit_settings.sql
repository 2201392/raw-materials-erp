create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  action_type text not null,
  entity_type text not null,
  entity_id uuid,
  previous_values jsonb,
  new_values jsonb,
  related_document text,
  created_at timestamptz not null default now()
);

create table document_sequences (
  key text primary key,
  prefix text not null default '',
  next_number integer not null default 1
);

create table company_settings (
  id boolean primary key default true check (id),
  company_name text not null default 'Raw Materials ERP',
  currency_code text not null default 'EGP',
  logo_url text,
  is_demo_mode boolean not null default true
);

create table system_settings (
  key text primary key,
  value jsonb not null
);

create table backups_metadata (
  id uuid primary key default gen_random_uuid(),
  taken_at timestamptz not null default now(),
  location text,
  size_bytes bigint,
  status text not null default 'completed'
);

insert into company_settings (id) values (true) on conflict do nothing;
