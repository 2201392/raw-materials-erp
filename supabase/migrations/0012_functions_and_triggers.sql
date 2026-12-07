-- updated_at helper
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

create trigger trg_customers_updated_at before update on customers
  for each row execute function set_updated_at();
create trigger trg_suppliers_updated_at before update on suppliers
  for each row execute function set_updated_at();
create trigger trg_warehouses_updated_at before update on warehouses
  for each row execute function set_updated_at();
create trigger trg_products_updated_at before update on products
  for each row execute function set_updated_at();

-- Moving Weighted Average Cost + منع المخزون السالب — ينطبق عند إدراج أي حركة مخزون
create or replace function apply_stock_movement()
returns trigger language plpgsql as $$
declare
  v_balance stock_balances%rowtype;
  v_new_qty numeric(18,3);
  v_new_cost numeric(14,4);
begin
  select * into v_balance
  from stock_balances
  where warehouse_id = new.warehouse_id
    and product_id = new.product_id
    and coalesce(batch_id, '00000000-0000-0000-0000-000000000000'::uuid)
      = coalesce(new.batch_id, '00000000-0000-0000-0000-000000000000'::uuid)
  for update;

  if not found then
    insert into stock_balances (warehouse_id, product_id, batch_id, quantity_base_unit, average_cost)
    values (new.warehouse_id, new.product_id, new.batch_id, 0, 0)
    returning * into v_balance;
  end if;

  if new.movement_type in ('receipt','transfer_in','adjustment_in') then
    v_new_qty := v_balance.quantity_base_unit + new.quantity_base_unit;
    if v_new_qty = 0 then
      v_new_cost := 0;
    else
      v_new_cost := (
        (v_balance.quantity_base_unit * v_balance.average_cost)
        + (new.quantity_base_unit * coalesce(new.unit_cost, v_balance.average_cost))
      ) / v_new_qty;
    end if;
  else
    v_new_qty := v_balance.quantity_base_unit - new.quantity_base_unit;
    if v_new_qty < 0 then
      raise exception 'المخزون غير كافٍ: لا يُسمح بمخزون سالب (product=%, warehouse=%)', new.product_id, new.warehouse_id;
    end if;
    v_new_cost := v_balance.average_cost;
  end if;

  update stock_balances
  set quantity_base_unit = v_new_qty, average_cost = v_new_cost, updated_at = now()
  where id = v_balance.id;

  return new;
end; $$;

create trigger trg_apply_stock_movement
  before insert on stock_movements
  for each row execute function apply_stock_movement();

-- منع حذف حركات المخزون المعتمدة
create or replace function block_stock_movement_delete()
returns trigger language plpgsql as $$
begin
  raise exception 'لا يُسمح بحذف حركات المخزون المعتمدة. استخدم حركة عكسية بدلاً من ذلك.';
  return old;
end; $$;

create trigger trg_block_stock_movement_delete
  before delete on stock_movements
  for each row execute function block_stock_movement_delete();

-- القيد المحاسبي يجب أن يكون متوازناً قبل اعتماده
create or replace function assert_journal_balanced()
returns trigger language plpgsql as $$
declare
  v_debit numeric(14,2);
  v_credit numeric(14,2);
begin
  if new.status = 'approved' then
    select coalesce(sum(debit),0), coalesce(sum(credit),0)
      into v_debit, v_credit
      from journal_lines where journal_entry_id = new.id;
    if round(v_debit - v_credit, 2) <> 0 then
      raise exception 'القيد رقم % غير متوازن: مدين % <> دائن %', new.entry_number, v_debit, v_credit;
    end if;
  end if;
  return new;
end; $$;

create trigger trg_assert_journal_balanced
  before update on journal_entries
  for each row execute function assert_journal_balanced();

-- سجل عمليات عام (Audit Log) — مُطبّق هنا كمثال فعلي على جدولين، ويُكرَّر على الباقي عند التفعيل
create or replace function write_audit_log()
returns trigger language plpgsql as $$
begin
  insert into audit_logs (action_type, entity_type, entity_id, previous_values, new_values)
  values (
    tg_op, tg_table_name, coalesce(new.id, old.id),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('UPDATE','INSERT') then to_jsonb(new) else null end
  );
  return coalesce(new, old);
end; $$;

create trigger trg_audit_customers
  after insert or update or delete on customers
  for each row execute function write_audit_log();
create trigger trg_audit_sales_invoices
  after insert or update or delete on sales_invoices
  for each row execute function write_audit_log();
