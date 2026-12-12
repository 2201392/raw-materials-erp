import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import {
  inventoryService,
  type ProductOption,
  type UnitOption,
} from '../../services/inventory.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Input, Modal } from '../../components/ui';

export function ProductsPage() {
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    defaultPrice: '',
    baseUnitId: '',
    packUnitId: '',
    packsPerBaseUnit: '',
  });

  async function refresh() {
    try {
      setErrorMsg('');
      const [pList, uList] = await Promise.all([
        inventoryService.listProducts(),
        inventoryService.listUnits(),
      ]);
      setProducts(pList);
      setUnits(uList);
    } catch (err) {
      setErrorMsg((err as { message?: string } | null)?.message || 'تعذر تحميل الخامات');
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setErrorMsg('');
    const tonUnit = units.find((u) => u.code === 'ton') ?? units[0];
    setForm({
      code: nextCode('PRD', products.map((p) => p.code)),
      name: '',
      defaultPrice: '',
      baseUnitId: tonUnit?.id ?? '',
      packUnitId: '',
      packsPerBaseUnit: '',
    });
    setCreating(true);
  }

  async function submitCreate() {
    if (!form.code.trim() || !form.name.trim() || !form.baseUnitId) {
      setErrorMsg('اكتبي كود الخامة واسمها واختاري الوحدة الأساسية');
      return;
    }
    const count = Number(form.packsPerBaseUnit);
    if (form.packUnitId && (!Number.isFinite(count) || count <= 0)) {
      setErrorMsg('اكتبي عدد الكراتين أو الشكاير في الوحدة الأساسية (مثال: 40)');
      return;
    }
    try {
      setErrorMsg('');
      const created = await inventoryService.createProduct({
        code: form.code,
        name: form.name,
        baseUnitId: form.baseUnitId,
        packUnitId: form.packUnitId || undefined,
        packsPerBaseUnit: form.packUnitId ? count : undefined,
      });
      if (supabase && Number(form.defaultPrice) > 0) {
        await supabase
          .from('products')
          .update({ default_unit_price: Number(form.defaultPrice) })
          .eq('id', created.id);
      }
      setCreating(false);
      await refresh();
    } catch (err) {
      setErrorMsg((err as { message?: string } | null)?.message || 'تعذر حفظ الخامة');
    }
  }

  async function deleteProduct(p: ProductOption) {
    if (!supabase) return;
    if (!window.confirm(`حذف الخامة "${p.name}"؟`)) return;
    try {
      setErrorMsg('');
      const { error } = await supabase.from('products').delete().eq('id', p.id);
      if (error) throw error;
      await refresh();
    } catch {
      setErrorMsg('لا يمكن حذف خامة عليها رصيد أو حركات مسجلة في المخازن');
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = products.filter(
    (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-navy-800">تعريف الخامات</h1>
          <p className="text-xs text-slate-400">عدد الخامات المعرّفة: {products.length}</p>
        </div>
        <Button onClick={openCreate}>+ إضافة خامة جديدة</Button>
      </div>

      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <Input
        placeholder="بحث باسم الخامة أو الكود"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">الكود</th>
              <th className="p-3">اسم الخامة</th>
              <th className="p-3">الوحدة الأساسية</th>
              <th className="p-3">وحدة التعبئة</th>
              <th className="p-3">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-slate-100">
                <td className="p-3">{p.code}</td>
                <td className="p-3 font-medium text-navy-800">{p.name}</td>
                <td className="p-3">{p.unitName}</td>
                <td className="p-3">
                  {p.packUnitName ? `${p.packsPerBaseUnit} ${p.packUnitName} = 1 ${p.unitName}` : '—'}
                </td>
                <td className="p-3">
                  <Button variant="danger" onClick={() => deleteProduct(p)}>حذف</Button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="p-4 text-center text-slate-400">لا توجد خامات مسجلة</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {creating && (
        <Modal title="تعريف خامة جديدة" onClose={() => setCreating(false)}>
          <div className="space-y-3 text-sm">
            <Input placeholder="كود الخامة" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <Input placeholder="اسم الخامة (مثال: كاكاو ماليزي)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="السعر الافتراضي للوحدة (اختياري)" value={form.defaultPrice} onChange={(e) => setForm({ ...form, defaultPrice: e.target.value })} />

            <label className="block text-xs text-slate-500">الوحدة الأساسية</label>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.baseUnitId}
              onChange={(e) => setForm({ ...form, baseUnitId: e.target.value })}
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>{u.nameAr}</option>
              ))}
            </select>

            <label className="block text-xs text-slate-500">وحدة تعبئة فرعية (شيكارة / كرتونة)</label>
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.packUnitId}
              onChange={(e) => setForm({ ...form, packUnitId: e.target.value })}
            >
              <option value="">بدون وحدة تعبئة</option>
              {units.filter((u) => u.id !== form.baseUnitId).map((u) => (
                <option key={u.id} value={u.id}>{u.nameAr}</option>
              ))}
            </select>

            {form.packUnitId && (
              <Input
                placeholder="كام كرتونة أو شيكارة تساوي 1 وحدة أساسية؟ (مثال: 40)"
                value={form.packsPerBaseUnit}
                onChange={(e) => setForm({ ...form, packsPerBaseUnit: e.target.value })}
              />
            )}
            <Button onClick={submitCreate}>حفظ الخامة</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}