import { useState, type ReactNode } from 'react';
import { moduleActivation, type ModuleKey } from '../config/moduleActivation';
import { systemResetService } from '../services/systemReset.service';

interface NavItem {
  key: ModuleKey | 'activationCenter';
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'لوحة التحكم', icon: '📊' },
  { key: 'customers', label: 'العملاء', icon: '👥' },
  { key: 'suppliers', label: 'الموردون', icon: '🚚' },
  { key: 'warehouses', label: 'المخازن', icon: '🏬' },
  { key: 'products', label: 'المنتجات', icon: '📦' },
  { key: 'inventoryManagement', label: 'المخزون', icon: '📋' },
  { key: 'purchaseOrders', label: 'المشتريات', icon: '🧾' },
  { key: 'salesOrders', label: 'المبيعات', icon: '💰' },
  { key: 'salesInvoices', label: 'الفواتير', icon: '🧮' },
  { key: 'accountingSystem', label: 'الحسابات', icon: '📒' },
  { key: 'expenses', label: 'المصروفات', icon: '💸' },
  { key: 'employees', label: 'الموظفون', icon: '🧑‍💼' },
  { key: 'advancedPayroll', label: 'المرتبات', icon: '🏦' },
  { key: 'reports', label: 'التقارير', icon: '📈' },
  { key: 'systemSettings', label: 'الإعدادات', icon: '⚙️' },
];

function getVisibleNavItems(): NavItem[] {
  const activeItems = NAV_ITEMS.filter((item) => moduleActivation[item.key as ModuleKey]);
  return [...activeItems, { key: 'activationCenter', label: 'مركز تفعيل الوحدات', icon: '🧩' }];
}

export function Sidebar({ current, onNavigate }: { current: string; onNavigate: (key: string) => void }) {
  return (
    <aside className="hidden w-64 shrink-0 border-l border-slate-200 bg-white md:block">
      <div className="px-4 py-5 text-lg font-extrabold text-navy-800">
        RAW MATERIALS <span className="text-navy-400">ERP</span>
      </div>
      <nav className="space-y-1 px-2">
        {NAV_ITEMS.map((item) => {
          const active = moduleActivation[item.key as ModuleKey];
          if (!active) return null;
          return (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                current === item.key ? 'bg-navy-700 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          );
        })}
        <div className="my-2 border-t border-slate-100" />
        <button
          onClick={() => onNavigate('activationCenter')}
          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
            current === 'activationCenter' ? 'bg-navy-700 text-white' : 'text-slate-500 hover:bg-slate-100'
          }`}
        >
          <span>🧩</span> مركز تفعيل الوحدات
        </button>
      </nav>
    </aside>
  );
}

export function MobileNav({ current, onNavigate }: { current: string; onNavigate: (key: string) => void }) {
  const items = getVisibleNavItems();
  return (
    <nav
      aria-label="التنقل السريع"
      className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onNavigate(item.key)}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            current === item.key ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <span>{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

export function Topbar() {
  const [resetting, setResetting] = useState(false);

  async function handleResetData() {
    if (resetting) return;
    if (!window.confirm('هل أنت متأكد من تصفير جميع العملاء والموردين والمخازن؟')) return;
    try {
      setResetting(true);
      await systemResetService.resetAll();
      window.location.reload();
    } catch (err) {
      const msg = (err as { message?: string } | null)?.message || 'تعذر تصفير البيانات';
      window.alert(msg);
    } finally {
      setResetting(false);
    }
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:px-6">
      <span className="text-sm font-semibold text-navy-800">نظام إدارة الخامات</span>
      <button
        type="button"
        disabled={resetting}
        onClick={handleResetData}
        className="rounded border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {resetting ? 'جارِ التصفير...' : 'تصفير البيانات'}
      </button>
    </header>
  );
}

export function AppShell({
  current,
  onNavigate,
  children,
}: {
  current: string;
  onNavigate: (key: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50" dir="rtl">
      <Sidebar current={current} onNavigate={onNavigate} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <MobileNav current={current} onNavigate={onNavigate} />
        <main className="flex-1 overflow-x-auto p-4 md:p-6">{children}</main>
        <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500">
         Developed By:{' '}
          <a
            href="https://www.linkedin.com/in/mariam-mahmoud-mohamed-a913a4283/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-navy-800 underline"
          >
            Mariam Mahmoud
          </a>
        </footer>
      </div>
    </div>
  );
}