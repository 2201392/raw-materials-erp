import { useEffect, useState } from 'react';
import { suppliersService } from '../../services/suppliers.service';
import { customersService } from '../../services/customers.service';
import { warehousesService } from '../../services/warehouses.service';
import {
  inventoryService,
  type ProductOption,
  type SupplierPurchaseRow,
} from '../../services/inventory.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import type { Customer, Supplier, Warehouse } from '../../types/core';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

function fmtDate(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('ar-EG');
}

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [selected, setSelected] = useState<Supplier | null>(null);
  const [purchases, setPurchases] = useState<SupplierPurchaseRow[]>([]);

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  const [editing, setEditing] = useState<Supplier | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  const [receiving, setReceiving] = useState(false);
  const [receiptForm, setReceiptForm] = useState({ warehouseId: '', productId: '', qty: '', unitCost: '' });

  const [directOpen, setDirectOpen] = useState(false);
  const [directForm, setDirectForm] = useState({
    customerId: '',
    productId: '',
    qty: '',
    purchasePrice: '',
    salesPrice: '',
  });

  async function refresh() {
    try {
      setErrorMsg('');
      const [suppList, custList, whList, prodList] = await Promise.all([
        suppliersService.list(),
        customersService.list(),
        warehousesService.list(),
        inventoryService.listProducts(),
      ]);
      setSuppliers(suppList);
      setCustomers(custList);
      setWarehouses(
        whList.map((w) => {
          const raw = w as unknown as Record<string, unknown>;
          return { ...w, isActive: Boolean(raw.isActive ?? raw.is_active ?? true) };
        })
      );
      setProducts(prodList);
      if (selected) {
        const fresh = suppList.find((s) => s.id === selected.id) ?? null;
        setSelected(fresh);
        if (fresh) setPurchases(await inventoryService.supplierPurchases(fresh.id));
      }
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل الموردين'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function openProfile(s: Supplier) {
    try {
      setErrorMsg('');
      setSelected(s);
      setPurchases(await inventoryService.supplierPurchases(s.id));
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل ملف المورد'));
    }
  }

  function openCreate() {
    setErrorMsg('');
    setForm({
      code: nextCode('SUPP', suppliers.map((s) => s.code)),
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
    });
    setCreating(true);
  }

  async function submitCreate() {
    if (!form.code.trim() || !form.name.trim()) {
      setErrorMsg('اكتبي اسم الشركة أو المورد الأول');
      return;
    }
    try {
      setErrorMsg('');
      await suppliersService.create({
        code: form.code.trim(),
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        balance: 0,
        status: 'active',
      });
      setCreating(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حفظ المورد'));
    }
  }

  function openEdit(s: Supplier) {
    setEditing(s);
    setEditForm({
      name: s.name ?? '',
      contactPerson: s.contactPerson ?? '',
      phone: s.phone ?? '',
      email: s.email ?? '',
      address: s.address ?? '',
    });
  }

  async function submitEdit() {
    if (!editing) return;
    try {
      setErrorMsg('');
      await suppliersService.update(editing.id, editForm);
      setEditing(null);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تعديل المورد'));
    }
  }

  async function toggleStatus(s: Supplier) {
    try {
      setErrorMsg('');
      await suppliersService.setStatus(s.id, s.status === 'active' ? 'inactive' : 'active');
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تغيير الحالة'));
    }
  }

  function openReceipt() {
    setErrorMsg('');
    setReceiptForm({
      warehouseId: warehouses.find((w) => w.isActive)?.id ?? '',
      productId: products[0]?.id ?? '',
      qty: '',
      unitCost: '',
    });
    setReceiving(true);
  }

  async function submitReceipt() {
    if (!selected) return;
    const qty = Number(receiptForm.qty);
    const unitCost = Number(receiptForm.unitCost);
    if (!receiptForm.warehouseId || !receiptForm.productId || !Number.isFinite(qty) || qty <= 0 || unitCost < 0) {
      setErrorMsg('كمّلي المخزن والخامة والكمية والسعر');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.postSupplierReceipt({
        supplierId: selected.id,
        warehouseId: receiptForm.warehouseId,
        items: [{ product_id: receiptForm.productId, qty, unit_cost: unitCost }],
      });
      setReceiving(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تأكيد التوريد'));
    }
  }

  function openDirect() {
    setErrorMsg('');
    setDirectForm({
      customerId: customers.find((c) => c.status === 'active')?.id ?? '',
      productId: products[0]?.id ?? '',
      qty: '',
      purchasePrice: '',
      salesPrice: '',
    });
    setDirectOpen(true);
  }

  async function submitDirect() {
    if (!selected) return;
    const qty = Number(directForm.qty);
    const purchasePrice = Number(directForm.purchasePrice);
    const salesPrice = Number(directForm.salesPrice);
    if (
      !directForm.customerId ||
      !directForm.productId ||
      !Number.isFinite(qty) ||
      qty <= 0 ||
      purchasePrice < 0 ||
      salesPrice < 0
    ) {
      setErrorMsg('كمّلي العميل والخامة والكمية وسعر الشراء وسعر البيع');
      return;
    }
    try {
      setErrorMsg('');
      await inventoryService.postDirectDropShip({
        supplierId: selected.id,
        customerId: directForm.customerId,
        productId: directForm.productId,
        qty,
        purchasePrice,
        salesPrice,
      });
      setDirectOpen(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تسجيل التسليم المباشر'));
    }
  }

  if (selected) {
    const purchasesSum = purchases.reduce((sum, p) => sum + p.grandTotal, 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للموردين</Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.name}</h1>
            <p className="text-xs text-slate-400">{selected.code} · تاريخ التسجيل: {fmtDate(selected.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={openReceipt}>+ توريد لمخزن</Button>
            <Button variant="secondary" onClick={openDirect}>+ تسليم مباشر لعميل</Button>
            <Button variant="secondary" onClick={() => openEdit(selected)}>تعديل البيانات</Button>
            <Button variant="danger" onClick={() => toggleStatus(selected)}>
              {selected.status === 'active' ? 'تعطيل' : 'تفعيل'}
            </Button>
          </div>
        </div>

        {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

        <Card className="grid grid-cols-1 gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><span className="text-slate-400">مسؤول التوريد:</span> {selected.contactPerson || '—'}</div>
          <div><span className="text-slate-400">الهاتف:</span> {selected.phone || '—'}</div>
          <div><span className="text-slate-400">البريد:</span> {selected.email || '—'}</div>
          <div><span className="text-slate-400">العنوان:</span> {selected.address || '—'}</div>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Card className="p-4">
            <p className="text-xs text-slate-500">الرصيد الحالي</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{selected.balance.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي التوريدات المعتمدة</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{purchasesSum.toLocaleString('ar-EG')} ج.م</p>
          </Card>
        </div>

        <Card className="space-y-3 p-4">
          <h2 className="font-bold text-navy-800">سجل معاملات المورد</h2>
          {purchases.map((inv) => (
            <div key={inv.id} className="rounded border border-slate-200 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <span>
                  {inv.invoiceNumber}{' '}
                  {inv.isDirect && <Badge tone="warning">مباشر للعميل (دون مخزن)</Badge>}
                </span>
                <span>{inv.grandTotal.toLocaleString('ar-EG')} ج.م</span>
              </div>
              <p className="text-xs text-slate-400">{inv.invoiceDate}</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {inv.items.map((it, idx) => (
                  <li key={idx}>
                    {it.productName} — {it.quantity.toLocaleString('ar-EG')} × {it.unitPrice.toLocaleString('ar-EG')} ج.م
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {purchases.length === 0 && <p className="text-center text-sm text-slate-400">لا توجد توريدات مسجلة بعد</p>}
        </Card>

        {receiving && (
          <Modal title={`توريد لمخزن من: ${selected.name}`} onClose={() => setReceiving(false)}>
            <div className="space-y-3">
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={receiptForm.warehouseId}
                onChange={(e) => setReceiptForm({ ...receiptForm, warehouseId: e.target.value })}
              >
                <option value="">اختاري المخزن المستلم</option>
                {warehouses.filter((w) => w.isActive).map((w) => (
                  <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                ))}
              </select>
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={receiptForm.productId}
                onChange={(e) => setReceiptForm({ ...receiptForm, productId: e.target.value })}
              >
                <option value="">اختاري الخامة</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name} ({p.unitName})</option>
                ))}
              </select>
              <Input placeholder="الكمية" value={receiptForm.qty} onChange={(e) => setReceiptForm({ ...receiptForm, qty: e.target.value })} />
              <Input placeholder="سعر الشراء للوحدة" value={receiptForm.unitCost} onChange={(e) => setReceiptForm({ ...receiptForm, unitCost: e.target.value })} />
              <Button onClick={submitReceipt}>تأكيد التوريد</Button>
            </div>
          </Modal>
        )}

        {directOpen && (
          <Modal title="تسليم مباشر من المورد للعميل (دون مخزن)" onClose={() => setDirectOpen(false)}>
            <div className="space-y-3">
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={directForm.customerId}
                onChange={(e) => setDirectForm({ ...directForm, customerId: e.target.value })}
              >
                <option value="">اختاري العميل المستلم</option>
                {customers.filter((c) => c.status === 'active').map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                ))}
              </select>
              <select
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                value={directForm.productId}
                onChange={(e) => setDirectForm({ ...directForm, productId: e.target.value })}
              >
                <option value="">اختاري الخامة</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.code} — {p.name} ({p.unitName})</option>
                ))}
              </select>
              <Input placeholder="الكمية" value={directForm.qty} onChange={(e) => setDirectForm({ ...directForm, qty: e.target.value })} />
              <Input placeholder="سعر الشراء من المورد" value={directForm.purchasePrice} onChange={(e) => setDirectForm({ ...directForm, purchasePrice: e.target.value })} />
              <Input placeholder="سعر البيع للعميل" value={directForm.salesPrice} onChange={(e) => setDirectForm({ ...directForm, salesPrice: e.target.value })} />
              <Button onClick={submitDirect}>تأكيد التسليم المباشر</Button>
            </div>
          </Modal>
        )}

        {editing && (
          <Modal title={`تعديل: ${editing.name}`} onClose={() => setEditing(null)}>
            <div className="space-y-3">
              <Input placeholder="اسم الشركة / المورد" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <Input placeholder="مسؤول التوريد" value={editForm.contactPerson} onChange={(e) => setEditForm({ ...editForm, contactPerson: e.target.value })} />
              <Input placeholder="رقم التواصل" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              <Input placeholder="البريد الإلكتروني (اختياري)" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              <Input placeholder="العنوان" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
              <Button onClick={submitEdit}>حفظ التعديلات</Button>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = suppliers.filter(
    (s) =>
      String(s.name ?? '').toLowerCase().includes(q) ||
      String(s.code ?? '').toLowerCase().includes(q) ||
      String(s.phone ?? '').toLowerCase().includes(q) ||
      String(s.contactPerson ?? '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy-800">الموردون</h1>
        <Button onClick={openCreate}>+ إضافة مورد</Button>
      </div>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}
      <Input
        placeholder="بحث بالشركة أو المسؤول أو الكود أو الهاتف"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />
      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">الكود</th>
              <th className="p-3">الشركة / المورد</th>
              <th className="p-3">مسؤول التوريد</th>
              <th className="p-3">الهاتف</th>
              <th className="p-3">تاريخ التسجيل</th>
              <th className="p-3">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr
                key={s.id}
                onDoubleClick={() => openProfile(s)}
                className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
              >
                <td className="p-3">{s.code}</td>
                <td className="p-3 font-medium text-navy-800">
                  <button type="button" onClick={() => openProfile(s)} className="hover:underline">
                    {s.name}
                  </button>
                </td>
                <td className="p-3">{s.contactPerson || '—'}</td>
                <td className="p-3">{s.phone || '—'}</td>
                <td className="p-3">{fmtDate(s.createdAt)}</td>
                <td className="p-3">
                  <Badge tone={s.status === 'active' ? 'success' : 'danger'}>
                    {s.status === 'active' ? 'نشط' : 'معطل'}
                  </Badge>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-slate-400">لا توجد نتائج مطابقة</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {creating && (
        <Modal title="إضافة مورد" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            <Input placeholder="كود المورد" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <Input placeholder="اسم الشركة / المورد" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="مسؤول التوريد" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            <Input placeholder="رقم التواصل" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input placeholder="البريد الإلكتروني (اختياري)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input placeholder="العنوان" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <Button onClick={submitCreate}>حفظ</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}