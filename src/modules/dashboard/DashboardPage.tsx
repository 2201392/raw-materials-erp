import { useEffect, useState } from 'react';
import { dashboardService } from '../../services/dashboard.service';
import { StatCard, Card } from '../../components/ui';
import type { DashboardMetrics } from '../../types/core';

export function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);

  useEffect(() => {
    dashboardService.metrics().then(setMetrics);
  }, []);

  if (!metrics) return <p className="text-slate-400">جارِ التحميل...</p>;

  const customerBalance = Number(metrics.totalCustomerBalance) || 0;
  const supplierBalance = Number(metrics.totalSupplierBalance) || 0;
  const maxBalance = Math.max(customerBalance, supplierBalance, 1);
  const barHeight = (v: number) => Math.max(0, Math.round(((Number(v) || 0) / maxBalance) * 90));

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-navy-800">لوحة التحكم</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="عدد العملاء" value={Number(metrics.totalCustomers) || 0} />
        <StatCard label="عدد الموردين" value={Number(metrics.totalSuppliers) || 0} />
        <StatCard label="عدد المخازن" value={Number(metrics.totalWarehouses) || 0} />
        <StatCard label="أرصدة العملاء" value={`${customerBalance.toLocaleString('ar-EG')} ج.م`} />
      </div>
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-slate-600">رصيد العملاء مقابل الموردين</p>
        <svg viewBox="0 0 300 120" className="w-full max-w-md">
          <rect
            x="20"
            y={120 - barHeight(customerBalance)}
            width="80"
            height={barHeight(customerBalance)}
            fill="#2b4986"
            rx="4"
          />
          <rect
            x="160"
            y={120 - barHeight(supplierBalance)}
            width="80"
            height={barHeight(supplierBalance)}
            fill="#88a2d8"
            rx="4"
          />
          <text x="60" y="114" textAnchor="middle" fontSize="10" fill="#334155">عملاء</text>
          <text x="200" y="114" textAnchor="middle" fontSize="10" fill="#334155">موردون</text>
        </svg>
      </Card>
      <p className="text-xs text-slate-400">
        الأرقام أعلاه محسوبة مباشرة من بيانات العملاء والموردين والمخازن الحالية، وليست قيماً ثابتة.
      </p>
    </div>
  );
}