import { demoStore } from './storage';
import type { Customer, Supplier, Warehouse } from '../../types/core';

const demoWarehouses: Warehouse[] = [
  { id: 'wh-a', code: 'WH-A', name: 'مخزن أ', isActive: true, isDemoData: true },
  { id: 'wh-b', code: 'WH-B', name: 'مخزن ب', isActive: true, isDemoData: true },
  { id: 'wh-c', code: 'WH-C', name: 'مخزن ج', isActive: true, isDemoData: true },
  { id: 'wh-d', code: 'WH-D', name: 'مخزن د', isActive: true, isDemoData: true },
];

const demoCustomers: Customer[] = [
  { id: 'c-1', code: 'CUST-0001', name: 'مصنع الأمل للحلويات', phone: '01000000001', balance: 15000, status: 'active', isDemoData: true },
  { id: 'c-2', code: 'CUST-0002', name: 'شركة النيل للمخبوزات', phone: '01000000002', balance: 0, status: 'active', isDemoData: true },
  { id: 'c-3', code: 'CUST-0003', name: 'مصانع الدلتا الغذائية', phone: '01000000003', balance: 42000, status: 'active', isDemoData: true },
];

const demoSuppliers: Supplier[] = [
  { id: 's-1', code: 'SUPP-0001', name: 'المتحدة لاستيراد الزيوت', phone: '01100000001', balance: 0, status: 'active', isDemoData: true },
  { id: 's-2', code: 'SUPP-0002', name: 'جلوبال كاكاو تريدنج', phone: '01100000002', balance: 8000, status: 'active', isDemoData: true },
];

const demoStockByWarehouse: Record<string, { productName: string; quantity: number; unit: string }[]> = {
  'wh-a': [{ productName: 'شورتينج', quantity: 320, unit: 'كجم' }, { productName: 'كاكاو خام', quantity: 180, unit: 'كجم' }],
  'wh-b': [{ productName: 'لبن بودرة', quantity: 410, unit: 'كجم' }],
  'wh-c': [{ productName: 'زبدة كاكاو', quantity: 95, unit: 'كجم' }],
  'wh-d': [{ productName: 'زيت نباتي', quantity: 500, unit: 'كجم' }],
};

export function ensureSeeded(): void {
  if (!demoStore.isSeeded()) {
    demoStore.set('warehouses', demoWarehouses);
    demoStore.set('customers', demoCustomers);
    demoStore.set('suppliers', demoSuppliers);
    demoStore.set('stockByWarehouse', demoStockByWarehouse);
    demoStore.markSeeded();
  }
}

// الزر/الإعداد المطلوب في Part "Demo Data Requirements" لإعادة البيانات التجريبية
export function resetDemoData(): void {
  demoStore.resetAll();
  ensureSeeded();
}
