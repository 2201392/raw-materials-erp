import type { ModuleKey } from './moduleActivation';

export type LifecycleStatus = 'ACTIVE' | 'TESTING' | 'NOT_ACTIVATED' | 'DISABLED';

export interface ModuleMeta {
  key: ModuleKey;
  nameAr: string;
  status: LifecycleStatus;
  dependsOn: ModuleKey[];
  notes?: string;
}

export const modulesRegistry: ModuleMeta[] = [
  { key: 'dashboard', nameAr: 'لوحة التحكم', status: 'ACTIVE', dependsOn: [] },
  { key: 'customers', nameAr: 'العملاء', status: 'ACTIVE', dependsOn: [] },
  { key: 'warehouses', nameAr: 'المخازن', status: 'ACTIVE', dependsOn: [] },
  { key: 'suppliers', nameAr: 'الموردون', status: 'ACTIVE', dependsOn: [] },

  { key: 'products', nameAr: 'تعريف الخامات', status: 'ACTIVE', dependsOn: [] },
  { key: 'inventoryManagement', nameAr: 'إدارة المخزون', status: 'ACTIVE', dependsOn: ['products', 'warehouses'] },
  { key: 'stockMovements', nameAr: 'حركات المخزون', status: 'TESTING', dependsOn: ['inventoryManagement'], notes: 'مدمجة داخل شاشة المخزون العام' },
  { key: 'stockTransfers', nameAr: 'تحويلات المخزون', status: 'NOT_ACTIVATED', dependsOn: ['inventoryManagement'] },
  { key: 'stockAdjustments', nameAr: 'تسويات المخزون', status: 'NOT_ACTIVATED', dependsOn: ['inventoryManagement'] },
  { key: 'purchaseOrders', nameAr: 'أوامر الشراء', status: 'NOT_ACTIVATED', dependsOn: ['suppliers', 'products'] },
  { key: 'goodsReceiving', nameAr: 'استلام البضاعة', status: 'NOT_ACTIVATED', dependsOn: ['purchaseOrders', 'inventoryManagement'] },
  { key: 'purchaseInvoices', nameAr: 'فواتير الشراء', status: 'NOT_ACTIVATED', dependsOn: ['goodsReceiving', 'accountingSystem'] },
  { key: 'salesOrders', nameAr: 'أوامر البيع', status: 'NOT_ACTIVATED', dependsOn: ['customers', 'products', 'inventoryManagement'] },
  { key: 'salesInvoices', nameAr: 'الفواتير', status: 'ACTIVE', dependsOn: ['products', 'inventoryManagement'] },
  { key: 'salesReturns', nameAr: 'مرتجعات البيع', status: 'NOT_ACTIVATED', dependsOn: ['salesInvoices'] },
  { key: 'purchaseReturns', nameAr: 'مرتجعات الشراء', status: 'NOT_ACTIVATED', dependsOn: ['purchaseInvoices'] },
  { key: 'customerPayments', nameAr: 'تحصيلات العملاء', status: 'NOT_ACTIVATED', dependsOn: ['salesInvoices', 'cashboxes'] },
  { key: 'supplierPayments', nameAr: 'مدفوعات الموردين', status: 'NOT_ACTIVATED', dependsOn: ['purchaseInvoices', 'cashboxes'] },
  { key: 'accountingSystem', nameAr: 'النظام المحاسبي', status: 'NOT_ACTIVATED', dependsOn: ['chartOfAccounts'] },
  { key: 'chartOfAccounts', nameAr: 'دليل الحسابات', status: 'NOT_ACTIVATED', dependsOn: [] },
  { key: 'generalLedger', nameAr: 'دفتر الأستاذ', status: 'TESTING', dependsOn: ['chartOfAccounts', 'journalEntries'], notes: 'فحص توازن القيود مُختبر فعلياً؛ الواجهة غير مبنية' },
  { key: 'journalEntries', nameAr: 'القيود اليومية', status: 'TESTING', dependsOn: ['chartOfAccounts'], notes: 'فحص توازن القيود مُختبر فعلياً؛ الواجهة غير مبنية' },
  { key: 'trialBalance', nameAr: 'ميزان المراجعة', status: 'TESTING', dependsOn: ['generalLedger'], notes: 'دالة تجميع الأرصدة مُختبرة فعلياً؛ الواجهة غير مبنية' },
  { key: 'incomeStatement', nameAr: 'قائمة الدخل', status: 'NOT_ACTIVATED', dependsOn: ['trialBalance'] },
  { key: 'balanceSheet', nameAr: 'الميزانية العمومية', status: 'NOT_ACTIVATED', dependsOn: ['trialBalance'] },
  { key: 'cashFlow', nameAr: 'قائمة التدفقات النقدية', status: 'NOT_ACTIVATED', dependsOn: ['trialBalance', 'cashboxes', 'bankAccounts'] },
  { key: 'cashboxes', nameAr: 'الخزائن والممتلكات النقدية', status: 'NOT_ACTIVATED', dependsOn: ['chartOfAccounts'], notes: 'تشمل الخزائن النقدية والحسابات البنكية والمحافظ' },
  { key: 'bankAccounts', nameAr: 'الحسابات البنكية (مدمجة بالخزائن)', status: 'DISABLED', dependsOn: ['cashboxes'] },
  { key: 'expenses', nameAr: 'المصروفات', status: 'NOT_ACTIVATED', dependsOn: ['cashboxes', 'chartOfAccounts'] },
  { key: 'revenues', nameAr: 'الإيرادات', status: 'NOT_ACTIVATED', dependsOn: ['cashboxes', 'chartOfAccounts'] },
  { key: 'employees', nameAr: 'الموظفون', status: 'ACTIVE', dependsOn: [] },
  { key: 'advancedPayroll', nameAr: 'الرواتب المتقدمة', status: 'TESTING', dependsOn: ['employees', 'chartOfAccounts'], notes: 'معادلة صافي الراتب مُختبرة فعلياً؛ دورة المرتبات الكاملة غير مبنية' },
  { key: 'userManagement', nameAr: 'إدارة المستخدمين', status: 'NOT_ACTIVATED', dependsOn: [] },
  { key: 'permissions', nameAr: 'الصلاحيات', status: 'NOT_ACTIVATED', dependsOn: ['userManagement'] },
  { key: 'reports', nameAr: 'التقارير', status: 'NOT_ACTIVATED', dependsOn: ['accountingSystem', 'inventoryManagement', 'salesInvoices', 'purchaseInvoices'] },
  { key: 'auditLogs', nameAr: 'سجل العمليات', status: 'NOT_ACTIVATED', dependsOn: [] },
  { key: 'taxManagement', nameAr: 'إدارة الضرائب', status: 'NOT_ACTIVATED', dependsOn: ['products', 'salesInvoices', 'purchaseInvoices'] },
  { key: 'systemSettings', nameAr: 'إعدادات النظام', status: 'NOT_ACTIVATED', dependsOn: [] },
];