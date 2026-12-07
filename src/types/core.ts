export interface Warehouse {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  isDemoData: boolean;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  contactPerson?: string;
  phone: string;
  email?: string;
  address?: string;
  createdAt?: string;
  balance: number;
  status: 'active' | 'inactive';
  isDemoData?: boolean;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson?: string;
  phone: string;
  email?: string;
  address?: string;
  createdAt?: string;
  balance: number;
  status: 'active' | 'inactive';
  isDemoData?: boolean;
}

export interface DashboardMetrics {
  totalCustomers: number;
  totalSuppliers: number;
  totalWarehouses: number;
  totalCustomerBalance: number;
  totalSupplierBalance: number;
}
