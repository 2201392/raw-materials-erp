export const ROLES = [
  'super_admin', 'general_manager', 'accountant', 'warehouse_manager',
  'sales_manager', 'purchasing_officer', 'employee', 'mobile_viewer',
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS_AR: Record<Role, string> = {
  super_admin: 'مدير عام للنظام',
  general_manager: 'المدير العام',
  accountant: 'محاسب',
  warehouse_manager: 'مسؤول مخزن',
  sales_manager: 'مدير مبيعات',
  purchasing_officer: 'مسؤول مشتريات',
  employee: 'موظف',
  mobile_viewer: 'مستخدم موبايل (عرض فقط)',
};
