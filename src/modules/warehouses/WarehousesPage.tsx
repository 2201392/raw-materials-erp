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
  const [productForm, setProductForm] = useState({
    code: '',
    name: '',
    baseUnitId: '',
    packUnitId: '',
    packsPerBaseUnit: '',
  });

  const [selected, setSelected] = useState<Warehouse | null>(null);
  const [stock, setStock] = useState<WarehouseStockRow[]>([]);
  const [adjForm, setAdjForm] = useState({
    productId: '',
    inputMode: 'base' as 'base' | 'pack',
    qtyInput: '',
    unitCost: '',
    reason: '',
  });
  const [trForm, setTrForm] = useState({ toWarehouseId: '', productId: '', qty: '' });

  const [editingItem, setEditingItem] = useState<WarehouseStockRow | null>(null);
  const [editItemForm, setEditItemForm] = useState({ name: '', qty: '', cost: '' });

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
    setAdjForm({ productId: firstProdId, inputMode: 'base', qtyInput: '', unitCost: '', reason: '' });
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
    const tonUnit = units.find((u) => u.code === 'ton') ?? units[0];
    setProductForm({
      code: nextCode('PRD', products.map((p) => p.code)),
      name: '',
      baseUnitId: tonUnit?.id ?? '',
      packUnitId: '',
      packsPerBaseUnit: '',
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
      setErrorMsg('اكتبي كود الخامة واسمها واختاري الوحدة الأساسية');
      return;
    }
    const count = Number(productForm.packsPerBaseUnit);
    if (productForm.packUnitId && (!Number.isFinite(count) || count <= 0)) {
      setErrorMsg('اكتبي عدد الشكاير أو الكراتين في الوحدة الأساسية (مثال: 40)');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.createProduct({
        code: productForm.code,
        name: productForm.name,
        baseUnitId: productForm.baseUnitId,
        packUnitId: productForm.packUnitId || undefined,
        packsPerBaseUnit: productForm.packUnitId ? count : undefined,
      });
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

  const chosenAdjProduct = products.find((p) => p.id === adjForm.productId);
  const rawInputQty = Number(adjForm.qtyInput) || 0;
  const convertedBaseDelta =
    adjForm.inputMode === 'pack' && chosenAdjProduct?.packsPerBaseUnit
      ? rawInputQty / chosenAdjProduct.packsPerBaseUnit
      : rawInputQty;

  async function submitAdjustment() {
    if (!selected) return;
    if (!adjForm.productId || !Number.isFinite(convertedBaseDelta) || convertedBaseDelta === 0) {
      setErrorMsg('اختاري الخامة واكتبي كمية موجبة أو سالبة لا تساوي صفراً');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.adjustStock({
        warehouseId: selected.id,
        productId: adjForm.productId,
        delta: Number(convertedBaseDelta.toFixed(3)),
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

  function openEditStockItem(row: WarehouseStockRow) {
    setErrorMsg('');
    setEditingItem(row);
    setEditItemForm({
      name: row.productName,
      qty: String(row.quantity),
      cost: String(row.averageCost),
    });
  }

  async function submitEditStockItem() {
    if (!selected || !editingItem) return;
    const newQty = Number(editItemForm.qty);
    const newCost = Number(editItemForm.cost);
    if (!editItemForm.name.trim() || !Number.isFinite(newQty) || newQty < 0 || !Number.isFinite(newCost) || newCost < 0) {
      setErrorMsg('تأكدي من الاسم والكمية والسعر بشكل صحيح');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.updateWarehouseStockItem({
        warehouseId: selected.id,
        productId: editingItem.productId,
        newName: editItemForm.name,
        newQty,
        newCost,
      });
      setEditingItem(null);
      await refresh();
      await loadWarehouseView(selected);
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تعديل الصنف في المخزن'));
    }
  }

  async function handleRemoveStockItem(row: WarehouseStockRow) {
    if (!selected) return;
    if (!window.confirm(`حذف "${row.productName}" من ${selected.name}؟`)) return;
    try {
      setErrorMsg('');
      await inventoryService.removeWarehouseStockItem(selected.id, row.productId);
      await loadWarehouseView(selected);
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حذف الصنف من المخزن'));
    }
  }

  if (selected) {
    const totalQty = stock.reduce((s, r) => s + r.quantity, 0);
    const totalPacks = stock.reduce((s, r) => s + (r.packQuantity ?? 0), 0);
    const packLabels = Array.from(
      new Set(stock.map((r) => r.packUnitName).filter((x): x is string => Boolean(x)))
    );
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-slate-500">عدد الأنواع</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{stock.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي الكميات (بالوزن)</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {totalQty.toLocaleString('ar-EG')} طن
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي الكميات (بالعدد)</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {totalPacks > 0
                ? `${totalPacks.toLocaleString('ar-EG')} ${packLabels.length === 1 ? packLabels[0] : 'وحدة'}`
                : '—'}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">قيمة المخزن</p>
            <p className="mt-1 text-lg font-bold text-navy-800">
              {totalValue.toLocaleString('ar-EG')} ج.م
            </p>
          </Card>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">الصنف</th>
                <th className="p-3">الكمية (الوزن / العدد)</th>
                <th className="p-3">سعر الوحدة</th>
                <th className="p-3">القيمة</th>
                <th className="p-3">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((s) => (
                <tr key={s.productId} className="border-t border-slate-100">
                  <td className="p-3 font-medium text-navy-800">{s.productName}</td>
                  <td className="p-3">
                    {s.quantity.toLocaleString('ar-EG')} {s.unit}
                    {s.packQuantity ? (
                      <span className="mr-2 text-xs font-semibold text-slate-600">
                        ({s.packQuantity.toLocaleString('ar-EG')} {s.packUnitName ?? 'وحدة'})
                      </span>
                    ) : null}
                  </td>
                  <td className="p-3">{s.averageCost.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">{s.totalValue.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3 space-x-2 space-x-reverse">
                    <Button variant="secondary" onClick={() => openEditStockItem(s)}>تعديل</Button>
                    <Button variant="danger" onClick={() => handleRemoveStockItem(s)}>حذف</Button>
                  </td>
                </tr>
              ))}
              {stock.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-400">المخزن فارغ حالياً</td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-bold text-navy-800">إضافة / تسوية كمية</h2>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={adjForm.productId}
              onChange={(e) => setAdjForm({ ...adjForm, productId: e.target.value, inputMode: 'base' })}
            >
              <option value="">اختاري الخامة</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name} ({p.unitName}{p.packUnitName ? ` · ${p.packsPerBaseUnit} ${p.packUnitName}` : ''})
                </option>
              ))}
            </select>

            {chosenAdjProduct?.packUnitName && (
              <div className="flex gap-2 text-xs">
                <Button
                  variant={adjForm.inputMode === 'base' ? 'primary' : 'secondary'}
                  onClick={() => setAdjForm({ ...adjForm, inputMode: 'base' })}
                >
                  الإدخال بـ ({chosenAdjProduct.unitName})
                </Button>
                <Button
                  variant={adjForm.inputMode === 'pack' ? 'primary' : 'secondary'}
                  onClick={() => setAdjForm({ ...adjForm, inputMode: 'pack' })}
                >
                  الإدخال بـ ({chosenAdjProduct.packUnitName})
                </Button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Input
                placeholder={
                  adjForm.inputMode === 'pack' && chosenAdjProduct?.packUnitName
                    ? `عدد (${chosenAdjProduct.packUnitName})`
                    : `الكمية (${chosenAdjProduct?.unitName ?? 'وحدة'})`
                }
                value={adjForm.qtyInput}
                onChange={(e) => setAdjForm({ ...adjForm, qtyInput: e.target.value })}
              />
              <Input
                placeholder={`سعر الـ ${chosenAdjProduct?.unitName ?? 'وحدة'}`}
                value={adjForm.unitCost}
                onChange={(e) => setAdjForm({ ...adjForm, unitCost: e.target.value })}
              />
            </div>

            {adjForm.inputMode === 'pack' && chosenAdjProduct?.packUnitName && rawInputQty !== 0 && (
              <p className="rounded bg-slate-50 p-2 text-xs text-navy-800">
                المعادل تلقائياً: <strong>{Number(convertedBaseDelta.toFixed(3))} {chosenAdjProduct.unitName}</strong>
                {Number(adjForm.unitCost) > 0 && (
                  <> · الإجمالي: <strong>{(convertedBaseDelta * Number(adjForm.unitCost)).toLocaleString('ar-EG')} ج.م</strong></>
                )}
              </p>
            )}

            <Input
              placeholder="ملاحظة / سبب (اختياري)"
              value={adjForm.reason}
              onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })}
            />
            <Button variant="secondary" onClick={submitAdjustment}>تسجيل في المخزن</Button>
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

        {editingItem && (
          <Modal title={`تعديل الصنف في ${selected.name}`} onClose={() => setEditingItem(null)}>
            <div className="space-y-3">
              <Input
                placeholder="اسم الخامة"
                value={editItemForm.name}
                onChange={(e) => setEditItemForm({ ...editItemForm, name: e.target.value })}
              />
              <Input
                placeholder={`الكمية (${editingItem.unit})`}
                value={editItemForm.qty}
                onChange={(e) => setEditItemForm({ ...editItemForm, qty: e.target.value })}
              />
              <Input
                placeholder={`سعر الـ ${editingItem.unit} (ج.م)`}
                value={editItemForm.cost}
                onChange={(e) => setEditItemForm({ ...editItemForm, cost: e.target.value })}
              />
              <Button onClick={submitEditStockItem}>حفظ التعديل</Button>
            </div>
          </Modal>
        )}

        {creatingProduct && (
          <Modal title="تعريف خامة جديدة" onClose={() => setCreatingProduct(false)}>
            <div className="space-y-3 text-sm">
              <Input placeholder="كود الخامة" value={productForm.code} onChange={(e) => setProductForm({ ...productForm, code: e.target.value })} />
              <Input placeholder="اسم الخامة" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
              <label className="block text-xs text-slate-500">الوحدة الأساسية (للحساب والتسعير)</label>
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={productForm.baseUnitId}
                onChange={(e) => setProductForm({ ...productForm, baseUnitId: e.target.value })}
              >
                {units.map((u) => (
                  <option key={u.id} value={u.id}>{u.nameAr} ({u.code})</option>
                ))}
              </select>

              <label className="block text-xs text-slate-500">وحدة تعبئة فرعية (اختياري: شيكارة / كرتونة)</label>
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={productForm.packUnitId}
                onChange={(e) => setProductForm({ ...productForm, packUnitId: e.target.value })}
              >
                <option value="">بدون وحدة تعبئة</option>
                {units.filter((u) => u.id !== productForm.baseUnitId).map((u) => (
                  <option key={u.id} value={u.id}>{u.nameAr}</option>
                ))}
              </select>

              {productForm.packUnitId && (
                <Input
                  placeholder="كام وحدة تعبئة تساوي 1 وحدة أساسية؟ (مثال: 40)"
                  value={productForm.packsPerBaseUnit}
                  onChange={(e) => setProductForm({ ...productForm, packsPerBaseUnit: e.target.value })}
                />
              )}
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
                <button type="button" onClick={() => openWarehouse(w)} className="font-bold text-navy-800 hover:underline">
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
          <div className="space-y-3 text-sm">
            <Input placeholder="كود الخامة" value={productForm.code} onChange={(e) => setProductForm({ ...productForm, code: e.target.value })} />
            <Input placeholder="اسم الخامة" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
            <label className="block text-xs text-slate-500">الوحدة الأساسية (للحساب والتسعير)</label>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={productForm.baseUnitId}
              onChange={(e) => setProductForm({ ...productForm, baseUnitId: e.target.value })}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.nameAr} ({u.code})</option>
              ))}
            </select>

            <label className="block text-xs text-slate-500">وحدة تعبئة فرعية (اختياري: شيكارة / كرتونة)</label>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={productForm.packUnitId}
              onChange={(e) => setProductForm({ ...productForm, packUnitId: e.target.value })}
            >
              <option value="">بدون وحدة تعبئة</option>
              {units.filter((u) => u.id !== productForm.baseUnitId).map((u) => (
                <option key={u.id} value={u.id}>{u.nameAr}</option>
              ))}
            </select>

            {productForm.packUnitId && (
              <Input
                placeholder="كام وحدة تعبئة تساوي 1 وحدة أساسية؟ (مثال: 40)"
                value={productForm.packsPerBaseUnit}
                onChange={(e) => setProductForm({ ...productForm, packsPerBaseUnit: e.target.value })}
              />
            )}
            <Button onClick={submitCreateProduct}>حفظ الخامة</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
