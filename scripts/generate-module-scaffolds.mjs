#!/usr/bin/env node
// توليد هيكل ملفات لكل وحدة من الوحدات الـ 34 غير المفعّلة بعد (Part 3 من المواصفة).
// أداة تطوير (codegen) — ناتجها ملفات TypeScript حقيقية على القرص، وليست مجرد نص توضيحي.
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const MODULES = [
  ['products', 'إدارة المنتجات'],
  ['inventory-management', 'إدارة المخزون'],
  ['stock-movements', 'حركات المخزون'],
  ['stock-transfers', 'تحويلات المخزون'],
  ['stock-adjustments', 'تسويات المخزون'],
  ['purchase-orders', 'أوامر الشراء'],
  ['goods-receiving', 'استلام البضاعة'],
  ['purchase-invoices', 'فواتير الشراء'],
  ['sales-orders', 'أوامر البيع'],
  ['sales-invoices', 'فواتير البيع'],
  ['sales-returns', 'مرتجعات البيع'],
  ['purchase-returns', 'مرتجعات الشراء'],
  ['customer-payments', 'تحصيلات العملاء'],
  ['supplier-payments', 'مدفوعات الموردين'],
  ['accounting-system', 'النظام المحاسبي'],
  ['chart-of-accounts', 'دليل الحسابات'],
  ['general-ledger', 'دفتر الأستاذ'],
  ['journal-entries', 'القيود اليومية'],
  ['trial-balance', 'ميزان المراجعة'],
  ['income-statement', 'قائمة الدخل'],
  ['balance-sheet', 'الميزانية العمومية'],
  ['cash-flow', 'قائمة التدفقات النقدية'],
  ['cashboxes', 'الخزائن النقدية'],
  ['bank-accounts', 'الحسابات البنكية'],
  ['expenses', 'المصروفات'],
  ['revenues', 'الإيرادات'],
  ['employees', 'الموظفون'],
  ['advanced-payroll', 'الرواتب المتقدمة'],
  ['user-management', 'إدارة المستخدمين'],
  ['permissions', 'الصلاحيات'],
  ['reports', 'التقارير'],
  ['audit-logs', 'سجل العمليات'],
  ['tax-management', 'إدارة الضرائب'],
  ['system-settings', 'إعدادات النظام'],
];

function toCamel(slug) {
  return slug.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
}

const root = join(process.cwd(), 'src', 'modules', '_scaffolds');
let filesCreated = 0;

for (const [slug, nameAr] of MODULES) {
  const dir = join(root, slug);
  mkdirSync(dir, { recursive: true });

  const pagePath = join(dir, 'Page.tsx');
  if (!existsSync(pagePath)) {
    const pageContent =
      "import { ModuleDisabledNotice } from '../../../components/ModuleDisabledNotice';\n\n" +
      "// وحدة \"" + nameAr + "\" — الجدول والـ schema موجودان في supabase/migrations،\n" +
      "// وهذه نقطة البداية لواجهتها الكاملة. التفعيل الفعلي فقط من src/config/moduleActivation.ts.\n" +
      "export default function Page() {\n" +
      "  return <ModuleDisabledNotice moduleNameAr=\"" + nameAr + "\" />;\n" +
      "}\n";
    writeFileSync(pagePath, pageContent);
    filesCreated++;
  }

  const servicePath = join(dir, 'service.stub.ts');
  if (!existsSync(servicePath)) {
    const serviceContent =
      "// طبقة خدمة أولية لوحدة \"" + nameAr + "\" — توقيعات فقط دون منطق كامل بعد.\n" +
      "// عند البناء الفعلي: اربطها بجدول supabase المناظر + Demo Adapter، على نمط customers.service.ts.\n" +
      "export const " + toCamel(slug) + "Service = {\n" +
      "  async list(): Promise<unknown[]> {\n" +
      "    throw new Error('غير مُفعّلة بعد: " + nameAr + "');\n" +
      "  },\n" +
      "};\n";
    writeFileSync(servicePath, serviceContent);
    filesCreated++;
  }
}

console.log('تم توليد هياكل ' + MODULES.length + ' وحدة (' + filesCreated + ' ملف) تحت ' + root);
console.log('ملاحظة: هذه الملفات نقطة بداية للتطوير المستقبلي، وغير موصولة بعد داخل App.tsx — الواجهة الحالية تعرض رسالة "غير مفعّلة" تلقائياً لأي وحدة بقيمة false في moduleActivation.ts دون الحاجة لاستيراد هذه الملفات.');
