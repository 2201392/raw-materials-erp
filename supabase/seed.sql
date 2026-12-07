-- ============ الأدوار الافتراضية ============
insert into roles (code, name_ar, name_en, is_system_role) values
  ('super_admin', 'مدير عام للنظام', 'Super Admin', true),
  ('general_manager', 'المدير العام', 'General Manager', true),
  ('accountant', 'محاسب', 'Accountant', true),
  ('warehouse_manager', 'مسؤول مخزن', 'Warehouse Manager', true),
  ('sales_manager', 'مدير مبيعات', 'Sales Manager', true),
  ('purchasing_officer', 'مسؤول مشتريات', 'Purchasing Officer', true),
  ('employee', 'موظف', 'Employee', true),
  ('mobile_viewer', 'مستخدم موبايل (عرض فقط)', 'Mobile Viewer', true)
on conflict (code) do nothing;

-- ============ المخازن الأربعة الافتراضية ============
insert into warehouses (code, name, is_demo_data) values
  ('WH-A', 'مخزن أ', true), ('WH-B', 'مخزن ب', true),
  ('WH-C', 'مخزن ج', true), ('WH-D', 'مخزن د', true)
on conflict (code) do nothing;

-- ============ عملاء تجريبيون ============
insert into customers (customer_code, name, phone, status, opening_balance, is_demo_data) values
  ('CUST-0001', 'مصنع الأمل للحلويات', '01000000001', 'active', 15000, true),
  ('CUST-0002', 'شركة النيل للمخبوزات', '01000000002', 'active', 0, true),
  ('CUST-0003', 'مصانع الدلتا الغذائية', '01000000003', 'active', 42000, true)
on conflict (customer_code) do nothing;

-- ============ موردون تجريبيون ============
insert into suppliers (supplier_code, name, phone, status, opening_balance, is_demo_data) values
  ('SUPP-0001', 'المتحدة لاستيراد الزيوت', '01100000001', 'active', 0, true),
  ('SUPP-0002', 'جلوبال كاكاو تريدنج', '01100000002', 'active', 8000, true)
on conflict (supplier_code) do nothing;

-- ============ وحدات ومنتجات مرجعية (بيانات تجريبية فقط — واجهة "المنتجات" تبقى غير مفعّلة) ============
insert into units (code, name_ar, name_en) values
  ('kg', 'كيلوجرام', 'Kilogram'), ('ton', 'طن', 'Ton')
on conflict (code) do nothing;

insert into products (product_code, name, base_unit_id, is_demo_data)
select v.code, v.name, u.id, true
from (values
  ('PRD-0001','شورتينج'), ('PRD-0002','كاكاو خام'), ('PRD-0003','لبن بودرة'),
  ('PRD-0004','زبدة كاكاو'), ('PRD-0005','زيت نباتي')
) as v(code, name)
join units u on u.code = 'kg'
on conflict (product_code) do nothing;

insert into stock_balances (warehouse_id, product_id, quantity_base_unit, average_cost)
select w.id, p.id, (50 + (random()*450)::int), (20 + (random()*30)::int)
from warehouses w cross join products p
where w.is_demo_data and p.is_demo_data
on conflict (warehouse_id, product_id, batch_id) do nothing;
