import { useEffect, useState } from 'react';
import { warehousesService } from '../../services/warehouses.service';
import {
  inventoryService,
  type ProductOption,
  type UnitOption,
  type WarehouseStockRow,
} from '../../services/inventory.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import type { Warehouse } from '../../types/core';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

export function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ code: '', name: '' });

  const [creatingProduct, setCreatingProduct] = useState(false);
  const [productForm, setProductForm] = useState({ code: '', name: '', baseUnitId: '' });

  const [selected, setSelected] = useState<Warehouse | null>(null);
  const [stock, setStock] = useState<WarehouseStockRow[]>([]);
  const [adjForm, setAdjForm] = useState({ productId: '', delta: '', unitCost: '', reason: '' });
  const [trForm, setTrForm] = useState({ toWarehouseId: '', productId: '', qty: '' });

  async function refresh() {
    try {
      setErrorMsg('');
      const [rows, prodList, unitList] = await Promise.all([
        warehousesService.list(),
        inventoryService.listProducts(),
        inventoryService.listUnits(),
      ]);
      const normalized = rows.map((w) => {
        const raw = w as unknown as Record<string, unknown>;
        return {
          ...w,
          code: String(raw.code ?? ''),
          name: String(raw.name ?? ''),
          isActive: Boolean(raw.isActive ?? raw.is_active ?? true),
        };
      });
      setWarehouses(normalized);
      setProducts(prodList);
      setUnits(unitList);
      if (selected) {
        const fresh = normalized.find((w) => w.id === selected.id) ?? null;
        setSelected(fresh);
      }
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل المخازن'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function loadWarehouseView(w: Warehouse) {
    const rows = await inventoryService.warehouseStock(w.id);
    setStock(rows);
    const firstProdId = rows[0]?.productId ?? products[0]?.id ?? '';
    const otherWhId = warehouses.find((item) => item.id !== w.id && item.isActive)?.id ?? '';
    setAdjForm({ productId: firstProdId, delta: '', unitCost: '', reason: '' });
    setTrForm({ toWarehouseId: otherWhId, productId: rows[0]?.productId ?? '', qty: '' });
  }

  async function openWarehouse(w: Warehouse) {
    try {
      setErrorMsg('');
      setSelected(w);
      await loadWarehouseView(w);
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل صفحة المخزن'));
    }
  }

  function openCreate() {
    setErrorMsg('');
    setForm({ code: nextCode('WH', warehouses.map((w) => w.code), 3), name: '' });
    setCreating(true);
  }

  function openCreateProduct() {
    setErrorMsg('');
    setProductForm({
      code: nextCode('PRD', products.map((p) => p.code)),
      name: '',
      baseUnitId: units[0]?.id ?? '',
    });
    setCreatingProduct(true);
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

  async function submitCreateProduct() {
    if (!productForm.code.trim() || !productForm.name.trim() || !productForm.baseUnitId) {
      setErrorMsg('اكتبي كود الخامة واسمها واختاري الوحدة');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.createProduct(productForm);
      setCreatingProduct(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حفظ الخامة'));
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

  async function submitAdjustment() {
    if (!selected) return;
    const delta = Number(adjForm.delta);
    if (!adjForm.productId || !Number.isFinite(delta) || delta === 0) {
      setErrorMsg('اختاري الخامة واكتبي كمية موجبة أو سالبة لا تساوي صفراً');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.adjustStock({
        warehouseId: selected.id,
        productId: adjForm.productId,
        delta,
        reason: adjForm.reason,
        unitCost: adjForm.unitCost.trim() ? Number(adjForm.unitCost) : undefined,
      });
      await loadWarehouseView(selected);
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تنفيذ التسوية'));
    }
  }

  async function submitTransfer() {
    if (!selected) return;
    const qty = Number(trForm.qty);
    if (!trForm.toWarehouseId || !trForm.productId || !Number.isFinite(qty) || qty <= 0) {
      setErrorMsg('اختاري المخزن المستلم والخامة واكتبي كمية أكبر من صفر');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.transferStock({
        fromWarehouseId: selected.id,
        toWarehouseId: trForm.toWarehouseId,
        productId: trForm.productId,
        qty,
      });
      await loadWarehouseView(selected);
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحويل البضاعة'));
    }
  }

  if (selected) {
    const totalQty = stock.reduce((s, r) => s + r.quantity, 0);
    const totalValue = stock.reduce((s, r) => s + r.totalValue, 0);
    const otherWarehouses = warehouses.filter((w) => w.id !== selected.id && w.isActive);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للمخازن</Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.name}</h1>
            <p className="text-xs text-slate-400">{selected.code}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={openCreateProduct}>+ تعريف خامة</Button>
            <Button variant="danger" onClick={() => toggleActive(selected)}>
              {selected.isActive ? 'تعطيل' : 'تفعيل'}
            </Button>
          </div>
        </div>

        {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs text-slate-500">عدد الأنواع</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{stock.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي الكميات</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{totalQty.toLocaleString('ar-EG')}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">قيمة المخزن</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{totalValue.toLocaleString('ar-EG')} ج.م</p>
          </Card>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">الصنف</th>
                <th className="p-3">الكمية</th>
                <th className="p-3">متوسط التكلفة</th>
                <th className="p-3">القيمة</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((s) => (
                <tr key={s.productId} className="border-t border-slate-100">
                  <td className="p-3">{s.productName}</td>
                  <td className="p-3">{s.quantity.toLocaleString('ar-EG')} {s.unit}</td>
                  <td className="p-3">{s.averageCost.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">{s.totalValue.toLocaleString('ar-EG')} ج.م</td>
                </tr>
              ))}
              {stock.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-400">المخزن فارغ حالياً</td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-bold text-navy-800">تسوية كمية (+ إضافة / - خصم)</h2>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={adjForm.productId}
              onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value })}
            >
              <option value="">اختاري الخامة</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.code} — {p.name}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="الكمية (50 أو -5)" value={adjForm.delta} onChange={(e) => setAdjForm({ ...adjForm, delta: e.target.value })} />
              <Input placeholder="تكلفة الوحدة (اختياري)" value={adjForm.unitCost} onChange={(e) => setAdjForm({ ...adjForm, unitCost: e.target.value })} />
            </div>
            <Input placeholder="سبب التسوية" value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} />
            <Button variant="secondary" onClick={submitAdjustment}>تسجيل التسوية</Button>
          </Card>

          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-bold text-navy-800">تحويل لمخزن آخر</h2>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={trForm.toWarehouseId}
              onChange={(e) => setTrForm({ ...trForm, toWarehouseId: e.target.value })}
            >
              <option value="">اختاري المخزن المستلم</option>
              {otherWarehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
              ))}
            </select>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={trForm.productId}
              onChange={(e) => setTrForm({ ...trForm, productId: e.target.value })}
            >
              <option value="">اختاري الخامة المتوفرة</option>
              {stock.map((s) => (
                <option key={s.productId} value={s.productId}>{s.productName} ({s.quantity} {s.unit})</option>
              ))}
            </select>
            <Input placeholder="الكمية المحوّلة" value={trForm.qty} onChange={(e) => setTrForm({ ...trForm, qty: e.target.value })} />
            <Button onClick={submitTransfer}>تنفيذ التحويل</Button>
          </Card>
        </div>

        {creatingProduct && (
          <Modal title="تعريف خامة جديدة" onClose={() => setCreatingProduct(false)}>
            <div className="space-y-3">
              <Input placeholder="كود الخامة" value={productForm.code} onChange={(e) => setProductForm({ ...productForm, code: e.target.value })} />
              <Input placeholder="اسم الخامة" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={productForm.baseUnitId}
                onChange={(e) => setProductForm({ ...productForm, baseUnitId: e.target.value })}
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.nameAr} ({u.code})</option>
                ))}
              </select>
              <Button onClick={submitCreateProduct}>حفظ الخامة</Button>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-navy-800">المخازن</h1>
          <p className="text-xs text-slate-400">عدد المخازن: {warehouses.length}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={openCreateProduct}>+ تعريف خامة</Button>
          <Button onClick={openCreate}>+ إضافة مخزن</Button>
        </div>
      </div>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {warehouses.map((w) => (
  <Card key={w.id} className="p-4 transition hover:border-navy-300">
    <div onDoubleClick={() => openWarehouse(w)} className="cursor-pointer">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => openWarehouse(w)}
          className="font-bold text-navy-800 hover:underline"
        >
          {w.name}
        </button>
        <Badge tone={w.isActive ? 'success' : 'danger'}>{w.isActive ? 'نشط' : 'معطل'}</Badge>
      </div>
      <p className="mt-1 text-xs text-slate-400">{w.code}</p>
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

      {creatingProduct && (
        <Modal title="تعريف خامة جديدة" onClose={() => setCreatingProduct(false)}>
          <div className="space-y-3">
            <Input placeholder="كود الخامة" value={productForm.code} onChange={(e) => setProductForm({ ...productForm, code: e.target.value })} />
            <Input placeholder="اسم الخامة" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={productForm.baseUnitId}
              onChange={(e) => setProductForm({ ...productForm, baseUnitId: e.target.value })}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.nameAr} ({u.code})</option>
              ))}
            </select>
            <Button onClick={submitCreateProduct}>حفظ الخامة</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}