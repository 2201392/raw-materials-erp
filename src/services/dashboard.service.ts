import { customersService } from './customers.service';
import { suppliersService } from './suppliers.service';
import { warehousesService } from './warehouses.service';
import type { DashboardMetrics } from '../types/core';

export const dashboardService = {
  // كل الأرقام هنا محسوبة مباشرة من بيانات العملاء/الموردين/المخازن الحالية — وليست قيماً ثابتة
  async metrics(): Promise<DashboardMetrics> {
    const [customers, suppliers, warehouses] = await Promise.all([
      customersService.list(),
      suppliersService.list(),
      warehousesService.list(),
    ]);
    return {
      totalCustomers: customers.length,
      totalSuppliers: suppliers.length,
      totalWarehouses: warehouses.length,
      totalCustomerBalance: customers.reduce((s, c) => s + c.balance, 0),
      totalSupplierBalance: suppliers.reduce((s, c) => s + c.balance, 0),
    };
  },
};
