# قاعدة البيانات

13 ملف Migration (`supabase/migrations/0001` إلى `0013`) تغطي جداول كل الوحدات الـ 38، بالترتيب:

| الملف | المحتوى |
|---|---|
| 0001 | Extensions + Enums |
| 0002 | profiles, roles, permissions, role_permissions, user_roles |
| 0003 | customers, suppliers (+ contacts) |
| 0004 | units, product_categories, products, unit_conversions |
| 0005 | warehouses, stock_balances, stock_movements, stock_transfers, stock_adjustments |
| 0006 | purchase_orders → purchase_returns (دورة المشتريات كاملة) |
| 0007 | sales_orders, sales_invoices (+ items) |
| 0008 | sales_returns |
| 0009 | accounts, journal_entries/lines, cashboxes, bank_accounts, receipts, payments, expenses, tax_types |
| 0010 | employees, payroll (periods/records/items)، السلف والأقساط |
| 0011 | audit_logs, company_settings, system_settings, document_sequences, backups_metadata |
| 0012 | **Functions/Triggers الفعلية**: متوسط التكلفة المرجح المتحرك، منع المخزون السالب، منع حذف حركة مخزون معتمدة، فحص توازن القيد قبل الاعتماد، سجل تدقيق |
| 0013 | **RLS** مُفعّل وبسياسات فعلية على جداول Phase 1 + audit_logs + company_settings |

## ما هو حقيقي بالكامل الآن
- كل الجداول والعلاقات والقيود (Constraints/Checks/Indexes).
- دالة متوسط التكلفة المرجح + منع المخزون السالب (Trigger حقيقي على `stock_movements`).
- فحص توازن القيد المحاسبي قبل اعتماده.

## ما يحتاج استكمالاً قبل تفعيل باقي الوحدات
- **RLS**: مُفعّل كمثال كامل على ~12 جدولاً فقط. باقي الجداول (~26) تحتاج نفس النمط (`alter table ... enable row level security` + `create policy ...`) حسب الدور المسؤول عن كل وحدة.
- **Atomicity على مستوى العمليات المركّبة** (مثل: اعتماد فاتورة بيع ← خصم مخزون ← قيد محاسبي في خطوة واحدة): البنية جاهزة (الجداول والعلاقة بينها عبر `source_document_id`)، لكن دالة/Edge Function واحدة تُنفّذ الثلاث خطوات داخل Transaction واحدة لم تُكتب بعد.
- **Document sequencing** (الترقيم التلقائي للفواتير): جدول `document_sequences` موجود، والدالة التي تستهلكه لم تُكتب بعد.

## إعادة بيانات Demo
`resetDemoData()` في `src/lib/demoAdapter/seedData.ts` يمسح بيانات Demo المحلية ويعيد توليدها. في قاعدة بيانات حقيقية، التصفير يكون بحذف الصفوف التي `is_demo_data = true` فقط — هذا الحقل موجود في `customers`, `suppliers`, `warehouses`, `products` تحديداً لهذا الغرض.
