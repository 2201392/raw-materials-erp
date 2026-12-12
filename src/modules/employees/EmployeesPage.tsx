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
    overtimeHourlyRate: '',
  });

  const [modalMode, setModalMode] = useState<'loan' | 'overtime' | 'bonus' | null>(null);
  const [modalAmount, setModalAmount] = useState('');
  const [modalHours, setModalHours] = useState('');
  const [modalRate, setModalRate] = useState('');
  const [modalReason, setModalReason] = useState('');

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
      overtimeHourlyRate: '',
    });
    setCreating(true);
  }

  async function submitCreate() {
    if (!form.code.trim() || !form.fullName.trim()) {
      setErrorMsg('اكتبي كود الموظف واسمه الأول');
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
        overtimeHourlyRate: Number(form.overtimeHourlyRate) || 0,
      });
      setCreating(false);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حفظ الموظف'));
    }
  }

  async function handleMarkPresent(emp: Employee) {
    try {
      setErrorMsg('');
      await employeesService.markPresentToday(emp.id);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تسجيل الحضور'));
    }
  }

  async function handleDelete(emp: Employee) {
    if (!window.confirm(`حذف الموظف "${emp.fullName}" نهائياً؟`)) return;
    try {
      setErrorMsg('');
      await employeesService.remove(emp.id);
      if (selected?.id === emp.id) setSelected(null);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حذف الموظف'));
    }
  }

  function openActionModal(mode: 'loan' | 'overtime' | 'bonus') {
    setErrorMsg('');
    setModalMode(mode);
    setModalAmount('');
    setModalHours('');
    setModalRate(selected ? String(selected.overtimeHourlyRate || '') : '');
    setModalReason('');
  }

  async function submitActionModal() {
    if (!selected || !modalMode) return;
    try {
      setErrorMsg('');
      if (modalMode === 'loan') {
        const amt = Number(modalAmount);
        if (!Number.isFinite(amt) || amt <= 0) {
          setErrorMsg('اكتبي مبلغ السلفة أكبر من صفر');
          return;
        }
        await employeesService.addLoan(selected.id, amt);
      } else if (modalMode === 'overtime') {
        const hrs = Number(modalHours);
        const rate = Number(modalRate);
        if (!Number.isFinite(hrs) || hrs <= 0 || !Number.isFinite(rate) || rate <= 0) {
          setErrorMsg('اكتبي عدد الساعات الإضافية وسعر الساعة');
          return;
        }
        await employeesService.addOvertime(selected.id, hrs, rate);
      } else if (modalMode === 'bonus') {
        const amt = Number(modalAmount);
        if (!Number.isFinite(amt) || amt <= 0) {
          setErrorMsg('اكتبي قيمة المكافأة أكبر من صفر');
          return;
        }
        await employeesService.addBonus(selected.id, amt, modalReason);
      }
      setModalMode(null);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر حفظ العملية'));
    }
  }

  async function handleSettle(emp: Employee, netPay: number) {
    if (!window.confirm(`تسوية حساب "${emp.fullName}" بصافي مستحق ${netPay.toLocaleString('ar-EG')} ج.م وتصفير بنود الشهر؟`)) {
      return;
    }
    try {
      setErrorMsg('');
      await employeesService.settleEmployeeAccount(emp.id);
      await refresh();
    } catch (err) {
      setErrorMsg(getErrMsg(err, 'تعذر تسوية الحساب'));
    }
  }

  if (selected) {
    const netPay =
      selected.basicSalary +
      selected.totalOvertime +
      selected.totalBonuses -
      selected.totalLoans;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Button variant="secondary" onClick={() => setSelected(null)}>← رجوع للموظفين</Button>
            <h1 className="mt-2 text-xl font-bold text-navy-800">{selected.fullName}</h1>
            <p className="text-xs text-slate-400">
              {selected.code} · {selected.jobTitle || 'بدون مسمى'} · أيام الحضور: {selected.attendanceDays} يوم ({selected.attendanceDays * 10} ساعة)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => handleMarkPresent(selected)} disabled={selected.presentToday}>
              {selected.presentToday ? '✓ حضر اليوم (10 س)' : 'تسجيل حضور اليوم'}
            </Button>
            <Button onClick={() => openActionModal('overtime')}>+ ساعات إضافية</Button>
            <Button onClick={() => openActionModal('bonus')}>+ مكافأة</Button>
            <Button variant="secondary" onClick={() => openActionModal('loan')}>+ سلفة</Button>
            <Button onClick={() => handleSettle(selected, netPay)}>تسوية الحساب</Button>
            <Button variant="danger" onClick={() => handleDelete(selected)}>حذف الموظف</Button>
          </div>
        </div>

        {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

        <Card className="grid grid-cols-1 gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><span className="text-slate-400">الوظيفة:</span> {selected.jobTitle || '—'}</div>
          <div><span className="text-slate-400">الهاتف:</span> {selected.phone || '—'}</div>
          <div><span className="text-slate-400">سعر الساعة الإضافية:</span> {selected.overtimeHourlyRate.toLocaleString('ar-EG')} ج.م</div>
          <div><span className="text-slate-400">العنوان:</span> {selected.address || '—'}</div>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="p-4">
            <p className="text-xs text-slate-500">الراتب الأساسي</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{selected.basicSalary.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">إجمالي الإضافي (+)</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">{selected.totalOvertime.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">المكافآت (+)</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">{selected.totalBonuses.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">السلف (−)</p>
            <p className="mt-1 text-lg font-bold text-red-700">{selected.totalLoans.toLocaleString('ar-EG')} ج.م</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-slate-500">الصافي المستحق</p>
            <p className="mt-1 text-lg font-bold text-navy-800">{netPay.toLocaleString('ar-EG')} ج.م</p>
          </Card>
        </div>

        {modalMode && (
          <Modal
            title={
              modalMode === 'loan'
                ? `تسجيل سلفة: ${selected.fullName}`
                : modalMode === 'overtime'
                  ? `تسجيل ساعات إضافية: ${selected.fullName}`
                  : `تسجيل مكافأة: ${selected.fullName}`
            }
            onClose={() => setModalMode(null)}
          >
            <div className="space-y-3 text-sm">
              <p className="text-xs text-slate-500">التاريخ: {new Date().toLocaleDateString('ar-EG')} (يُسجّل تلقائياً)</p>

              {modalMode === 'overtime' ? (
                <>
                  <Input placeholder="عدد الساعات الإضافية" value={modalHours} onChange={(e) => setModalHours(e.target.value)} />
                  <Input placeholder="سعر الساعة الإضافية (ج.م)" value={modalRate} onChange={(e) => setModalRate(e.target.value)} />
                  {Number(modalHours) > 0 && Number(modalRate) > 0 && (
                    <p className="rounded bg-slate-50 p-2 text-xs font-bold text-navy-800">
                      إجمالي الإضافي: {(Number(modalHours) * Number(modalRate)).toLocaleString('ar-EG')} ج.م
                    </p>
                  )}
                </>
              ) : (
                <>
                  <Input
                    placeholder={modalMode === 'loan' ? 'مبلغ السلفة (ج.م)' : 'قيمة المكافأة (ج.م)'}
                    value={modalAmount}
                    onChange={(e) => setModalAmount(e.target.value)}
                  />
                  {modalMode === 'bonus' && (
                    <Input placeholder="سبب المكافأة (اختياري)" value={modalReason} onChange={(e) => setModalReason(e.target.value)} />
                  )}
                </>
              )}

              <Button onClick={submitActionModal}>حفظ</Button>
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
      e.jobTitle.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-navy-800">الموظفون والحضور</h1>
        <Button onClick={openCreate}>+ إضافة موظف</Button>
      </div>

      {errorMsg && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{errorMsg}</p>}

      <Input
        placeholder="بحث بالاسم أو الكود أو الوظيفة"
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
              <th className="p-3">الأساسي</th>
              <th className="p-3">الصافي الحالي</th>
              <th className="p-3">الحضور اليومي (10 س)</th>
              <th className="p-3">حذف</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((emp) => {
              const net = emp.basicSalary + emp.totalOvertime + emp.totalBonuses - emp.totalLoans;
              return (
                <tr key={emp.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-3">{emp.code}</td>
                  <td className="p-3 font-medium text-navy-800">
                    <button type="button" onClick={() => setSelected(emp)} className="hover:underline">
                      {emp.fullName}
                    </button>
                  </td>
                  <td className="p-3">{emp.jobTitle || '—'}</td>
                  <td className="p-3">{emp.basicSalary.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3 font-bold text-navy-800">{net.toLocaleString('ar-EG')} ج.م</td>
                  <td className="p-3">
                    {emp.presentToday ? (
                      <Badge tone="success">حضر اليوم ({emp.attendanceDays} يوم)</Badge>
                    ) : (
                      <Button variant="secondary" onClick={() => handleMarkPresent(emp)}>
                        تسجيل حضور
                      </Button>
                    )}
                  </td>
                  <td className="p-3">
                    <Button variant="danger" onClick={() => handleDelete(emp)}>حذف</Button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-4 text-center text-slate-400">لا يوجد موظفون مسجلون</td>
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
            <Input placeholder="سعر الساعة الإضافية (ج.م)" value={form.overtimeHourlyRate} onChange={(e) => setForm({ ...form, overtimeHourlyRate: e.target.value })} />
            <Button onClick={submitCreate}>حفظ</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}