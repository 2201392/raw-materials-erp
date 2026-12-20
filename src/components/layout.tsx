import { useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Users,
  Truck,
  Warehouse,
  Package,
  ClipboardList,
  Receipt,
  BadgeDollarSign,
  Calculator,
  BookOpen,
  Wallet,
  Briefcase,
  Landmark,
  TrendingUp,
  Settings,
  Puzzle,
} from 'lucide-react';
import { moduleActivation, type ModuleKey } from '../config/moduleActivation';
import { systemResetService } from '../services/systemReset.service';

// اللوجو المشترك: الصورة موجودة في public/logo.jpg
export const LOGO_PATH = '/logo.jpg';

export function Logo({ className = 'h-9 w-auto' }: { className?: string }) {
  return (
    <img
      src={LOGO_PATH}
      alt="شعار الشركة"
      className={`object-contain ${className}`}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.display = 'none';
      }}
    />
  );
}

interface NavItem {
  key: ModuleKey | 'activationCenter';
  label: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'لوحة التحكم', icon: <LayoutDashboard className="h-4 w-4" /> },
  { key: 'customers', label: 'العملاء', icon: <Users className="h-4 w-4" /> },
  { key: 'suppliers', label: 'الموردون', icon: <Truck className="h-4 w-4" /> },
  { key: 'warehouses', label: 'المخازن', icon: <Warehouse className="h-4 w-4" /> },
  { key: 'products', label: 'المنتجات', icon: <Package className="h-4 w-4" /> },
  { key: 'inventoryManagement', label: 'المخزون', icon: <ClipboardList className="h-4 w-4" /> },
  { key: 'purchaseOrders', label: 'المشتريات', icon: <Receipt className="h-4 w-4" /> },
  { key: 'salesOrders', label: 'المبيعات', icon: <BadgeDollarSign className="h-4 w-4" /> },
  { key: 'salesInvoices', label: 'الفواتير', icon: <Calculator className="h-4 w-4" /> },
  { key: 'accountingSystem', label: 'الحسابات', icon: <BookOpen className="h-4 w-4" /> },
  { key: 'expenses', label: 'المصروفات', icon: <Wallet className="h-4 w-4" /> },
  { key: 'employees', label: 'الموظفون', icon: <Briefcase className="h-4 w-4" /> },
  { key: 'advancedPayroll', label: 'المرتبات', icon: <Landmark className="h-4 w-4" /> },
  { key: 'reports', label: 'التقارير', icon: <TrendingUp className="h-4 w-4" /> },
  { key: 'systemSettings', label: 'الإعدادات', icon: <Settings className="h-4 w-4" /> },
];

function getVisibleNavItems(): NavItem[] {
  const activeItems = NAV_ITEMS.filter((item) => moduleActivation[item.key as ModuleKey]);
  return [...activeItems, { key: 'activationCenter', label: 'مركز تفعيل الوحدات', icon: <Puzzle className="h-4 w-4" /> }];
}

export function Sidebar({ current, onNavigate }: { current: string; onNavigate: (key: string) => void }) {
  return (
    <aside className="hidden w-64 shrink-0 border-l border-slate-200/90 bg-white/95 backdrop-blur md:block">
      <div className="flex flex-col items-center gap-2 border-b border-slate-100 px-4 py-5 text-lg font-extrabold text-navy-800">
        <Logo className="h-16 w-auto" />
        <span>
          RAW MATERIALS <span className="text-navy-400">ERP</span>
        </span>
      </div>
      <nav className="space-y-1 px-2 py-3" aria-label="القائمة الرئيسية">
        {NAV_ITEMS.map((item) => {
          const active = moduleActivation[item.key as ModuleKey];
          if (!active) return null;
          const isCurrent = current === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`group relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-500 ${
                isCurrent
                  ? 'bg-navy-700 text-white shadow-sm'
                  : 'text-slate-600 hover:-translate-x-1 hover:bg-slate-100 hover:text-navy-800'
              }`}
            >
              <span
                className={`transition-transform duration-200 ${
                  isCurrent ? 'scale-105 text-white' : 'text-slate-400 group-hover:scale-110 group-hover:text-navy-700'
                }`}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
              {isCurrent && (
                <span className="mr-auto h-4 w-1 rounded-full bg-white/80" />
              )}
            </button>
          );
        })}
        <div className="my-2 border-t border-slate-100" />
        <button
          type="button"
          onClick={() => onNavigate('activationCenter')}
          className={`group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-500 ${
            current === 'activationCenter'
              ? 'bg-navy-700 text-white shadow-sm'
              : 'text-slate-500 hover:-translate-x-1 hover:bg-slate-100 hover:text-navy-800'
          }`}
        >
          <span className="transition-transform duration-200 group-hover:rotate-45">
            <Puzzle className="h-4 w-4" />
          </span>
          <span>مركز تفعيل الوحدات</span>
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
          className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95 ${
            current === item.key ? 'bg-navy-700 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
    if (!window.confirm('هل أنت متأكد من تصفير جميع البيانات؟')) return;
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
    <header className="flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:px-6">
      <div className="flex items-center gap-2">
        {/* اللوجو في الموبايل بس، لأن الـ Sidebar مخفي هناك */}
        <span className="md:hidden">
          <Logo className="h-8 w-auto" />
        </span>
        <span className="text-sm font-semibold text-navy-800">نظام إدارة الخامات</span>
      </div>
      <button
        type="button"
        disabled={resetting}
        onClick={handleResetData}
        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 transition-all duration-150 hover:bg-red-50 active:scale-95 disabled:opacity-50"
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
        <main className="flex-1 overflow-x-auto p-4 md:p-6">
          <div key={current} className="erp-page-enter">
            {children}
          </div>
        </main>
        <footer className="border-t border-slate-200 bg-white px-4 py-3 text-center text-xs text-slate-500">
          Developed By:{' '}
          <a
            href="https://www.linkedin.com/in/mariam-mahmoud-mohamed-a913a4283/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-navy-800 underline transition-colors hover:text-navy-600"
          >
            Mariam Mahmoud
          </a>
        </footer>
      </div>
    </div>
  );
}