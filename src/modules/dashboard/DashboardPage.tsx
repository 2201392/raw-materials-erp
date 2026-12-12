import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { isRealMode } from '../../lib/runtimeMode';
import { Card, Badge } from '../../components/ui';

interface RecentOp {
  id: string;
  type: string;
  title: string;
  amountOrQty: string;
  date: string;
}

export function DashboardPage() {
  const [stats, setStats] = useState({
    customersCount: 0,
    suppliersCount: 0,
    warehousesCount: 0,
    stockValue: 0,
    salesTotal: 0,
    purchasesTotal: 0,
    loansTotal: 0,
    adjustmentsCount: 0,
  });
  const [recentOps, setRecentOps] = useState<RecentOp[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    (async () => {
      if (!isRealMode || !supabase) return;
      try {
        setErrorMsg('');
        const [
          { count: cCount },
          { count: sCount },
          { count: wCount },
          { data: balances },
          { data: sales },
          { data: purchases },
          { data: loans },
          { data: movements },
        ] = await Promise.all([
          supabase.from('customers').select('*', { count: 'exact', head: true }),
          supabase.from('suppliers').select('*', { count: 'exact', head: true }),
          supabase.from('warehouses').select('*', { count: 'exact', head: true }),
          supabase.from('stock_balances').select('quantity_base_unit, average_cost'),
          supabase.from('sales_invoices').select('id, invoice_number, grand_total, created_at, customers(name)').order('created_at', { ascending: false }).limit(20),
          supabase.from('purchase_invoices').select('id, invoice_number, grand_total, created_at, suppliers(name)').order('created_at', { ascending: false }).limit(20),
          supabase.from('employee_loans').select('principal_amount').eq('status', 'active'),
          supabase.from('stock_movements').select('id, movement_type, quantity_base_unit, reference_document_type, created_at, products(name), warehouses(name)').order('created_at', { ascending: false }).limit(20),
        ]);

        const stockVal = (balances ?? []).reduce(
          (sum, b) => sum + (Number(b.quantity_base_unit) || 0) * (Number(b.average_cost) || 0),
          0
        );
        const salesSum = (sales ?? []).reduce((sum, s) => sum + (Number(s.grand_total) || 0), 0);
        const purchSum = (purchases ?? []).reduce((sum, p) => sum + (Number(p.grand_total) || 0), 0);
        const loansSum = (loans ?? []).reduce((sum, l) => sum + (Number(l.principal_amount) || 0), 0);
        const adjCount = (movements ?? []).filter((m) =>
          ['adjustment', 'manual_edit', 'manual_delete'].includes(String(m.reference_document_type ?? ''))
        ).length;

        setStats({
          customersCount: cCount ?? 0,
          suppliersCount: sCount ?? 0,
          warehousesCount: wCount ?? 0,
          stockValue: stockVal,
          salesTotal: salesSum,
          purchasesTotal: purchSum,
          loansTotal: loansSum,
          adjustmentsCount: adjCount,
        });

        const ops: RecentOp[] = [
          ...(sales ?? []).slice(0, 5).map((s) => {
            const c = Array.isArray(s.customers) ? s.customers[0] : s.customers;
            return {
              id: `s-${s.id}`,
              type: 'فاتورة بيع',
              title: `${s.invoice_number} — ${(c as { name?: string } | null)?.name ?? ''}`,
              amountOrQty: `${Number(s.grand_total || 0).toLocaleString('ar-EG')} ج.م`,
              date: String(s.created_at),
            };
          }),
          ...(purchases ?? []).slice(0, 5).map((p) => {
            const sup = Array.isArray(p.suppliers) ? p.suppliers[0] : p.suppliers;
            return {
              id: `p-${p.id}`,
              type: 'فاتورة شراء',
              title: `${p.invoice_number} — ${(sup as { name?: string } | null)?.name ?? ''}`,
              amountOrQty: `${Number(p.grand_total || 0).toLocaleString('ar-EG')} ج.م`,
              date: String(p.created_at),
            };
          }),
          ...(movements ?? []).slice(0, 5).map((m) => {
            const prod = Array.isArray(m.products) ? m.products[0] : m.products;
            const wh = Array.isArray(m.warehouses) ? m.warehouses[0] : m.warehouses;
            return {
              id: `m-${m.id}`,
              type: 'حركة مخزون',
              title: `${(prod as { name?: string } | null)?.name ?? ''} (${(wh as { name?: string } | null)?.name ?? ''})`,
              amountOrQty: `${Number(m.quantity_base_unit || 0).toLocaleString('ar-EG')}`,
              date: String(m.created_at),
            };
          }),
        ]
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 10);

        setRecentOps(ops);
      } catch (err) {
        setErrorMsg((err as { message?: string } | null)?.message || 'تعذر تحميل لوحة التحكم');
      }
    })();
  }, []);

  const netCashFlow = stats.salesTotal - stats.purchasesTotal - stats.loansTotal;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-navy-800">لوحة التحكم والملخص العام</h1>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">قيمة المخزون الحالي</p>
          <p className="mt-1 text-lg font-bold text-navy-800">{stats.stockValue.toLocaleString('ar-EG')} ج.م</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">صافي التدفقات النقدية</p>
          <p className={`mt-1 text-lg font-bold ${netCashFlow >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            {netCashFlow.toLocaleString('ar-EG')} ج.م
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">العملاء / الموردون / المخازن</p>
          <p className="mt-1 text-lg font-bold text-navy-800">
            {stats.customersCount} عميل · {stats.suppliersCount} مورد · {stats.warehousesCount} مخزن
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">تسويات المخزون المسجلة</p>
          <p className="mt-1 text-lg font-bold text-navy-800">{stats.adjustmentsCount} تسوية</p>
        </Card>
      </div>

      <Card className="space-y-3 p-4">
        <h2 className="font-bold text-navy-800">سجل آخر العمليات (التقارير الفورية)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-2">النوع</th>
                <th className="p-2">البيان</th>
                <th className="p-2">القيمة / الكمية</th>
                <th className="p-2">التوقيت</th>
              </tr>
            </thead>
            <tbody>
              {recentOps.map((op) => (
                <tr key={op.id} className="border-t border-slate-100">
                  <td className="p-2">
                    <Badge tone={op.type === 'فاتورة بيع' ? 'success' : 'warning'}>{op.type}</Badge>
                  </td>
                  <td className="p-2 font-medium text-navy-800">{op.title}</td>
                  <td className="p-2">{op.amountOrQty}</td>
                  <td className="p-2 text-xs text-slate-400">{new Date(op.date).toLocaleString('ar-EG')}</td>
                </tr>
              ))}
              {recentOps.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-3 text-center text-slate-400">لا توجد عمليات مسجلة بعد</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}