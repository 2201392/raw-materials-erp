import { useEffect, useState } from 'react';
import { suppliersService } from '../../services/suppliers.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';
import type { Supplier } from '../../types/core';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

export function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [editForm, setEditForm] = useState({ name: '', phone: '' });
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', phone: '', balance: '0' });

  async function refresh() {
    try {
      setErrorMsg('');
      setSuppliers(await suppliersService.list());
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل الموردين'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setErrorMsg('');
    setForm({
      code: nextCode('SUP', suppliers.map((s) => s.code)),
      name: '',
      phone: '',
      balance: '0',
    });
    setCreating(true);
  }

  const q = search.trim().toLowerCase();
  const filtered = suppliers.filter(
    (s) =>
      String(s.name ?? '').toLowerCase().includes(q) ||
      String(s.code ?? '').toLowerCase().includes(q) ||
      String(s.phone ?? '').toLowerCase().includes(q)
  );

  async function submitCreate() {
    if (!form.code.trim() || !form.name.trim()) {
      setErrorMsg('اكتبي كود المورد واسمه الأول');
      return;
    }
    try {
      setErrorMsg('');
      await suppliersService.create({
        code: form.code.trim(),
        name: form.name.trim(),
        phone: form.phone.trim(),
        balance: Number(form.balance) || 0,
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
    setEditForm({ name: s.name ?? '', phone: s.phone ?? '' });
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy-800">الموردون</h1>
        <Button onClick={openCreate}>+ إضافة مورد</Button>
      </div>
      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}
      <Input
        placeholder="بحث بالاسم أو الكود أو الهاتف"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />
      <Card className="overflow-x-auto">
        <table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">الكود</th>
              <th className="p-3">الاسم</th>
              <th className="p-3">الهاتف</th>
              <th className="p-3">الرصيد</th>
              <th className="p-3">الحالة</th>
              <th className="p-3">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-3">{s.code}</td>
                <td className="p-3">{s.name}</td>
                <td className="p-3">{s.phone}</td>
                <td className="p-3">{(Number(s.balance) || 0).toLocaleString('ar-EG')} ج.م</td>
                <td className="p-3">
                  <Badge tone={s.status === 'active' ? 'success' : 'danger'}>
                    {s.status === 'active' ? 'نشط' : 'معطل'}
                  </Badge>
                </td>
                <td className="p-3 space-x-2 space-x-reverse">
                  <Button variant="secondary" onClick={() => openEdit(s)}>تعديل</Button>
                  <Button variant="danger" onClick={() => toggleStatus(s)}>
                    {s.status === 'active' ? 'تعطيل' : 'تفعيل'}
                  </Button>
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
            <Input placeholder="اسم المورد" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input placeholder="الهاتف" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input placeholder="الرصيد الافتتاحي" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} />
            <Button onClick={submitCreate}>حفظ</Button>
          </div>
        </Modal>
      )}

      {editing && (
        <Modal title={`تعديل بيانات: ${editing.name}`} onClose={() => setEditing(null)}>
          <div className="space-y-3">
            <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            <Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
            <Button onClick={submitEdit}>حفظ التعديلات</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}