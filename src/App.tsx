import { useState } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { AppShell } from './components/layout';
import { ModuleDisabledNotice } from './components/ModuleDisabledNotice';
import { moduleActivation, type ModuleKey } from './config/moduleActivation';
import { modulesRegistry } from './config/modulesRegistry';
import { DashboardPage } from './modules/dashboard/DashboardPage';
import { CustomersPage } from './modules/customers/CustomersPage';
import { SuppliersPage } from './modules/suppliers/SuppliersPage';
import { WarehousesPage } from './modules/warehouses/WarehousesPage';
import { ProductsPage } from './modules/products/ProductsPage';
import { EmployeesPage } from './modules/employees/EmployeesPage';
import { InventoryPage } from './modules/inventory/InventoryPage';
import { SalesInvoicesPage } from './modules/sales/SalesInvoicesPage';
import { ActivationCenterPage } from './modules/activation-center/ActivationCenterPage';

type ViewKey = ModuleKey | 'activationCenter';

const PHASE1_PAGES: Partial<Record<ModuleKey, () => JSX.Element>> = {
  dashboard: DashboardPage,
  customers: CustomersPage,
  suppliers: SuppliersPage,
  warehouses: WarehousesPage,
  products: ProductsPage,
  employees: EmployeesPage,
  inventoryManagement: InventoryPage,
  salesInvoices: SalesInvoicesPage,
};

function moduleLabel(key: ModuleKey): string {
  return modulesRegistry.find((m) => m.key === key)?.nameAr ?? key;
}

function ViewRouter({ view }: { view: ViewKey }) {
  if (view === 'activationCenter') return <ActivationCenterPage />;

  if (!moduleActivation[view]) return <ModuleDisabledNotice moduleNameAr={moduleLabel(view)} />;

  const Page = PHASE1_PAGES[view];
  return Page ? <Page /> : <ModuleDisabledNotice moduleNameAr={moduleLabel(view)} />;
}

export default function App() {
  const [view, setView] = useState<ViewKey>('dashboard');
  return (
    <AuthProvider>
      <AppShell current={view} onNavigate={(k) => setView(k as ViewKey)}>
        <ViewRouter view={view} />
      </AppShell>
    </AuthProvider>
  );
}