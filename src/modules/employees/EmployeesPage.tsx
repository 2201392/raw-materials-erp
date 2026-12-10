import { useEffect, useState } from 'react';
import { employeesService, type Employee } from '../../services/employees.service';
import { nextCode } from '../../utils/nextCode';
import { Button, Card, Badge, Input, Modal } from '../../components/ui';

function getErrMsg(err: unknown, fallback: string) {
  const e = err as { message?: string; details?: string } | null;
  return e?.message || e?.details || fallback;
}

export function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [selected, setSelected] = useState<Employee | null>(null);

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    code: '',
    fullName: '',
    jobTitle: '',
    phone: '',
    address: '',
    employmentDate: '',
    basicSalary: '',
  });

  const [editing, setEditing] = useState<Employee | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    jobTitle: '',
    phone: '',
    address: '',
    employmentDate: '',
    basicSalary: '',
  });

  async function refresh() {
    try {
      setErrorMsg('');
      const list = await employeesService.list();
      setEmployees(list);
      if (selected) {
        setSelected(list.find((e) => e.id === selected.id) ?? null);
      }
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تحميل الموظفين'));
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function openCreate() {
    setErrorMsg('');
    setForm({
      code: nextCode('EMP', employees.map((e) => e.code)),
      fullName: '',
      jobTitle: '',
      phone: '',
      address: '',
      employmentDate: new Date().toISOString().slice(0, 10),
      basicSalary: '',
    });
    setCreating(true);
  }

  async function submitCreate() {
    if (!form.code.trim() || !form.fullName.trim()) {
      setErrorMsg('اكتبي اسم الموظف وكوده الأول');
      return;
    }
    try {
      setErrorMsg('');
      await employeesService.create({
        code: form.code,
        fullName: form.fullName,
        phone: form.phone,
        address: form.address,
        jobTitle: form.jobTitle,
        employmentDate: form.employmentDate,
        basicSalary: Number(form.basicSalary) || 0,
      });
      setCreating(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حفظ الموظف'));
    }
  }

  function openEdit(emp: Employee) {
    setEditing(emp);
    setEditForm({
      fullName: emp.fullName,
      jobTitle: emp.jobTitle,
      phone: emp.phone,
      address: emp.address,
      employmentDate: emp.employmentDate,
      basicSalary: String(emp.basicSalary),
    });
  }

  async function submitEdit() {
    if (!editing) return;
    try {
      setErrorMsg('');
      await employeesService.update(editing.id, {
        fullName: editForm.fullName,
        jobTitle: editForm.jobTitle,
        phone: editForm.phone,
        address: editForm.address,
        employmentDate: editForm.employmentDate,
        basicSalary: Number(editForm.basicSalary) || 0,
      });
      setEditing(null);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تعديل بيانات الموظف'));
    }
  }

  async function toggleStatus(emp: Employee) {
    try {
      setErrorMsg('');
      await employeesService.update(emp.id, {
        status: emp.status === 'active' ? 'inactive' : 'active',
      });
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تغيير الحالة'));
    }
  }

  if (selected) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للموظفين</Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.fullName}</h1>
            <p className="text-xs text-slate-400">{selected.code} · {selected.jobTitle || 'بدون مسمى وظيفي'}</p>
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
          <div><span className="text-slate-400">الوظيفة:</span> {selected.jobTitle || '—'}</div>
          <div><span className="text-slate-400">الهاتف:</span> {selected.phone || '—'}</div>
          <div><span className="text-slate-400">تاريخ التعيين:</span> {selected.employmentDate || '—'}</div>
          <div><span className="text-slate-400">العنوان:</span> {selected.address || '—'}</div>
        </Card>

        <Card className="p-4">
          <p className="text-xs text-slate-500">الراتب الأساسي</p>
          <p className="mt-1 text-lg font-bold text-navy-800">{selected.basicSalary.toLocaleString('ar-EG')} ج.م</p>
        </Card>

        {editing && (
          <Modal title={`تعديل: ${editing.fullName}`} onClose={() => setEditing(null)}>
            <div className="space-y-3">
              <Input placeholder="الاسم بالكامل" value={editForm.fullName} onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })} />
              <Input placeholder="المسمى الوظيفي" value={editForm.jobTitle} onChange={(e) => setEditForm({ ...editForm, jobTitle: e.target.value })} />
              <Input placeholder="الهاتف" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              <Input placeholder="العنوان" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
              <Input type="date" value={editForm.employmentDate} onChange={(e) => setEditForm({ ...editForm, employmentDate: e.target.value })} />
              <Input placeholder="الراتب الأساسي" value={editForm.basicSalary} onChange={(e) => setEditForm({ ...editForm, basicSalary: e.target.value })} />
              <Button onClick={submitEdit}>حفظ التعديلات</Button>
            </div>
          </Modal>
        )}
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = employees.filter(
    (e) =>
      e.fullName.toLowerCase().includes(q) ||
      e.code.toLowerCase().includes(q) ||
      e.jobTitle.toLowerCase().includes(q) ||
      e.phone.toLowerCase().includes(q)
  );

  const totalSalaries = employees
    .filter((e) => e.status === 'active')
    .reduce((sum, e) => sum + e.basicSalary, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-navy-800">الموظفون</h1>
          <p className="text-xs text-slate-400">
            النشطون: {employees.filter((e) => e.status === 'active').length} · إجمالي الرواتب الأساسية: {totalSalaries.toLocaleString('ar-EG')} ج.م
          </p>
        </div>
        <Button onClick={openCreate}>+ إضافة موظف</Button>
      </div>

      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <Input
        placeholder="بحث بالاسم أو الكود أو الوظيفة أو الهاتف"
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
              <th className="p-3">الوظيفة</th>
              <th className="p-3">الهاتف</th>
              <th className="p-3">الراتب الأساسي</th>
              <th className="p-3">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((emp) => (
              <tr
                key={emp.id}
                onDoubleClick={() => setSelected(emp)}
                className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
              >
                <td className="p-3">{emp.code}</td>
                <td className="p-3 font-medium text-navy-800">
                  <button type="button" onClick={() => setSelected(emp)} className="hover:underline">
                    {emp.fullName}
                  </button>
                </td>
                <td className="p-3">{emp.jobTitle || '—'}</td>
                <td className="p-3">{emp.phone || '—'}</td>
                <td className="p-3">{emp.basicSalary.toLocaleString('ar-EG')} ج.م</td>
                <td className="p-3">
                  <Badge tone={emp.status === 'active' ? 'success' : 'danger'}>
                    {emp.status === 'active' ? 'نشط' : 'معطل'}
                  </Badge>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-slate-400">لا يوجد موظفون مسجلون</td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {creating && (
        <Modal title="إضافة موظف" onClose={() => setCreating(false)}>
          <div className="space-y-3">
            <Input placeholder="كود الموظف" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <Input placeholder="الاسم بالكامل" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            <Input placeholder="المسمى الوظيفي" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} />
            <Input placeholder="رقم الهاتف" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input placeholder="العنوان" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <Input type="date" value={form.employmentDate} onChange={(e) => setForm({ ...form, employmentDate: e.target.value })} />
            <Input placeholder="الراتب الأساسي (ج.م)" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} />
            <Button onClick={submitCreate}>حفظ</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}