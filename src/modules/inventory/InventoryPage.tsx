import { useEffect, useState } from 'react';
import {
  inventoryService,
  type GlobalStockRow,
  type StockMovementRow,
} from '../../services/inventory.service';
import { Card, Badge, Input } from '../../components/ui';

const MOVEMENT_LABELS: Record<string, { label: string; tone: 'success' | 'danger' | 'warning' }> = {
  receipt: { label: 'توريد مشتريات', tone: 'success' },
  transfer_in: { label: 'تحويل وارد', tone: 'success' },
  adjustment_in: { label: 'تسوية بالزيادة', tone: 'success' },
  sale: { label: 'صرف مبيعات', tone: 'danger' },
  transfer_out: { label: 'تحويل صادر', tone: 'warning' },
  adjustment_out: { label: 'تسوية بالخصم', tone: 'danger' },
};

export function InventoryPage() {
  const [balances, setBalances] = useState<GlobalStockRow[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    (async () => {
      try {
        setErrorMsg('');
        const [b, m] = await Promise.all([
          inventoryService.allStockBalances(),
          inventoryService.recentMovements(),
        ]);
        setBalances(b);
        setMovements(m);
      } catch (err) {
        setErrorMsg((err as { message?: string } | null)?.message || 'تعذر تحميل بيانات المخزون');
      }
    })();
  }, []);

  const q = search.trim().toLowerCase();
  const filtered = balances.filter(
    (r) =>
      r.productName.toLowerCase().includes(q) ||
      r.productCode.toLowerCase().includes(q) ||
      r.warehouseName.toLowerCase().includes(q)
  );

  const totalQty = filtered.reduce((s, r) => s + r.quantity, 0);
  const totalValue = filtered.reduce((s, r) => s + r.totalValue, 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-navy-800">المخزون العام وحركات الأصناف</h1>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-slate-500">عدد الأرصدة النشطة</p>
          <p className="mt-1 text-lg font-bold text-navy-800">{filtered.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">إجمالي الكميات</p>
          <p className="mt-1 text-lg font-bold text-navy-800">{totalQty.toLocaleString('ar-EG')}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">إجمالي قيمة المخزون</p>
          <p className="mt-1 text-lg font-bold text-navy-800">{totalValue.toLocaleString('ar-EG')} ج.م</p>
        </Card>
      </div>

      <Input
        placeholder="بحث بالصنف أو الكود أو اسم المخزن"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">المخزن</th>
              <th className="p-3">الكود</th>
              <th className="p-3">الخامة</th>
              <th className="p-3">الكمية المتاحة</th>
              <th className="p-3">متوسط التكلفة</th>
              <th className="p-3">القيمة</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={`${row.warehouseId}-${row.productId}`} className="border-t border-slate-100">
                <td className="p-3 font-medium text-navy-800">{row.warehouseName}</td>
                <td className="p-3">{row.productCode}</td>
                <td className="p-3">{row.productName}</td>
                <td className="p-3">{row.quantity.toLocaleString('ar-EG')} {row.unit}</td>
                <td className="p-3">{row.averageCost.toLocaleString('ar-EG')} ج.م</td>
                <td className="p-3">{row.totalValue.toLocaleString('ar-EG')} ج.م</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-slate-400">لا توجد أرصدة مخزنية حالياً</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-3 p-4">
        <h2 className="font-bold text-navy-800">آخر حركات المخزون</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-2">التاريخ</th>
                <th className="p-2">نوع الحركة</th>
                <th className="p-2">المخزن</th>
                <th className="p-2">الصنف</th>
                <th className="p-2">الكمية</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => {
                const meta = MOVEMENT_LABELS[m.movementType] ?? { label: m.movementType, tone: 'warning' as const };
                return (
                  <tr key={m.id} className="border-t border-slate-100">
                    <td className="p-2">{new Date(m.createdAt).toLocaleString('ar-EG')}</td>
                    <td className="p-2"><Badge tone={meta.tone}>{meta.label}</Badge></td>
                    <td className="p-2">{m.warehouseName}</td>
                    <td className="p-2">{m.productName}</td>
                    <td className="p-2">{m.quantity.toLocaleString('ar-EG')}</td>
                  </tr>
                );
              })}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-3 text-center text-slate-400">لا توجد حركات مسجلة</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}