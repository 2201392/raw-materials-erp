import { useEffect, useState } from 'react';
import { customersService } from '../../services/customers.service';
import { inventoryService, type CustomerSaleRow } from '../../services/inventory.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import type { Customer } from '../../types/core';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

function fmtDate(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('ar-EG');
}

export function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [selected, setSelected] = useState<Customer | null>(null);
  const [sales, setSales] = useState<CustomerSaleRow[]>([]);

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  const [editing, setEditing] = useState<Customer | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  async function refresh() {
    try {
      setErrorMsg('');
      const list = await customersService.list();
      setCustomers(list);
      if (selected) {
        const fresh = list.find((c) => c.id === selected.id) ?? null;
        setSelected(fresh);
      }
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل العملاء'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function openProfile(c: Customer) {
    try {
      setErrorMsg('');
      setSelected(c);
      setSales(await inventoryService.customerSales(c.id));
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل ملف العميل'));
    }
  }

  function openCreate() {
    setErrorMsg('');
    setForm({
      code: nextCode('CUST', customers.map((c) => c.code)),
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
      setErrorMsg('اكتبي اسم العميل أو الشركة الأول');
      return;
    }
    try {
      setErrorMsg('');
      await customersService.create({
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
      setErrorMsg(getErrMsg(err, 'تعذر حفظ العميل'));
    }
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setEditForm({
      name: c.name ?? '',
      contactPerson: c.contactPerson ?? '',
      phone: c.phone ?? '',
      email: c.email ?? '',
      address: c.address ?? '',
    });
  }

  async function submitEdit() {
    if (!editing) return;
    try {
      setErrorMsg('');
      await customersService.update(editing.id, editForm);
      setEditing(null);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تعديل العميل'));
    }
  }

  async function toggleStatus(c: Customer) {
    try {
      setErrorMsg('');
      await customersService.setStatus(c.id, c.status === 'active' ? 'inactive' : 'active');
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تغيير الحالة'));
    }
  }

  if (selected) {
    const salesSum = sales.reduce((sum, s) => sum + s.grandTotal, 0);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للعملاء</Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.name}</h1>
            <p className="text-xs text-slate-400">{selected.code} · تاريخ التسجيل: {fmtDate(selected.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => openEdit(selected)}>تعديل البيانات</Button>
            <Button variant="danger" onClick={() => toggleStatus(selected)}>
              {selected.status === 'active' ? 'تعطيل' : 'تفعيل'}
            </Button>
          </div>
        </div>

        {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

        <Card className="grid grid-cols-1 gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><span className="text-slate-400">المسؤول:</span> {selected.contactPerson || '—'}</div>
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
            <p className="text-xs text-slate-500">إجمالي المعاملات المسجلة</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{salesSum.toLocaleString('ar-EG')} ج.م</p>
          </Card>
        </div>

        <Card className="space-y-3 p-4">
          <h2 className="font-bold text-navy-800">سجل معاملات العميل</h2>
          {sales.map((inv) => (
            <div key={inv.id} className="rounded border border-slate-200 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <span>
                  {inv.invoiceNumber}{' '}
                  {inv.isDirect && <Badge tone="warning">تسليم مباشر من مورد</Badge>}
                </span>
                <span>{inv.grandTotal.toLocaleString('ar-EG')} ج.م</span>
              </div>
              <p className="text-xs text-slate-400">{inv.invoiceDate}</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {inv.items.map((it, idx) => (
                  <li key={idx}>
                    {it.productName} — {it.quantity.toLocaleString('ar-EG')} × {it.unitPrice.toLocaleString('ar-EG')} ج.م
                    {!inv.isDirect && it.warehouseName ? ` (${it.warehouseName})` : ''}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {sales.length === 0 && <p className="text-center text-sm text-slate-400">لا توجد معاملات لهذا العميل بعد</p>}
        </Card>

        {editing && (
          <Modal title={`تعديل: ${editing.name}`} onClose={() => setEditing(null)}>
            <div className="space-y-3">
              <Input placeholder="اسم العميل / الشركة" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <Input placeholder="اسم المسؤول" value={editForm.contactPerson} onChange={(e) => setEditForm({ ...editForm, contactPerson: e.target.value })} />
              <Input placeholder="رقم الهاتف" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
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
  const filtered = customers.filter(
    (c) =>
      String(c.name ?? '').toLowerCase().includes(q) ||
      String(c.code ?? '').toLowerCase().includes(q) ||
      String(c.phone ?? '').toLowerCase().includes(q) ||
      String(c.contactPerson ?? '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy-800">العملاء</h1>
        <Button onClick={openCreate}>+ إضافة عميل</Button>
      </div>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}
      <Input
        placeholder="بحث بالاسم أو المسؤول أو الكود أو الهاتف"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />
      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">الكود</th>
              <th className="p-3">العميل / الشركة</th>
              <th className="p-3">المسؤول</th>
              <th className="p-3">الهاتف</th>
              <th className="p-3">تاريخ التسجيل</th>
              <th className="p-3">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr
                key={c.id}
                onDoubleClick={() => openProfile(c)}
                className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
              >
                <td className="p-3">{c.code}</td>
                <td className="p-3 font-medium text-navy-800">
                  <button type="button" onClick={() => openProfile(c)} className="hover:underline">
                    {c.name}
                  </button>
                </td>
                <td className="p-3">{c.contactPerson || '—'}</td>
                <td className="p-3">{c.phone || '—'}</td>
                <td className="p-3">{fmtDate(c.createdAt)}</td>
                <td className="p-3">
                  <Badge tone={c.status === 'active' ? 'success' : 'danger'}>
                    {c.status === 'active' ? 'نشط' : 'معطل'}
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
        <Modal title="إضافة عميل" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            <Input placeholder="كود العميل" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <Input placeholder="اسم العميل / الشركة" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="اسم المسؤول" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />
            <Input placeholder="رقم الهاتف" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input placeholder="البريد الإلكتروني (اختياري)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input placeholder="العنوان" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <Button onClick={submitCreate}>حفظ</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}