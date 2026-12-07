import { useEffect, useState } from 'react';
import { warehousesService } from '../../services/warehouses.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import type { Warehouse } from '../../types/core';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

export function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<Warehouse | null>(null);
  const [stock, setStock] = useState<{ productName: string; quantity: number; unit: string }[]>([]);
  const [form, setForm] = useState({ code: '', name: '' });

  async function refresh() {
    try {
      setErrorMsg('');
      const rows = await warehousesService.list();
      setWarehouses(
        rows.map((w) => {
          const raw = w as unknown as Record<string, unknown>;
          return {
            ...w,
            code: String(raw.code ?? ''),
            name: String(raw.name ?? ''),
            isActive: Boolean(raw.isActive ?? raw.is_active ?? true),
          };
        })
      );
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل المخازن'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setErrorMsg('');
    setForm({
      code: nextCode('WH', warehouses.map((w) => w.code), 3),
      name: '',
    });
    setCreating(true);
  }

  async function openDetail(w: Warehouse) {
    setDetail(w);
    setStock(await warehousesService.stockOf(w.id));
  }

  async function submitCreate() {
    if (!form.code.trim() || !form.name.trim()) {
      setErrorMsg('اكتبي كود المخزن واسمه الأول');
      return;
    }
    try {
      setErrorMsg('');
      await warehousesService.create({ code: form.code.trim(), name: form.name.trim(), isActive: true });
      setCreating(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حفظ المخزن'));
    }
  }

  async function toggleActive(w: Warehouse) {
    try {
      setErrorMsg('');
      await warehousesService.update(w.id, { isActive: !w.isActive });
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحديث حالة المخزن'));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy-800">المخازن</h1>
        <Button onClick={openCreate}>+ إضافة مخزن</Button>
      </div>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {warehouses.map((w) => (
          <Card key={w.id} className="p-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-navy-800">{w.name}</p>
              <Badge tone={w.isActive ? 'success' : 'danger'}>{w.isActive ? 'نشط' : 'معطل'}</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-400">{w.code}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" onClick={() => openDetail(w)}>التفاصيل</Button>
              <Button variant="danger" onClick={() => toggleActive(w)}>
                {w.isActive ? 'تعطيل' : 'تفعيل'}
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {creating && (
        <Modal title="إضافة مخزن" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            <Input placeholder="كود المخزن" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <Input placeholder="اسم المخزن" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Button onClick={submitCreate}>حفظ</Button>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={`محتويات: ${detail.name}`} onClose={() => setDetail(null)}>
          <table className="w-full text-right text-sm">
            <thead className="text-slate-500">
              <tr>
                <th className="p-2">المنتج</th>
                <th className="p-2">الكمية</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((s, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="p-2">{s.productName}</td>
                  <td className="p-2">{s.quantity} {s.unit}</td>
                </tr>
              ))}
              {stock.length === 0 && (
                <tr>
                  <td colSpan={2} className="p-2 text-slate-400">لا توجد بيانات مخزون لهذا المخزن</td>
                </tr>
              )}
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}