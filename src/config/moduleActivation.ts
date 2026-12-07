// ============================================================
// PHASED MODULE ACTIVATION SYSTEM — نقطة تحكم مركزية واحدة
// غيّر القيم هنا فقط؛ لا تُفعّل أي وحدة من داخل ملفات الصفحات مباشرة.
// ============================================================

export type ModuleKey =
  | 'dashboard' | 'customers' | 'warehouses' | 'suppliers'
  | 'products' | 'inventoryManagement' | 'stockMovements' | 'stockTransfers' | 'stockAdjustments'
  | 'purchaseOrders' | 'goodsReceiving' | 'purchaseInvoices'
  | 'salesOrders' | 'salesInvoices' | 'salesReturns' | 'purchaseReturns'
  | 'customerPayments' | 'supplierPayments'
  | 'accountingSystem' | 'chartOfAccounts' | 'generalLedger' | 'journalEntries'
  | 'trialBalance' | 'incomeStatement' | 'balanceSheet' | 'cashFlow'
  | 'cashboxes' | 'bankAccounts'
  | 'expenses' | 'revenues'
  | 'employees' | 'advancedPayroll'
  | 'userManagement' | 'permissions'
  | 'reports' | 'auditLogs' | 'taxManagement' | 'systemSettings';

export type ModuleFlags = Record<ModuleKey, boolean>;

// Phase 1 فقط = true. باقي الوحدات الـ 34 (Part 3 من المواصفة) موجودة بالكامل
// في الـ schema والهيكل، لكنها false افتراضياً حتى تجتاز الاختبار وتُفعَّل
// من Module Activation Center.
export const moduleActivation: ModuleFlags = {
  dashboard: true,
  customers: true,
  warehouses: true,
  suppliers: true,

  products: false,
  inventoryManagement: false,
  stockMovements: false,
  stockTransfers: false,
  stockAdjustments: false,
  purchaseOrders: false,
  goodsReceiving: false,
  purchaseInvoices: false,
  salesOrders: false,
  salesInvoices: false,
  salesReturns: false,
  purchaseReturns: false,
  customerPayments: false,
  supplierPayments: false,
  accountingSystem: false,
  chartOfAccounts: false,
  generalLedger: false,
  journalEntries: false,
  trialBalance: false,
  incomeStatement: false,
  balanceSheet: false,
  cashFlow: false,
  cashboxes: false,
  bankAccounts: false,
  expenses: false,
  revenues: false,
  employees: false,
  advancedPayroll: false,
  userManagement: false,
  permissions: false,
  reports: false,
  auditLogs: false,
  taxManagement: false,
  systemSettings: false,
};

export function isModuleActive(key: ModuleKey): boolean {
  return moduleActivation[key] === true;
}

export const DISABLED_MODULE_MESSAGE =
  'هذه الوحدة جاهزة داخل النظام، ولكن لم يتم تفعيلها بعد.';
