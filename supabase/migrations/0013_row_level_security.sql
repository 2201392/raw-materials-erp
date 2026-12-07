create or replace function auth_uid() returns uuid language sql stable as $$
  select auth.uid();
$$;

create or replace function has_role(role_code text) returns boolean language sql stable as $$
  select exists (
    select 1 from user_roles ur join roles r on r.id = ur.role_id
    where ur.user_id = auth_uid() and r.code = role_code
  );
$$;

create or replace function is_super_admin() returns boolean language sql stable as $$
  select has_role('super_admin');
$$;

alter table customers enable row level security;
alter table suppliers enable row level security;
alter table warehouses enable row level security;
alter table products enable row level security;
alter table stock_balances enable row level security;
alter table stock_movements enable row level security;
alter table sales_invoices enable row level security;
alter table purchase_invoices enable row level security;
alter table journal_entries enable row level security;
alter table journal_lines enable row level security;
alter table audit_logs enable row level security;
alter table company_settings enable row level security;
-- ملاحظة: RLS مُفعّل أعلاه كمثال فعلي كامل على جداول Phase 1 + التدقيق/الإعدادات.
-- باقي الجداول (38 جدولاً تقريباً) تحتاج نفس النمط (enable + policy) قبل تفعيل وحداتها — راجع docs/DATABASE.md.

create policy customers_select on customers for select using (auth_uid() is not null);
create policy customers_insert on customers for insert with check (auth_uid() is not null);
create policy customers_update on customers for update
  using (has_role('super_admin') or has_role('general_manager') or has_role('sales_manager'));

create policy warehouses_select on warehouses for select using (auth_uid() is not null);
create policy warehouses_write on warehouses for all
  using (has_role('super_admin') or has_role('warehouse_manager'))
  with check (has_role('super_admin') or has_role('warehouse_manager'));

create policy suppliers_select on suppliers for select using (auth_uid() is not null);
create policy suppliers_write on suppliers for all
  using (has_role('super_admin') or has_role('purchasing_officer') or has_role('general_manager'))
  with check (has_role('super_admin') or has_role('purchasing_officer') or has_role('general_manager'));

create policy audit_logs_select on audit_logs for select using (is_super_admin());
create policy audit_logs_no_delete on audit_logs for delete using (false);

create policy company_settings_select on company_settings for select using (auth_uid() is not null);
create policy company_settings_update on company_settings for update using (is_super_admin());
