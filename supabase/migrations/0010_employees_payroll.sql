create table departments (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text
);

create table employees (
  id uuid primary key default gen_random_uuid(),
  employee_code text not null unique,
  full_name text not null,
  phone text,
  address text,
  job_title text,
  department_id uuid references departments(id),
  employment_date date,
  salary_type text not null default 'monthly',
  basic_salary numeric(14,2) not null default 0,
  employment_status text not null default 'active',
  created_at timestamptz not null default now()
);

create table salary_components (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  component_type text not null
);

create table employee_loans (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  principal_amount numeric(14,2) not null check (principal_amount > 0),
  installments_count integer not null check (installments_count > 0),
  started_at date not null default current_date,
  status text not null default 'active'
);

create table loan_installments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references employee_loans(id) on delete cascade,
  due_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  is_paid boolean not null default false
);

create table payroll_periods (
  id uuid primary key default gen_random_uuid(),
  period_month integer not null check (period_month between 1 and 12),
  period_year integer not null,
  status payroll_status not null default 'draft',
  unique (period_month, period_year)
);

create table payroll_records (
  id uuid primary key default gen_random_uuid(),
  payroll_period_id uuid not null references payroll_periods(id),
  employee_id uuid not null references employees(id),
  basic_salary numeric(14,2) not null,
  allowances numeric(14,2) not null default 0,
  bonuses numeric(14,2) not null default 0,
  incentives numeric(14,2) not null default 0,
  overtime numeric(14,2) not null default 0,
  deductions numeric(14,2) not null default 0,
  loan_installment numeric(14,2) not null default 0,
  advances_deducted numeric(14,2) not null default 0,
  net_salary numeric(14,2) not null,
  journal_entry_id uuid references journal_entries(id),
  unique (payroll_period_id, employee_id)
);

create table payroll_items (
  id uuid primary key default gen_random_uuid(),
  payroll_record_id uuid not null references payroll_records(id) on delete cascade,
  component_id uuid references salary_components(id),
  amount numeric(14,2) not null
);

create table attendance_records (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id),
  work_date date not null,
  status text not null default 'present',
  unique (employee_id, work_date)
);
